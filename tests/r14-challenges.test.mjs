import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../engine/challenges.js';
import { challengesPageHtml, celebrateHtml } from '../engine/challenges-view.js';

const day = (d, h = 9) => new Date(2026, 11, d, h).getTime();

test('catalog totals are real arithmetic', () => {
  assert.equal(C.totalOf(C.findChallenge('week52')), 1378);
  assert.equal(C.totalOf(C.findChallenge('week52r')), 1378);
  assert.equal(C.totalOf(C.findChallenge('env100'), { seed: 42 }), 5050);
  assert.equal(C.totalOf(C.findChallenge('day5')), 150);
  assert.equal(C.totalOf(C.findChallenge('nospend')), null, 'log challenges have no made-up total');
  const env = Array.from({ length: 100 }, (_, i) => C.findChallenge('env100').amount(i, { seed: 42 }));
  assert.equal(new Set(env).size, 100);
});

test('custom goals split into whole dollars that add up exactly', () => {
  for (const [t, n] of [[1000, 12], [999, 7], [50, 52]]) {
    let sum = 0; for (let i = 0; i < n; i++) sum += C.stepShare(t, n, i);
    assert.equal(sum, t);
  }
  const r = C.startChallenge({}, 'custom', { custom: { name: 'Car fund', target: 1000, steps: 12, unit: 'week' } });
  const p = C.progressOf(r.id, r.store.active[r.id]);
  assert.equal(p.total, 1000); assert.equal(p.c.title, 'Car fund');
});

test('streak counts local days, a freeze covers one missed day', () => {
  let s = C.startChallenge({}, 'day5').store;
  for (let d = 1; d <= 7; d++) s = C.checkIn(s, 'day5', d - 1, { now: day(d) }).store;
  assert.equal(s.streak.n, 7); assert.equal(s.streak.freezes, 1, 'a freeze every 7 days');
  const r = C.checkIn(s, 'day5', 7, { now: day(9) });
  assert.ok(r.events.some((e) => e.kind === 'freeze-used'));
  assert.equal(r.store.streak.n, 8); assert.equal(r.store.streak.freezes, 0);
  const broken = C.checkIn(r.store, 'day5', 8, { now: day(12) }).store;
  assert.equal(broken.streak.n, 1); assert.equal(broken.streak.best, 8);
  assert.equal(C.streakNow(broken.streak, C.localDay(day(14))), 0);
  const same = C.checkIn(broken, 'day5', 9, { now: day(12, 20) }).store;
  assert.equal(same.streak.n, 1, 'two check-ins on one day count once');
});

test('milestones fire once, undo takes XP back', () => {
  let s = C.startChallenge({}, 'nospend').store; const seen = [];
  for (let i = 0; i < 8; i++) { const r = C.checkIn(s, 'nospend', i, { logged: 40, now: day(1 + i) }); s = r.store; seen.push(...r.events.filter((e) => e.kind !== 'xp' && e.kind !== 'freeze-used').map((e) => e.kind + e.pct)); }
  assert.deepEqual(seen, ['milestone0.25', 'milestone0.5', 'milestone0.75', 'complete1']);
  assert.equal(C.progressOf('nospend', s.active.nospend).saved, 320);
  const xp = s.xp; s = C.checkIn(s, 'nospend', 7).store;
  assert.equal(s.xp, xp - C.XP_CHECKIN); assert.equal(s.active.nospend.done.length, 7);
  s = C.checkIn(s, 'nospend', 7, { logged: 40 }).store;
  assert.equal(s.active.nospend.seen.filter((m) => m === 1).length, 1);
});

test('old Save squares migrate, junk is cleaned', () => {
  const s = C.migrateOld({}, { challenges: { week52: { started: 1, done: [0, 1, 2], kept: 0 }, cook: { done: [0], kept: 25 }, bogus: { done: [1] } } });
  assert.deepEqual(Object.keys(s.active).sort(), ['cook', 'week52']);
  assert.equal(C.progressOf('week52', s.active.week52).saved, 6);
  assert.equal(C.progressOf('cook', s.active.cook).saved, 25);
  const j = C.cleanChallenges({ active: { week52: { done: [999, -1, 'x', 2] } }, xp: -5, streak: { last: 'nope', freezes: 99 } });
  assert.deepEqual(j.active.week52.done, [2]); assert.equal(j.xp, 0); assert.equal(j.streak.last, null); assert.equal(j.streak.freezes, C.FREEZE_MAX);
});

test('page shows the streak, the next step and an honest note', () => {
  let s = C.startChallenge({}, 'week52').store;
  s = C.checkIn(s, 'week52', 0, { now: day(3) }).store;
  const { hero, body } = challengesPageHtml(s, { today: C.localDay(day(4)) });
  assert.match(hero, /day streak/); assert.match(hero, /brand\/challenges/);
  assert.match(body, /Move <b>\$2<\/b> to savings/);
  assert.match(body, /data-ch-go="week52"/);
  assert.match(body, /Move the money in your own bank/);
  const p = C.progressOf('week52', s.active.week52);
  assert.match(celebrateHtml({ kind: 'milestone', pct: 0.25, xp: 50 }, p), /25% milestone/);
});
