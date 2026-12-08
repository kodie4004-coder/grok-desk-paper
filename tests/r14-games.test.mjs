import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { rideWindow, rideStart, rideHold, rideTick, rideValue, rideResult, RIDE_START, RIDE_FEE, RIDE_POINTS, ITEMS, pickItem, catchStart, catchHit, catchMiss, catchMult, catchResult, CATCH_HEARTS } from '../engine/play.js';
import { GAMES, rideHtml, catchHtml, endHtml } from '../engine/break-view.js';
import { ARCADE_GAMES, DAILY_POOL, addScore, cleanArcade } from '../engine/arcade.js';
import { recordPlay } from '../engine/break.js';

const stocks = JSON.parse(readFileSync(new URL('../data/portfolio-prices.json', import.meta.url)));
const crypto = JSON.parse(readFileSync(new URL('../data/spot-candles.json', import.meta.url)));
const flat = (prices) => ({ kind: 'stock', ticker: 'TEST', prices, from: '2025-01-02', to: '2025-06-30', every: 'daily', source: 'test' });

test('ride windows are slices of real closes, never invented', () => {
  for (let seed = 1; seed < 40; seed++) {
    const w = rideWindow({ stocks, crypto }, seed);
    assert.equal(w.prices.length, RIDE_POINTS);
    if (w.kind === 'stock') {
      const c = stocks.tickers[w.ticker].c; const i = stocks.tickers[w.ticker].d.indexOf(w.from);
      assert.deepEqual(w.prices, c.slice(i, i + RIDE_POINTS));
    } else {
      const set = new Set(crypto.closes[w.ticker].map((r) => r.px));
      assert.ok(w.prices.every((p) => set.has(p)));
    }
  }
  const kinds = new Set(Array.from({ length: 60 }, (_, s) => rideWindow({ stocks, crypto }, s + 1).kind));
  assert.ok(kinds.has('stock') && kinds.has('crypto'), 'mixes stocks and crypto');
  assert.equal(rideWindow({}, 1), null);
});

test('riding a rising chart makes money minus the labeled fee', () => {
  const p = Array.from({ length: RIDE_POINTS }, (_, i) => 100 + i);
  let s = rideStart(flat(p));
  s = rideHold(s, true);
  assert.equal(s.cash, 0); assert.ok(Math.abs(s.fees - RIDE_START * RIDE_FEE) < 1e-9);
  for (let i = 0; i < 50; i++) s = rideTick(s);
  s = rideHold(s, false);
  assert.equal(s.rides, 1); assert.equal(s.wins, 1); assert.equal(s.combo, 1);
  assert.ok(s.last.pnl > 0);
  const want = RIDE_START * (1 - RIDE_FEE) * (150 / 100) * (1 - RIDE_FEE);
  assert.ok(Math.abs(s.cash - want) < 1e-6);
});

test('holding through the end cashes out; buy-and-hold pays the same two fees', () => {
  const p = Array.from({ length: RIDE_POINTS }, (_, i) => 100 + i);
  let s = rideHold(rideStart(flat(p)), true);
  while (!s.done) s = rideTick(s);
  const r = rideResult(s);
  assert.ok(Math.abs(r.you - r.hold) < 1e-6);
  assert.equal(r.beat, false);
  assert.equal(r.pts, Math.round(r.you));
});

test('sitting out keeps $1,000 and says so; churn loses to fees on a flat chart', () => {
  let s = rideStart(flat(Array(RIDE_POINTS).fill(50)));
  while (!s.done) s = rideTick(s);
  const r = rideResult(s);
  assert.equal(r.you, RIDE_START); assert.match(r.lesson, /sat out/);
  let c = rideStart(flat(Array(RIDE_POINTS).fill(50)));
  for (let k = 0; k < 10; k++) { c = rideHold(c, true); c = rideTick(c); c = rideHold(c, false); c = rideTick(c); }
  assert.ok(rideValue(c) < RIDE_START); assert.equal(c.combo, 0);
});

test('coin catcher: combos multiply, fees cost hearts, the shield blocks one hit', () => {
  let s = catchStart();
  for (let i = 0; i < 5; i++) s = catchHit(s, 'coin').st;
  assert.equal(s.combo, 5); assert.equal(catchMult(5), 1.5);
  assert.equal(s.saved, 1 + 1 + 1 + 1 + 1.5);
  s = catchHit(s, 'shield').st; assert.ok(s.shield);
  const blocked = catchHit(s, 'fee'); assert.equal(blocked.fx.kind, 'block'); assert.equal(blocked.st.hearts, CATCH_HEARTS); assert.equal(blocked.st.shield, false);
  s = blocked.st;
  s = catchHit(s, 'bag').st; assert.equal(s.combo, 0); assert.equal(s.hearts, CATCH_HEARTS); assert.equal(s.impulse, 1);
  for (let i = 0; i < CATCH_HEARTS; i++) s = catchHit(s, 'fee').st;
  assert.equal(s.hearts, 0); assert.ok(s.done); assert.ok(s.saved >= 0);
  assert.equal(catchMiss({ ...catchStart(), combo: 4 }, 'coin').combo, 0);
  assert.equal(catchMiss({ ...catchStart(), combo: 4 }, 'fee').combo, 4, 'dodging a fee keeps the combo');
  assert.match(catchResult(s).lesson, /fee/);
});

test('item picks cover every kind and favor savings', () => {
  const n = {}; for (let i = 0; i < 2000; i++) { const k = pickItem(i / 2000); n[k] = (n[k] || 0) + 1; }
  for (const k of Object.keys(ITEMS)) assert.ok(n[k] > 0, k);
  assert.ok(n.coin > n.fee + n.bag);
});

test('both games are registered in the break list, arcade, daily pool and stores', () => {
  for (const id of ['ride', 'catch']) {
    const g = GAMES.find((x) => x.id === id); assert.ok(g && !g.lock, id);
    assert.ok(ARCADE_GAMES.includes(id)); assert.ok(DAILY_POOL.some((d) => d.game === id));
    assert.equal(addScore(cleanArcade({}), id, 1200, '2026-12-08', 'NVDA').rank, 1);
    assert.equal(recordPlay({}, id, { score: 900, max: 1000 }).store.best[id], 900);
  }
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  for (const f of ['engine/play.js', 'brand/games/ride.webp', 'brand/games/catch.webp']) assert.ok(sw.includes(`'${f}'`), f);
});

test('views: start overlays, a hold button, and an honest reveal at the end', () => {
  const w = flat(Array(RIDE_POINTS).fill(10));
  assert.match(rideHtml({ win: w }), /data-rd-start/); assert.match(rideHtml({ win: w }), /data-rd-hold/);
  assert.match(rideHtml({ win: w }), /0\.1% game fee/);
  assert.match(catchHtml({}), /data-cc-start/);
  const end = endHtml('ride', { win: w, you: 1010, hold: 998, beat: true, rides: 3, wins: 2, fees: 6, maxCombo: 2, xp: 20, text: 'x', lesson: 'y' });
  assert.match(end, /The chart was <b>TEST<\/b>/); assert.match(end, /Buy &amp; hold/); assert.match(end, /\$1,010/);
  assert.match(endHtml('catch', { saved: 88, caught: 40, maxCombo: 12, fees: 1, impulse: 0, xp: 10 }), /\$88/);
  assert.doesNotMatch(end + rideHtml({ win: w }) + catchHtml({}), /grok/i);
});
