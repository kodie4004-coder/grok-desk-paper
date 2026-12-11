import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cleanBrief, cleanWatch, readWatch, writeWatch, toggleWatch, isWatched, isStale, isCautious, etLabel, macroWhen, fmtPct, yahooUrl, cleanTicker, safeUrl, WATCH_KEY, STALE_HOURS, DISCLAIMER } from '../engine/market.js';
import { marketHtml, marketEntryHtml, ideaHtml } from '../engine/market-view.js';
import { interpret, sanitizeArgs, plan } from '../engine/manager.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
// View and state tests run on a frozen copy of the first seed brief, so the daily refresh of data/market-brief.json
// (new timestamp, headline, tickers) can never break them. The live file is only checked for invariants of any valid brief.
const raw = JSON.parse(read('tests/fixtures/market-brief.seed.json'));
const brief = cleanBrief(raw);
const liveRaw = JSON.parse(read('data/market-brief.json'));
const live = cleanBrief(liveRaw);
const NOW = Date.parse(raw.asOf) + 3600e3;
const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };

test('the live brief satisfies the schema invariants that hold for any daily refresh', () => {
  assert.ok(live, 'cleanBrief accepts data/market-brief.json');
  assert.match(liveRaw.asOf, /[-+]0[45]:00$/, 'asOf carries an ET offset (-05:00 or -04:00)');
  assert.ok(Number.isFinite(Date.parse(liveRaw.asOf)));
  assert.equal(liveRaw.schema, 1);
  assert.ok(['caution', 'normal'].includes(liveRaw.mood?.state), 'mood.state is caution or normal');
  assert.ok(live.ideas.length <= 5 && live.more.length <= 2 && live.pulse.length >= 1);
  assert.equal(live.ideas.length, liveRaw.ideas.length, 'no idea in the file is silently dropped by validation');
  assert.equal(live.pulse.length, liveRaw.pulse.length, 'no pulse tile is silently dropped');
  for (const i of live.ideas) {
    assert.match(i.ticker, /^[A-Z]{1,5}([.-][A-Z])?$/, i.ticker);
    assert.match(i.url, /^https:\/\//, `${i.ticker} research link is https`);
    assert.ok(i.thesis && i.risk, `${i.ticker} has a thesis and a main risk`);
    for (const s of i.sources) assert.match(s.url, /^https:\/\//);
  }
  for (const p of live.pulse) assert.ok(!p.source || /^https:\/\//.test(p.source.url), `${p.id} source is https`);
  for (const m of live.macro) assert.match(m.date, /^\d{4}-\d{2}-\d{2}$/);
  for (const s of live.sources) assert.match(s.url, /^https:\/\//);
  assert.doesNotMatch(JSON.stringify(liveRaw), /grok/i);
  assert.doesNotMatch(JSON.stringify(liveRaw), /\b(guaranteed|can't lose|sure thing|will (soar|double))\b/i);
  // And the app renders it without throwing.
  const h = marketHtml({ brief: live, now: Date.parse(liveRaw.asOf) + 3600e3 });
  assert.match(h, /data-mb-disclaimer/); assert.equal((h.match(/data-mb-idea="/g) || []).length, live.ideas.length);
});

test('the frozen seed fixture is valid, sourced and honest', () => {
  assert.ok(brief, 'cleanBrief accepts the fixture');
  assert.equal(raw.asOf, '2026-12-11T01:50:00-05:00');
  assert.deepEqual(brief.ideas.map((i) => i.ticker), ['AVGO', 'COST', 'NVDA', 'MU', 'NKE']);
  assert.ok(brief.more.length >= 1 && brief.more.length <= 2);
  for (const id of ['sp500', 'nasdaq', 'btc', 'fng']) assert.ok(brief.pulse.some((p) => p.id === id), `pulse ${id}`);
  assert.ok(brief.macro.length >= 3);
  for (const i of brief.ideas) {
    assert.match(i.url, /^https:\/\/finance\.yahoo\.com\/quote\/[A-Z]+$/, i.ticker);
    assert.ok(i.thesis && i.setup && i.risk && i.badge, i.ticker);
    assert.ok(i.sources.length >= 1, `${i.ticker} has a source`);
  }
  for (const p of brief.pulse) assert.ok(p.source?.url, `${p.id} has a source url`);
  assert.ok(brief.sources.length >= 3);
  assert.equal(brief.mood.state, 'caution');
});

test('cleanBrief rejects bad documents and strips unsafe parts', () => {
  assert.equal(cleanBrief(null), null);
  assert.equal(cleanBrief({}), null);
  assert.equal(cleanBrief({ ...raw, schema: 2 }), null);
  assert.equal(cleanBrief({ ...raw, asOf: 'yesterday' }), null);
  assert.equal(cleanBrief({ schema: 1, asOf: raw.asOf, pulse: [], ideas: [] }), null);
  const dirty = cleanBrief({ ...raw, ideas: [{ ticker: 'abc', name: 'ABC Corp', thesis: 'Why', url: 'javascript:alert(1)', sources: [{ name: 'x', url: 'http://insecure.example' }, { name: 'ok', url: 'https://ok.example/a' }] }, { ticker: 'abc', name: 'dup', thesis: 'dup' }, { ticker: 'not a ticker', name: 'x', thesis: 'y' }, { ticker: 'ZZ', name: '', thesis: 'y' }] });
  assert.equal(dirty.ideas.length, 1);
  assert.equal(dirty.ideas[0].ticker, 'ABC');
  assert.equal(dirty.ideas[0].url, 'https://finance.yahoo.com/quote/ABC');
  assert.deepEqual(dirty.ideas[0].sources, [{ name: 'ok', url: 'https://ok.example/a' }]);
  const many = cleanBrief({ ...raw, ideas: Array.from({ length: 9 }, (_, n) => ({ ticker: `T${'ABCDEFGHI'[n]}`, name: 'n', thesis: 't' })) });
  assert.equal(many.ideas.length, 5);
  assert.equal(safeUrl('javascript:alert(1)'), ''); assert.equal(cleanTicker('brk.b'), 'BRK.B'); assert.equal(cleanTicker('<b>'), '');
});

test('freshness, caution and ET formatting', () => {
  assert.equal(etLabel(Date.parse('2026-12-11T01:50:00-05:00')), 'Fri Dec 11, 1:50 AM ET');
  assert.equal(etLabel(Date.parse('2026-12-11T06:50:00Z')), 'Fri Dec 11, 1:50 AM ET');
  assert.equal(etLabel(Date.parse('2026-07-01T12:00:00-04:00')), 'Wed Jul 1, 12:00 PM ET');
  assert.equal(isStale(brief, NOW), false);
  assert.equal(isStale(brief, Date.parse(raw.asOf) + (STALE_HOURS + 1) * 3600e3), true);
  assert.equal(isCautious(brief), true);
  assert.equal(isCautious({ ...brief, mood: { state: 'normal' }, ideas: [] }), true);
  assert.equal(isCautious({ ...brief, mood: { state: 'normal' } }), false);
  assert.equal(macroWhen('2026-12-11', NOW), 'Today');
  assert.equal(macroWhen('2026-12-15', NOW), 'Tue, Dec 15');
  assert.equal(fmtPct(-2.913), '−2.91%'); assert.equal(fmtPct(1.99), '+1.99%'); assert.equal(fmtPct(null), '');
});

test('the watchlist toggles, persists on device and survives garbage', () => {
  let w = [];
  w = toggleWatch(w, 'avgo', 'Broadcom', 5);
  w = toggleWatch(w, 'MU', 'Micron');
  assert.deepEqual(w.map((x) => x.t), ['MU', 'AVGO']);
  assert.ok(isWatched(w, 'AVGO'));
  const s = mem();
  assert.ok(writeWatch(s, w));
  assert.deepEqual(readWatch(s).map((x) => x.t), ['MU', 'AVGO']);
  assert.match(WATCH_KEY, /^gd\./);
  w = toggleWatch(w, 'AVGO');
  assert.deepEqual(w.map((x) => x.t), ['MU']);
  assert.equal(toggleWatch(w, '<script>').length, 1);
  s.setItem(WATCH_KEY, '{not json'); assert.deepEqual(readWatch(s), []);
  assert.deepEqual(cleanWatch(['aapl', 'AAPL', 5, { t: 'msft', n: 'M' }, { t: 'bad!!' }]).map((x) => x.t), ['AAPL', 'MSFT']);
  assert.equal(cleanWatch(Array.from({ length: 50 }, (_, n) => `A${String.fromCharCode(65 + (n % 26))}${String.fromCharCode(65 + Math.floor(n / 26))}`)).length, 30);
});

test('the view shows every required piece, with a star and a research link per idea', () => {
  const h = marketHtml({ brief, watch: [{ t: 'NVDA', n: 'Nvidia', at: 1 }], now: NOW });
  for (const t of ['S&amp;P 500', 'Nasdaq Composite', 'Bitcoin', 'Crypto Fear &amp; Greed', 'Key events', 'Stocks to research', 'More in the market', 'Where this comes from']) assert.ok(h.includes(t), t);
  assert.match(h, /Fri Dec 11, 1:50 AM ET/);
  assert.equal((h.match(/data-mb-idea="/g) || []).length, brief.ideas.length);
  assert.equal((h.match(/data-mb-watch="/g) || []).length, brief.ideas.length);
  assert.match(h, /data-mb-watch="NVDA"[^>]*aria-pressed="true"/);
  assert.match(h, /data-mb-watch="AVGO"[^>]*aria-pressed="false"/);
  assert.match(h, /Saved \(1\)/);
  for (const i of brief.ideas) { assert.ok(h.includes(`href="https://finance.yahoo.com/quote/${i.ticker}"`), i.ticker); assert.ok(h.includes('Why watch') && h.includes('Main risk')); }
  assert.ok(h.includes(DISCLAIMER) && /not financial advice/i.test(h));
  assert.match(h, /data-mb-caution/); assert.match(h, /Choppy: no clean setups today/);
  assert.doesNotMatch(h, /grok/i);
  assert.doesNotMatch(h, /href="(?!https:)/);
});

test('saved filter, empty, caution-off, stale, loading and error states', () => {
  const saved = marketHtml({ brief, watch: [{ t: 'MU', n: 'Micron Technology', at: 1 }, { t: 'AAPL', n: 'Apple', at: 2 }], only: true, now: NOW });
  assert.match(saved, /data-mb-idea="MU"/); assert.match(saved, /data-mb-idea="AAPL"/); assert.doesNotMatch(saved, /data-mb-idea="AVGO"/);
  assert.match(saved, /Not in today's brief/);
  assert.match(marketHtml({ brief, watch: [], only: true, now: NOW }), /data-mb-empty="saved"/);
  const calm = cleanBrief({ ...raw, mood: { state: 'normal' } });
  assert.doesNotMatch(marketHtml({ brief: calm, now: NOW }), /data-mb-caution/);
  const none = cleanBrief({ ...raw, ideas: [], mood: { state: 'normal' } });
  const nh = marketHtml({ brief: none, now: NOW });
  assert.match(nh, /data-mb-caution/); assert.match(nh, /data-mb-empty="ideas"/); assert.match(nh, /No clean setups today/);
  const old = marketHtml({ brief, now: Date.parse(raw.asOf) + 6 * 864e5 });
  assert.match(old, /data-mb-stale/); assert.match(old, /out of date/);
  assert.doesNotMatch(marketHtml({ brief, now: NOW }), /data-mb-stale/);
  assert.match(marketHtml({ brief: null, status: 'loading' }), /data-mb-state="loading"/);
  const er = marketHtml({ brief: null, status: 'error' });
  assert.match(er, /data-mb-state="error"/); assert.match(er, /data-mb-retry/); assert.match(er, /data-mb-disclaimer/);
  assert.match(marketHtml({ brief, status: 'offline', now: NOW }), /data-mb-offline/);
});

test('text from the feed is escaped', () => {
  const evil = cleanBrief({ ...raw, ideas: [{ ticker: 'XSS', name: '<img src=x onerror=alert(1)>', thesis: '"><script>alert(1)</script>', sources: [] }] });
  const h = ideaHtml(evil.ideas[0], false);
  assert.doesNotMatch(h, /<script|<img/); assert.match(h, /&lt;script&gt;/);
});

test('the entry card links into the view and reflects caution', () => {
  const e = marketEntryHtml(brief);
  assert.match(e, /data-grow-seg="today"/); assert.match(e, /S&amp;P 500 −2\.91%/); assert.match(e, /5 ideas to research/); assert.match(e, /choppy/);
  assert.match(marketEntryHtml(null), /data-grow-seg="today"/);
});

test('Nova routes stock-idea questions to the view and never to a trade', () => {
  for (const q of ['what stocks should I buy', 'stock ideas', "today's market", 'Show me stock picks', 'market brief', "how's the market", 'what stocks are good to watch']) {
    const a = interpret(q);
    assert.equal(a.type, 'market.open', q);
    const p = plan({ ...a, args: sanitizeArgs(a.type, a.args) });
    assert.equal(p.nav.open, 'market'); assert.equal(p.ops.length, 0);
    assert.match(p.lines.join(' '), /not advice/); assert.match(p.lines.join(' '), /never place real trades/);
  }
  assert.equal(interpret('buy 5 shares of AAPL').type, 'blocked.real');
  assert.equal(interpret('what if I invest $200 a month for 30 years').type, 'tm.run');
  assert.notEqual(interpret('explain the stock market').type, 'market.open');
});

test('wiring: sub-tab, network-first service worker, shell, docs', () => {
  const app = read('app.js'); const sw = read('sw.js'); const doc = read('docs/market-brief.md');
  assert.match(app, /const GROW_TABS = \[\['today', "Today's picks"\]/);
  assert.match(app, /p\.nav\?\.open === 'market'/);
  assert.match(app, /bindMarket\(root\)/);
  assert.match(sw, /endsWith\('\/data\/market-brief\.json'\)/);
  const branch = sw.slice(sw.indexOf("market-brief.json')"), sw.indexOf("market-brief.json')") + 520);
  assert.match(branch, /fetch\(e\.request/); assert.match(branch, /caches\.match\(key\)/);
  assert.ok(sw.indexOf("market-brief.json')") < sw.indexOf("endsWith('.json')"), 'brief branch runs before the generic .json bypass');
  for (const f of ['engine/market.js', 'engine/market-view.js', 'data/market-brief.json']) assert.ok(sw.includes(`'${f}'`), `${f} in SHELL`);
  for (const k of ['"schema": 1', 'asOf', 'mood', 'pulse', 'ideas', 'more', 'sources', 'gd.stockwatch', '8:45 AM ET']) assert.ok(doc.includes(k), `docs mention ${k}`);
});
