// Daily closes for Grow > Portfolios into data/portfolio-prices.json.
// Read only and keyless: Yahoo's public chart endpoint first, then Nasdaq's
// public history, then Stooq's CSV. Transient errors retry. A ticker that fails
// keeps its last good entry (with its own asOf); if nothing usable comes back,
// the old file stays untouched. Prices are never filled in or made up.
// Runs from runner/daily-jobs.mjs (the snapshot chain) when closesDue() says
// the file is behind the last US close. A source that keeps failing is skipped
// for the rest of the run, and a run where nothing answers stops early.
import fs from 'node:fs';
import { TICKERS, parseYahooChart, parseNasdaqHistory, parseStooqCsv, validDoc } from '../engine/portfolio.js';

const OUT = process.env.PORTFOLIO_OUT || 'data/portfolio-prices.json';
const DAYS = 520; // about two years of trading days
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class Permanent extends Error {}
async function get(url, kind, { tries = 3, headers = {} } = {}) {
  let last;
  for (let i = 1; i <= tries; i++) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 12e3);
    try {
      const res = await fetch(url, { signal: ctl.signal, headers: { 'user-agent': 'Mozilla/5.0 (grok-desk-paper daily closes)', accept: kind === 'json' ? 'application/json' : 'text/csv,text/plain,*/*', ...headers } });
      if (res.status === 429 || res.status >= 500) throw new Error('http ' + res.status);
      if (!res.ok) throw new Permanent('http ' + res.status);
      return kind === 'json' ? await res.json() : await res.text();
    } catch (e) {
      last = e;
      if (e instanceof Permanent) break;
      if (i < tries) await sleep(1000 * i);
    } finally {
      clearTimeout(timer);
    }
  }
  throw last;
}

const SOURCES = [
  {
    name: 'Yahoo Finance chart (daily close)',
    url: (t) => `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(t)}?range=5y&interval=1d`,
    page: (t) => `https://finance.yahoo.com/quote/${encodeURIComponent(t)}/history/`,
    fetch: async (t, url) => parseYahooChart(await get(url, 'json')),
  },
  {
    name: 'Nasdaq historical quotes (daily close)',
    url: (t, kind) => {
      const to = new Date().toISOString().slice(0, 10);
      const from = new Date(Date.now() - 3 * 365 * 86400e3).toISOString().slice(0, 10);
      return `https://api.nasdaq.com/api/quote/${encodeURIComponent(t)}/historical?assetclass=${kind === 'etf' ? 'etf' : 'stocks'}&fromdate=${from}&todate=${to}&limit=9999`;
    },
    page: (t) => `https://www.nasdaq.com/market-activity/${'stocks'}/${t.toLowerCase()}/historical`,
    fetch: async (t, url) => parseNasdaqHistory(await get(url, 'json')),
  },
  {
    name: 'Stooq daily CSV',
    url: (t) => `https://stooq.com/q/d/l/?s=${t.toLowerCase()}.us&i=d`,
    page: (t) => `https://stooq.com/q/d/?s=${t.toLowerCase()}.us`,
    fetch: async (t, url) => parseStooqCsv(await get(url, 'text')),
  },
];

let old = null;
try { old = JSON.parse(fs.readFileSync(OUT, 'utf8')); if (!validDoc(old)) old = null; } catch { old = null; }

const tickers = {};
const log = [];
let fresh = 0;
let dry = 0;
const strikes = new Map();
for (const { t, kind } of TICKERS) {
  if (!fresh && dry >= 4) { console.log('no source answered for 4 tickers; stopping early'); break; }
  let got = null;
  for (const src of SOURCES) {
    if ((strikes.get(src.name) || 0) >= 3) continue;
    const url = src.url(t, kind);
    try {
      const rows = await src.fetch(t, url);
      if (rows.length < 5) throw new Error('no closes');
      strikes.set(src.name, 0);
      const keep = rows.slice(-DAYS);
      got = { source: src.name, url: src.page(t), asOf: keep[keep.length - 1].d, d: keep.map((r) => r.d), c: keep.map((r) => r.c) };
      break;
    } catch (e) {
      log.push(`${t} ${src.name}: ${e.message}`);
      strikes.set(src.name, (strikes.get(src.name) || 0) + 1);
    }
    await sleep(250);
  }
  dry = got ? 0 : dry + 1;
  const prev = old?.tickers?.[t];
  if (got && (!prev || got.asOf >= prev.asOf)) { tickers[t] = got; fresh += 1; console.log(t, got.asOf, got.c[got.c.length - 1], got.d.length, 'days', '·', got.source); }
  else if (prev) { tickers[t] = { ...prev, kept: true }; console.log(t, 'kept last good', prev.asOf); }
  else console.log(t, 'no data');
  await sleep(200);
}

const doc = {
  generatedAt: new Date().toISOString(),
  note: 'Daily closing prices, split-adjusted, not dividend-adjusted. Paper portfolios only; past performance is not a promise.',
  tickers,
};
if (!fresh || !validDoc(doc)) {
  console.log('portfolio prices skipped: no fresh closes; the last good file stays.', log.slice(-6).join(' | '));
  process.exit(0);
}
const strip = (x) => JSON.stringify(Object.fromEntries(Object.entries(x?.tickers || {}).map(([k, e]) => [k, { ...e, kept: undefined }])));
if (old && strip(old) === strip(doc)) { console.log('portfolio closes unchanged'); process.exit(0); }
fs.writeFileSync(OUT, JSON.stringify(doc) + '\n');
console.log('portfolio prices', fresh, 'fresh of', TICKERS.length, '·', Object.keys(tickers).length, 'in file');
if (log.length) console.log('fallbacks:', log.join(' | '));
