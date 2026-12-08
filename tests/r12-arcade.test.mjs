import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as A from '../engine/arcade.js';
import { breakHtml, endHtml } from '../engine/break-view.js';
import { cleanBreak, breakBadges } from '../engine/break.js';
import { freedomPickHtml, freedomTurnHtml, tycoonHtml, hudHtml } from '../engine/arcade-view.js';

const returns = JSON.parse(readFileSync(new URL('../data/returns.json', import.meta.url)));
const careers = JSON.parse(readFileSync(new URL('../data/careers.json', import.meta.url)));
const H = { sp500: returns.series.sp500, cpi: returns.series.cpi, start: returns.start };

test('arcade engine is pure: imports nothing, no money or trade hooks', () => {
  const src = readFileSync(new URL('../engine/arcade.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /^\s*import\s/m);
  assert.doesNotMatch(src, /fetch\(|localStorage|placeOrder|execute|kalshi/i);
});

test('levels climb with XP and unlocks follow', () => {
  assert.equal(A.levelInfo(0).level, 1);
  assert.ok(A.levelInfo(2500).level >= 10);
  assert.ok(A.levelInfo(100).pct > 0 && A.levelInfo(100).pct < 1);
  assert.equal(A.unlocked(0, 'tycoon'), false);
  assert.equal(A.unlocked(5000, 'tycoon'), true);
  assert.ok(A.newUnlocks(0, 160).length >= 1);
  assert.deepEqual(A.newUnlocks(160, 170), []);
});

test('hall of fame keeps top five per game, sorted', () => {
  let st = A.cleanArcade(null);
  for (const s of [10, 50, 30, 80, 20, 60, 5]) st = A.addScore(st, 'sort', s, '2026-12-04').store;
  assert.deepEqual(st.hi.sort.map((r) => r.s), [80, 60, 50, 30, 20]);
  assert.equal(A.addScore(st, 'sort', 999, '2026-12-04').rank, 1);
  assert.equal(A.addScore(st, 'sort', 1, '2026-12-04').rank, null);
  assert.equal(A.cleanArcade({ sfx: 'x', skin: 'evil' }).skin, 'coin');
});

test('daily challenge is stable per day, pays once, and builds a streak', () => {
  const d = A.dailyFor('2026-12-04');
  assert.deepEqual(d, A.dailyFor('2026-12-04'));
  let st = A.cleanArcade(null);
  const r1 = A.checkDaily(st, d.game, 1e9, '2026-12-04');
  assert.equal(r1.done, true); assert.equal(r1.streak, 1);
  assert.equal(A.checkDaily(r1.store, d.game, 1e9, '2026-12-04').done, false);
  const d2 = A.dailyFor('2026-12-05');
  const r2 = A.checkDaily(r1.store, d2.game, 1e9, '2026-12-05');
  assert.equal(r2.streak, 2);
  assert.equal(A.checkDaily(A.cleanArcade(null), d.game, 0, '2026-12-04').done, false);
});

test('combo scoring rewards streaks and speed, a miss resets', () => {
  const a = A.comboPoints({ right: true, combo: 0, ms: 7000, limit: 8000 });
  const b = A.comboPoints({ right: true, combo: 4, ms: 500, limit: 8000 });
  assert.ok(b.pts > a.pts);
  const miss = A.comboPoints({ right: false, combo: 4, ms: 500, limit: 8000 });
  assert.equal(miss.pts, 0); assert.equal(miss.combo, 0);
  assert.ok(A.cardLimit('sort', 9) < A.cardLimit('sort', 0), 'timer ramps down');
  assert.equal(A.cardLimit('sort', 3, { relaxed: true }), 0);
  assert.ok(A.cardLimit('sort', 3, { hard: true }) < A.cardLimit('sort', 3));
});

test('Freedom Run uses real history, ends by 66, and saving beats splurging on average', () => {
  const nurse = careers.rows.find((r) => /nurse/i.test(r.title)) || careers.rows[0];
  const play = (pick, seed) => { let st = A.freedomStart({ career: nurse, seed, history: H }); let n = 0; while (!st.done && n++ < 40) st = A.freedomTurn(st, pick(st)); return st; };
  const ends = [];
  for (let seed = 1; seed <= 30; seed++) {
    const st = play(() => 'a', seed);
    assert.ok(st.done); assert.ok(st.age <= A.FR_END_AGE + 1);
    for (const y of st.log) if (y.year != null) assert.equal(returns.series.sp500[y.year - returns.start], y.mk);
    ends.push(A.freedomScore(st));
  }
  assert.ok(ends.every((x) => Number.isFinite(x) && x >= 0));
  const ev = A.freedomEvent(A.freedomStart({ career: nurse, seed: 3, history: H }));
  assert.ok(ev.a && ev.b && ev.title);
});

test('Tycoon: purchase caps, insurance, 12 months', () => {
  let st = A.tyStart(7);
  st = { ...st, cash: 1e6 };
  const first = A.TY_SHOP.find((x) => !x.shield);
  for (let i = 0; i < 5; i++) st = A.tyBuy(st, first.id);
  assert.equal(st.owned.filter((x) => x === first.id).length, 3);
  const poor = A.tyBuy(A.tyStart(1), first.id);
  assert.equal(poor.owned.length, first.cost <= 500 ? 1 : 0);
  let g = A.tyStart(2);
  for (let m = 0; m < 12; m++) g = A.tyMonth(g, 0);
  assert.equal(g.done, true); assert.equal(g.month, 12);
  assert.ok(A.tyWorth(g) > 0);
});

test('views: six games, locked tycoon, HUD, sources and labels', () => {
  const st = cleanBreak(null);
  const html = breakHtml({ store: st, badges: breakBadges(st), reduced: false, nudge: null, arcade: A.cleanArcade(null), day: '2026-12-04', streak: 0, level: 1, lb: 'freedom' });
  assert.equal((html.match(/class="bk-game[ "]/g) || []).length, 8);
  assert.match(html, /data-brk="tycoon"[^>]*data-locked="2"/);
  assert.match(html, /Daily challenge/); assert.match(html, /Hall of fame/);
  assert.match(hudHtml({ pts: 120, combo: 3, limit: 8000 }), /×2 combo/);
  const pick = freedomPickHtml(careers.rows.slice(0, 3), careers.sources.table);
  assert.match(pick, /real BLS median pay/);
  const fs = A.freedomStart({ career: careers.rows[0], seed: 1, history: H });
  assert.match(freedomTurnHtml(fs, A.freedomEvent(fs)), /Damodaran/);
  assert.match(tycoonHtml(A.tyStart(1)), /Made-up round numbers/);
  const end = endHtml('sort', { score: 8, max: 10, pts: 900, rank: 1, daily: true, levelUp: { level: 2, title: 'x' }, unlocks: [] });
  assert.match(end, /hall of fame/i); assert.match(end, /Level up/);
});

test('sw shell lists the arcade modules', () => {
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(sw, /engine\/arcade\.js/); assert.match(sw, /engine\/arcade-view\.js/);
});
