// Paper portfolios: practice baskets of real ETFs and stocks, valued with real
// daily closes from data/portfolio-prices.json. Fake money only. Pure functions:
// no network, no orders, no broker. A ticker with no closes stays unpriced; this
// module never fills in a price.

// Curated list the daily runner fetches. `er` is the fund's expense ratio in
// percent, hand-kept from issuer pages (null for single stocks). ETF closes
// already have the fee taken out, so `er` is a note, never subtracted again.
export const TICKERS = Object.freeze([
  { t: 'VTI', name: 'Vanguard Total Stock Market', kind: 'etf', er: 0.03 },
  { t: 'VOO', name: 'Vanguard S&P 500', kind: 'etf', er: 0.03 },
  { t: 'SPY', name: 'SPDR S&P 500', kind: 'etf', er: 0.0945 },
  { t: 'QQQ', name: 'Invesco QQQ (Nasdaq-100)', kind: 'etf', er: 0.2 },
  { t: 'SCHD', name: 'Schwab US Dividend Equity', kind: 'etf', er: 0.06 },
  { t: 'VXUS', name: 'Vanguard Total International', kind: 'etf', er: 0.05 },
  { t: 'VT', name: 'Vanguard Total World', kind: 'etf', er: 0.06 },
  { t: 'IWM', name: 'iShares Russell 2000', kind: 'etf', er: 0.19 },
  { t: 'DIA', name: 'SPDR Dow Jones', kind: 'etf', er: 0.16 },
  { t: 'VGT', name: 'Vanguard Info Tech', kind: 'etf', er: 0.09 },
  { t: 'BND', name: 'Vanguard Total Bond', kind: 'etf', er: 0.03 },
  { t: 'AGG', name: 'iShares Core US Aggregate Bond', kind: 'etf', er: 0.03 },
  { t: 'TLT', name: 'iShares 20+ Year Treasury', kind: 'etf', er: 0.15 },
  { t: 'VNQ', name: 'Vanguard Real Estate', kind: 'etf', er: 0.13 },
  { t: 'GLD', name: 'SPDR Gold Shares', kind: 'etf', er: 0.4 },
  { t: 'AAPL', name: 'Apple', kind: 'stock', er: null },
  { t: 'MSFT', name: 'Microsoft', kind: 'stock', er: null },
  { t: 'NVDA', name: 'Nvidia', kind: 'stock', er: null },
  { t: 'AMZN', name: 'Amazon', kind: 'stock', er: null },
  { t: 'GOOGL', name: 'Alphabet (Class A)', kind: 'stock', er: null },
]);
export const tickerInfo = (t) => TICKERS.find((x) => x.t === t) || null;

const DAY = /^\d{4}-\d{2}-\d{2}$/;
export const cleanTicker = (s) => String(s || '').trim().toUpperCase().replace(/[^A-Z0-9.\-]/g, '').slice(0, 10);

// Keep finite positive closes, one per day, oldest first.
export function cleanSeries(rows = []) {
  const by = new Map();
  for (const r of rows) {
    const d = String(r?.d || '');
    const c = Number(r?.c);
    if (!DAY.test(d) || !Number.isFinite(c) || c <= 0) continue;
    by.set(d, Math.round(c * 10000) / 10000);
  }
  return [...by.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([d, c]) => ({ d, c }));
}

// Stooq daily CSV: Date,Open,High,Low,Close,Volume. Anything else (a bot check,
// "No data") parses to [].
export function parseStooqCsv(text) {
  const lines = String(text || '').trim().split(/\r?\n/);
  const head = (lines[0] || '').split(',').map((h) => h.trim().toLowerCase());
  const di = head.indexOf('date');
  const ci = head.indexOf('close');
  if (di < 0 || ci < 0) return [];
  return cleanSeries(lines.slice(1).map((l) => { const p = l.split(','); return { d: p[di], c: p[ci] }; }));
}

// Yahoo v8 chart JSON. Dates are the exchange-local trading day.
export function parseYahooChart(json) {
  const r = json?.chart?.result?.[0];
  const ts = r?.timestamp || [];
  const px = r?.indicators?.quote?.[0]?.close || [];
  const off = Number(r?.meta?.gmtoffset) || 0;
  return cleanSeries(ts.map((t, i) => ({ d: new Date((t + off) * 1000).toISOString().slice(0, 10), c: px[i] })));
}

// Nasdaq historical JSON: rows of { date: "MM/DD/YYYY", close: "$364.42" }.
export function parseNasdaqHistory(json) {
  const rows = json?.data?.tradesTable?.rows || [];
  return cleanSeries(rows.map((r) => {
    const m = String(r?.date || '').match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    return { d: m ? `${m[3]}-${m[1]}-${m[2]}` : '', c: String(r?.close ?? '').replace(/[$,]/g, '') };
  }));
}

// File shape: { generatedAt, tickers: { VTI: { source, url, asOf, d: [...], c: [...] } } }
export function seriesFor(doc, t) {
  const e = doc?.tickers?.[t];
  if (!e || !Array.isArray(e.d) || !Array.isArray(e.c) || e.d.length !== e.c.length || !e.d.length) return [];
  return e.d.map((d, i) => ({ d, c: e.c[i] }));
}
export function validDoc(doc) {
  const keys = Object.keys(doc?.tickers || {});
  return keys.length > 0 && keys.every((t) => seriesFor(doc, t).length > 0 && DAY.test(doc.tickers[t].asOf || '') && doc.tickers[t].source);
}

// First close on or after `day` (the paper fill), and the last close on or before it.
// New York calendar parts for a UTC time (handles daylight saving).
function nyParts(now) {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short', hourCycle: 'h23' });
  const o = Object.fromEntries(f.formatToParts(new Date(now)).map((x) => [x.type, x.value]));
  return { day: `${o.year}-${o.month}-${o.day}`, wd: o.weekday, min: Number(o.hour) * 60 + Number(o.minute) };
}
// Latest weekday whose 4:30 pm New York close has passed (market holidays are
// not listed, so a holiday just means a few extra, harmless tries).
export function expectedCloseDay(now = Date.now()) {
  let t = now;
  for (let i = 0; i < 8; i++) {
    const p = nyParts(t);
    const weekday = !['Sat', 'Sun'].includes(p.wd);
    if (weekday && (i > 0 || p.min >= 16 * 60 + 30)) return p.day;
    t -= 86400e3;
  }
  return null;
}
// The snapshot chain runs every few minutes; try the closes only when the file
// is behind the last close, and only in the first 10 minutes of an hour.
export function closesDue(doc, now = Date.now()) {
  if (new Date(now).getUTCMinutes() >= 10) return false;
  const have = Object.values(doc?.tickers || {}).map((e) => e.asOf).sort().pop() || '';
  const want = expectedCloseDay(now);
  return !have || (want != null && have < want);
}

export function closeOnOrAfter(series, day) { return series.find((r) => r.d >= day) || null; }
export function closeOnOrBefore(series, day) {
  let hit = null;
  for (const r of series) { if (r.d <= day) hit = r; else break; }
  return hit;
}

export function cleanPortfolio(p = {}, now = Date.now()) {
  const holdings = (Array.isArray(p.holdings) ? p.holdings : [])
    .map((h) => ({ t: cleanTicker(h.t), amount: Math.round(Math.max(0, Number(h.amount) || 0) * 100) / 100 }))
    .filter((h) => h.t && h.amount > 0)
    .slice(0, 12);
  const buyDate = DAY.test(String(p.buyDate || '')) ? p.buyDate : new Date(now).toISOString().slice(0, 10);
  return { id: String(p.id || `pf${now.toString(36)}${Math.floor(Math.random() * 1e4)}`), name: String(p.name || 'My portfolio').trim().slice(0, 40) || 'My portfolio', buyDate, holdings };
}

// Split a total buy-in across tickers by weights (percent). Cents add up exactly.
export function splitBuyIn(total, picks = []) {
  const sum = picks.reduce((a, p) => a + Math.max(0, Number(p.w) || 0), 0);
  if (!(total > 0) || !(sum > 0)) return [];
  const cents = Math.round(total * 100);
  let left = cents;
  return picks.map((p, i) => {
    const c = i === picks.length - 1 ? left : Math.round((cents * Math.max(0, Number(p.w) || 0)) / sum);
    left -= c;
    return { t: cleanTicker(p.t), amount: c / 100 };
  }).filter((h) => h.amount > 0);
}

// Value a portfolio on the file's closes. Each holding buys at the first close on
// or after the buy date and is marked at its own latest close. Unpriced holdings
// are listed, not counted.
export function valuePortfolio(p, doc) {
  const rows = [];
  const missing = [];
  for (const h of p.holdings) {
    const s = seriesFor(doc, h.t);
    const buy = s.length ? closeOnOrAfter(s, p.buyDate) : null;
    if (!buy) { missing.push({ t: h.t, amount: h.amount, why: s.length ? 'no close on or after the buy date yet' : 'no price data' }); continue; }
    const last = s[s.length - 1];
    const shares = h.amount / buy.c;
    const value = shares * last.c;
    rows.push({ t: h.t, amount: h.amount, shares, buy, last, value, change: value - h.amount, ret: value / h.amount - 1, source: doc.tickers[h.t].source, asOf: doc.tickers[h.t].asOf });
  }
  const cost = rows.reduce((a, r) => a + r.amount, 0);
  const value = rows.reduce((a, r) => a + r.value, 0);
  for (const r of rows) r.weight = value > 0 ? r.value / value : 0;
  const asOf = rows.length ? rows.map((r) => r.last.d).sort()[0] : null;
  return { rows, missing, cost, value, change: value - cost, ret: cost > 0 ? value / cost - 1 : null, asOf, priced: rows.length > 0 };
}

// Daily value path from the first fill to the latest close. A holding with no
// close yet on a day counts at its buy-in amount (cash waiting).
export function valuePath(p, doc, v = valuePortfolio(p, doc)) {
  if (!v.priced) return [];
  const series = v.rows.map((r) => ({ r, s: seriesFor(doc, r.t) }));
  const start = v.rows.map((r) => r.buy.d).sort()[0];
  const days = [...new Set(series.flatMap(({ s }) => s.filter((x) => x.d >= start).map((x) => x.d)))].sort();
  return days.map((d) => ({ d, value: series.reduce((a, { r, s }) => { const c = d >= r.buy.d ? closeOnOrBefore(s, d) : null; return a + (c ? r.shares * c.c : r.amount); }, 0) }));
}

// Yearly cost of a fund's expense ratio on the current value (already inside the price).
export function feeNote(v) {
  let yearly = 0, known = 0;
  for (const r of v.rows) { const er = tickerInfo(r.t)?.er; if (er != null) { yearly += (r.value * er) / 100; known += r.value; } }
  return known > 0 ? { yearly, blended: (yearly / known) * 100 } : null;
}
