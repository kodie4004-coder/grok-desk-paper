import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TICKERS, expectedCloseDay, closesDue, parseStooqCsv, parseYahooChart, parseNasdaqHistory, cleanSeries, seriesFor, validDoc, closeOnOrAfter, closeOnOrBefore, cleanPortfolio, splitBuyIn, valuePortfolio, valuePath, feeNote } from '../engine/portfolio.js';
import { portfoliosHtml, portfolioCardHtml, portfolioSheetHtml, builderSheetHtml, money, spct } from '../engine/portfolio-view.js';

const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);
const doc = {
  generatedAt: '2026-12-02T14:00:00.000Z',
  tickers: {
    AAA: { source: 'Test closes', url: 'https://example.com/a', asOf: '2026-01-07', d: ['2026-01-02', '2026-01-05', '2026-01-06', '2026-01-07'], c: [100, 110, 105, 120] },
    BBB: { source: 'Test closes', url: 'https://example.com/b', asOf: '2026-01-07', d: ['2026-01-02', '2026-01-05', '2026-01-06', '2026-01-07'], c: [50, 50, 45, 40] },
  },
};

test('Stooq CSV parses closes and rejects a bot check or "No data"', () => {
  const csv = 'Date,Open,High,Low,Close,Volume\r\n2026-11-28,1,2,0.5,359.40,100\r\n2026-12-01,1,2,0.5,364.42,100\r\n2026-11-27,1,1,1,0,1\r\n';
  assert.deepEqual(parseStooqCsv(csv), [{ d: '2026-11-28', c: 359.4 }, { d: '2026-12-01', c: 364.42 }]);
  assert.deepEqual(parseStooqCsv('<!DOCTYPE html><html><script>verify</script></html>'), []);
  assert.deepEqual(parseStooqCsv('No data'), []);
  assert.deepEqual(parseStooqCsv(''), []);
});

test('Yahoo chart JSON parses to exchange-day closes and drops nulls', () => {
  const t0 = Date.parse('2026-11-28T14:30:00Z') / 1000;
  const json = { chart: { result: [{ meta: { gmtoffset: -18000 }, timestamp: [t0, t0 + 3 * 86400, t0 + 4 * 86400], indicators: { quote: [{ close: [359.4, null, 364.42] }] } }] } };
  assert.deepEqual(parseYahooChart(json), [{ d: '2026-11-28', c: 359.4 }, { d: '2026-12-02', c: 364.42 }]);
  assert.deepEqual(parseYahooChart({ chart: { result: null, error: { code: 'Not Found' } } }), []);
  assert.deepEqual(parseYahooChart(null), []);
});

test('Nasdaq history parses MM/DD/YYYY rows with $ and commas, oldest first', () => {
  const json = { data: { tradesTable: { rows: [{ date: '12/01/2026', close: '$1,364.42' }, { date: '11/30/2026', close: '361.08' }, { date: 'bad', close: '1' }, { date: '11/27/2026', close: 'N/A' }] } } };
  assert.deepEqual(parseNasdaqHistory(json), [{ d: '2026-11-30', c: 361.08 }, { d: '2026-12-01', c: 1364.42 }]);
  assert.deepEqual(parseNasdaqHistory({ data: null }), []);
});

test('cleanSeries dedupes days, sorts, and never keeps a zero or negative close', () => {
  assert.deepEqual(cleanSeries([{ d: '2026-01-03', c: 2 }, { d: '2026-01-02', c: 1 }, { d: '2026-01-03', c: 3 }, { d: '2026-01-04', c: -1 }, { d: '2026-1-5', c: 4 }]), [{ d: '2026-01-02', c: 1 }, { d: '2026-01-03', c: 3 }]);
});

test('file validation and close lookups', () => {
  assert.equal(validDoc(doc), true);
  assert.equal(validDoc({ tickers: {} }), false);
  assert.equal(validDoc({ tickers: { X: { source: 's', asOf: '2026-01-01', d: ['2026-01-01'], c: [] } } }), false);
  const s = seriesFor(doc, 'AAA');
  assert.deepEqual(closeOnOrAfter(s, '2026-01-03'), { d: '2026-01-05', c: 110 });
  assert.deepEqual(closeOnOrAfter(s, '2026-01-02'), { d: '2026-01-02', c: 100 });
  assert.equal(closeOnOrAfter(s, '2026-02-01'), null);
  assert.deepEqual(closeOnOrBefore(s, '2026-01-04'), { d: '2026-01-02', c: 100 });
  assert.equal(closeOnOrBefore(s, '2025-12-31'), null);
});

test('splitBuyIn splits by weight and the cents add up', () => {
  const h = splitBuyIn(1000, [{ t: 'vti', w: 33 }, { t: 'BND', w: 33 }, { t: 'QQQ', w: 34 }]);
  assert.deepEqual(h.map((x) => x.t), ['VTI', 'BND', 'QQQ']);
  near(h.reduce((a, x) => a + x.amount, 0), 1000, 1e-6);
  const thirds = splitBuyIn(100, [{ t: 'A', w: 1 }, { t: 'B', w: 1 }, { t: 'C', w: 1 }]);
  assert.deepEqual(thirds.map((x) => x.amount), [33.33, 33.33, 33.34]);
  assert.deepEqual(splitBuyIn(0, [{ t: 'A', w: 1 }]), []);
  assert.deepEqual(splitBuyIn(100, [{ t: 'A', w: 0 }]), []);
});

test('value, return and allocation come straight from the closes', () => {
  const p = cleanPortfolio({ id: 'p1', name: 'Test', buyDate: '2026-01-03', holdings: [{ t: 'AAA', amount: 600 }, { t: 'BBB', amount: 400 }] });
  const v = valuePortfolio(p, doc);
  // AAA buys at the Jan 5 close 110, BBB at 50. Marked at 120 and 40.
  const a = v.rows.find((r) => r.t === 'AAA');
  const b = v.rows.find((r) => r.t === 'BBB');
  near(a.shares, 600 / 110); near(a.value, (600 / 110) * 120); near(b.value, (400 / 50) * 40);
  near(v.cost, 1000);
  near(v.value, (600 / 110) * 120 + 320);
  near(v.change, v.value - 1000);
  near(v.ret, v.value / 1000 - 1);
  near(a.weight + b.weight, 1);
  near(a.weight, a.value / v.value);
  assert.equal(v.asOf, '2026-01-07');
  assert.equal(a.buy.d, '2026-01-05');
  assert.equal(v.missing.length, 0);
});

test('a ticker with no data is listed as missing, not priced', () => {
  const p = cleanPortfolio({ buyDate: '2026-01-02', holdings: [{ t: 'AAA', amount: 100 }, { t: 'ZZZZ', amount: 100 }] });
  const v = valuePortfolio(p, doc);
  assert.equal(v.rows.length, 1);
  assert.deepEqual(v.missing, [{ t: 'ZZZZ', amount: 100, why: 'no price data' }]);
  near(v.cost, 100); near(v.value, 120); near(v.ret, 0.2);
  const none = valuePortfolio(cleanPortfolio({ holdings: [{ t: 'ZZZZ', amount: 5 }] }), doc);
  assert.equal(none.priced, false);
  assert.equal(none.ret, null);
  assert.deepEqual(valuePath(cleanPortfolio({ holdings: [{ t: 'ZZZZ', amount: 5 }] }), doc), []);
  const late = valuePortfolio(cleanPortfolio({ buyDate: '2026-03-01', holdings: [{ t: 'AAA', amount: 5 }] }), doc);
  assert.equal(late.missing[0].why, 'no close on or after the buy date yet');
});

test('the value path starts at the buy-in and ends at the current value', () => {
  const p = cleanPortfolio({ buyDate: '2026-01-02', holdings: [{ t: 'AAA', amount: 100 }, { t: 'BBB', amount: 100 }] });
  const v = valuePortfolio(p, doc);
  const path = valuePath(p, doc, v);
  assert.deepEqual(path.map((x) => x.d), ['2026-01-02', '2026-01-05', '2026-01-06', '2026-01-07']);
  near(path[0].value, 200);
  near(path[2].value, 105 + 90);
  near(path.at(-1).value, v.value);
});

test('fee note uses the expense ratio as context only', () => {
  const real = { generatedAt: 'x', tickers: { VTI: { ...doc.tickers.AAA }, AAPL: { ...doc.tickers.BBB } } };
  const p = cleanPortfolio({ buyDate: '2026-01-02', holdings: [{ t: 'VTI', amount: 1000 }, { t: 'AAPL', amount: 100 }] });
  const v = valuePortfolio(p, real);
  const f = feeNote(v);
  near(f.yearly, (1200 * 0.03) / 100);
  near(f.blended, 0.03);
  near(v.value, 1200 + 80); // the fee is not subtracted again
});

test('cleanPortfolio trims bad input', () => {
  const p = cleanPortfolio({ name: '  ', buyDate: 'soon', holdings: [{ t: ' vti<script>', amount: '12.345' }, { t: '', amount: 5 }, { t: 'BND', amount: -1 }] }, Date.parse('2026-12-02T12:00:00Z'));
  assert.equal(p.name, 'My portfolio');
  assert.equal(p.buyDate, '2026-12-02');
  assert.deepEqual(p.holdings, [{ t: 'VTISCRIPT', amount: 12.35 }]);
});

test('views show paper labels, the source, as-of and the past-performance line', () => {
  const p = cleanPortfolio({ id: 'p1', name: '<b>Mine</b>', buyDate: '2026-01-02', holdings: [{ t: 'AAA', amount: 100 }, { t: 'NOPE', amount: 50 }] });
  const card = portfolioCardHtml(p, doc, Date.parse('2026-01-08T00:00:00Z'));
  assert.match(card, /Practice · paper/);
  assert.match(card, /\$120\.00/);
  assert.match(card, /\+20\.00%/);
  assert.match(card, /No price data/);
  assert.match(card, /class="pf-alloc"/);
  assert.match(card, /pf-spark/);
  assert.doesNotMatch(card, /<b>Mine<\/b>/);
  const sheet = portfolioSheetHtml(p, doc);
  assert.match(sheet, /Test closes/);
  assert.match(sheet, /as of Jan 7, 2026/);
  assert.match(sheet, /Past performance is not a promise/);
  assert.match(sheet, /dividends/);
  const list = portfoliosHtml({ list: [p], doc });
  assert.match(list, /Practice · paper/);
  assert.match(list, /Past performance is not a promise/);
  assert.match(portfoliosHtml({ list: [], doc }), /Build a practice portfolio/);
  assert.match(portfoliosHtml({ list: [p], doc: null, failed: true }), /No prices are guessed/);
  const b = builderSheetHtml({ name: '', total: '1000', buyDate: '2026-01-02', picks: [{ t: 'VTI', w: 50 }, { t: 'XYZ', w: 50 }] }, doc);
  assert.match(b, /Not in the daily price file/);
  assert.match(b, /Practice · paper/);
  assert.equal(money(1234.5), '$1,235'); assert.equal(money(12.5, true), '+$12.50'); assert.equal(spct(-0.0123), '−1.23%');
});

test('the committed price file is real, dated and covers the curated list', () => {
  const file = JSON.parse(readFileSync(new URL('../data/portfolio-prices.json', import.meta.url), 'utf8'));
  assert.equal(validDoc(file), true);
  for (const { t } of TICKERS) {
    const e = file.tickers[t];
    assert.ok(e, t);
    assert.ok(e.c.length > 100, t);
    assert.ok(e.c.every((c) => c > 0), t);
    assert.equal(e.asOf, e.d.at(-1));
    assert.match(e.source, /Yahoo|Nasdaq|Stooq/);
  }
  assert.ok(TICKERS.length >= 15 && TICKERS.length <= 25);
});

test('portfolios stay paper: no keys, wallets, orders or live switch, and the job keeps the last good file', () => {
  const files = ['engine/portfolio.js', 'engine/portfolio-view.js', 'runner/portfolio-prices.mjs'];
  for (const f of files) {
    const src = readFileSync(new URL('../' + f, import.meta.url), 'utf8');
    assert.doesNotMatch(src, /live_execution|privateKey|secretKey|placeOrder|wallet|apikey|api_key|secrets\./i, f);
  }
  const runner = readFileSync(new URL('../runner/portfolio-prices.mjs', import.meta.url), 'utf8');
  assert.match(runner, /last good file stays/);
  assert.match(runner, /kept: true/);
  assert.match(runner, /portfolio closes unchanged/);
  const daily = readFileSync(new URL('../runner/daily-jobs.mjs', import.meta.url), 'utf8');
  assert.match(daily, /portfolio-prices\.mjs/);
  assert.match(daily, /closesDue/);
  assert.match(daily, /timeout: 120e3/);
  assert.match(daily, /portfolio closes failed and the Kalshi chain continues/);
  const push = readFileSync(new URL('../runner/push-snapshot.sh', import.meta.url), 'utf8');
  assert.match(push, /data\/portfolio-prices\.json/);
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(sw, /'engine\/portfolio\.js'/);
  assert.match(sw, /'engine\/portfolio-view\.js'/);
});

test('closes are due only after a US close the file does not have yet', () => {
  // Wed Dec 2, 2026: 9:05 am New York is before the close, so Tue Dec 1 is the latest.
  assert.equal(expectedCloseDay(Date.parse('2026-12-02T14:05:00Z')), '2026-12-01');
  // 5:05 pm New York (EST, UTC-5) is after the close.
  assert.equal(expectedCloseDay(Date.parse('2026-12-02T22:05:00Z')), '2026-12-02');
  // Saturday and Monday morning point back to Friday.
  assert.equal(expectedCloseDay(Date.parse('2026-12-05T18:00:00Z')), '2026-12-04');
  assert.equal(expectedCloseDay(Date.parse('2026-12-07T13:00:00Z')), '2026-12-04');
  // Summer time: 4:45 pm EDT is 20:45 UTC.
  assert.equal(expectedCloseDay(Date.parse('2026-07-15T20:45:00Z')), '2026-07-15');
  const have = { tickers: { A: { asOf: '2026-12-01' } } };
  assert.equal(closesDue(have, Date.parse('2026-12-02T14:05:00Z')), false); // up to date
  assert.equal(closesDue(have, Date.parse('2026-12-02T22:05:00Z')), true); // behind after the close
  assert.equal(closesDue(have, Date.parse('2026-12-02T22:15:00Z')), false); // outside the 10-minute window
  assert.equal(closesDue(null, Date.parse('2026-12-02T22:05:00Z')), true);
});
