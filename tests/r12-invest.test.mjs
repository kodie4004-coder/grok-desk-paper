import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { tickerStats, longRun, marketBrief, personalRead, moneyMovesList, feeDrag } from '../engine/analyst.js';
import { movesHtml, analystHtml } from '../engine/analyst-view.js';

const priceDoc = JSON.parse(fs.readFileSync('data/portfolio-prices.json', 'utf8'));
const returns = JSON.parse(fs.readFileSync('data/returns.json', 'utf8'));

test('analyst: stats come from the real closes; long-run from Damodaran 1928–2025', () => {
  const v = tickerStats(priceDoc, 'VTI');
  const e = priceDoc.tickers.VTI;
  assert.equal(v.last, e.c[e.c.length - 1]);
  assert.equal(v.asOf, e.d[e.d.length - 1]);
  assert.ok(v.fromHigh <= 0);
  const lr = longRun(returns);
  assert.equal(lr.start, 1928); assert.equal(lr.years, returns.series.sp500.length);
  assert.ok(lr.sp500 > 0.08 && lr.sp500 < 0.12);
  assert.ok(lr.tbill < lr.tbond && lr.tbond < lr.sp500);
});

test('market brief: every line has a source; curve and real cash yield math', () => {
  const b = marketBrief({ priceDoc, t3m: 4.0, t10y: 3.5, cpiYoy: 3.0, hysa: 4.4 });
  assert.ok(b.length >= 7);
  for (const x of b) assert.ok(x.src && x.head && x.text, x.id);
  assert.match(b.find((x) => x.id === 'curve').head, /Inverted by 0\.50/);
  assert.match(b.find((x) => x.id === 'cash').head, /\+1\.4 pts real/);
  assert.equal(marketBrief({}).length, 0, 'no data, no claims');
});

test('money moves: safest first, after-fee math, risk labels, paper-only trades', () => {
  const lr = longRun(returns);
  const m = moneyMovesList({ hysa: 4.4, t3m: 3.9, cardApr: 22.36, lr, priceDoc });
  assert.deepEqual(m.map((x) => x.riskK), [...m.map((x) => x.riskK)].sort((a, b) => a - b));
  assert.equal(m[0].id, 'debt');
  assert.equal(m[m.length - 1].id, 'paper');
  assert.match(m.find((x) => x.id === 'hysa').math, /\$440 a year/);
  assert.match(m.find((x) => x.id === 'paper').math, /0\.07 × contracts × price × \(1 − price\)/);
  assert.match(m.find((x) => x.id === 'paper').math, /1\.25% each way plus slippage/);
  assert.ok(feeDrag(10000, 30, 0.07, 0.0003) > feeDrag(10000, 30, 0.07, 0.01));
  for (const x of m) assert.match(x.src.url, /^https:\/\//, x.id);
  const html = movesHtml(m);
  assert.match(html, /Not personal advice/);
  assert.doesNotMatch(html, /you should|guaranteed profit|can't lose/i);
});

test('personal read uses only the typed numbers; the analyst asks for setup without them', () => {
  const nw = { count: 2, net: 9000, assets: 12000, debts: 3000, by: { cash: 6000, investments: 6000, crypto: 0, asset: 0, debt: 3000 } };
  const p = personalRead({ nw, profile: { takeHome: 4000, spend: 3000 }, priciest: { name: 'Card', rate: 24 }, lr: longRun(returns) });
  assert.equal(p.find((x) => x.id === 'cushion').head, '2.0 months of cash');
  assert.match(p.find((x) => x.id === 'debt').text, /guaranteed return/);
  assert.match(analystHtml({ brief: [], personal: [] }), /Set up your roadmap/);
});
