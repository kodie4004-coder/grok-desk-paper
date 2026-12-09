import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { benchRepairProgress, practiceSpark } from '../engine/repair-progress.js';
import { benchRelease } from '../engine/learn.js';
import { repairCardHtml, repairStatus, repairRows, shortDay } from '../engine/repair-view.js';

const now = Date.parse('2026-12-09T12:00:00Z');
// Practice rows on train days (before the 12-08 holdout), $0 shadow lines.
const practice = (id, pnls, day = '2026-12-05') => pnls.map((pnl, i) => ({ variant: id, allocated: false, pnl, window: day, openedAt: `${day}T00:${String(i % 60).padStart(2, '0')}:00Z` }));
const hold = [{ variant: 'late', allocated: false, pnl: 9, window: '2026-12-08', openedAt: '2026-12-08T01:00:00Z' }];

test('progress follows the bench release rule and agrees with benchRelease', () => {
  const rows = [...practice('late', Array(30).fill(0.1)), ...practice('mom', [...Array(25).fill(0.2), ...Array(20).fill(-0.4)]), ...practice('revert', Array(5).fill(0.3)), ...hold];
  const brain = { benched: ['late', 'mom', 'revert', 'mom-settle'], benchedSince: { 'mom-settle': '2026-12-08' } };
  const out = benchRepairProgress(rows, brain, now);
  const by = Object.fromEntries(out.map((r) => [r.id, r]));
  assert.equal(by.late.ready, true);
  assert.equal(by.late.checks, 3);
  assert.equal(by.late.n, 30, 'holdout-day rows are not counted');
  assert.equal(by.revert.checks, 1);
  assert.equal(by.revert.n, 5);
  assert.equal(by.mom.n, 45);
  assert.equal(by['mom-settle'].n, 0);
  const released = benchRelease(brain.benched, brain.benchedSince, rows.filter((r) => r.window !== '2026-12-08')).map((b) => b.id).sort();
  assert.deepEqual(out.filter((r) => r.ready).map((r) => r.id).sort(), released);
});

test('spark is the running after-fee total, thinned', () => {
  assert.deepEqual(practiceSpark([{ pnl: 1 }, { pnl: -0.5 }, { pnl: 0.25 }]), [1, 0.5, 0.75]);
  const long = practiceSpark(Array.from({ length: 100 }, () => ({ pnl: 1 })), 10);
  assert.equal(long.length, 10);
  assert.equal(long[9], 100);
});

test('pills use real fields only', () => {
  assert.equal(shortDay('2026-12-09'), 'Dec 9');
  assert.equal(repairStatus({ n: 0, since: '2026-12-09' }).label, 'Benched · since Dec 9');
  assert.equal(repairStatus({ n: 12, checks: 1, of: 3 }).label, 'Repair · 1/3');
  assert.equal(repairStatus({ n: 40, checks: 3, of: 3, ready: true }).label, 'Ready · next review');
  assert.equal(repairStatus({ since: null }, false).label, 'Benched');
});

test('card falls back to the brain bench list without inventing progress', () => {
  const html = repairCardHtml({ today: {}, brain: { benched: ['mom'], benchedSince: { mom: '2026-12-08' } } });
  assert.match(html, /Benched · since Dec 8/);
  assert.doesNotMatch(html, /Repair · /);
  assert.equal(repairRows(null, null).rows.length, 0);
  assert.equal(repairCardHtml({}), '');
});

test('card sorts closest first, folds the rest, and has no live control', () => {
  const row = (id, checks, n) => ({ id, family: 'mom', since: null, n, need: 20, mean: checks > 1 ? 0.05 : -0.1, lastN: 30, lastNeed: 30, lastMean: -0.1, checks, of: 3, ready: false, pinned: id === 'b', spark: [0.1, 0.2, 0.3] });
  const today = { benchRepair: [row('a', 1, 25), row('b', 2, 40), ...['c', 'd', 'e', 'f', 'g'].map((id) => row(id, 1, 21))] };
  const html = repairCardHtml({ today, focus: { benched: ['a'] } });
  assert.ok(html.indexOf('>b<') < html.indexOf('>a<'));
  assert.match(html, /All 7 benched/);
  assert.match(html, /Pinned at \$0/);
  assert.match(html, /focus loss bench/);
  assert.match(html, /Repair · 2\/3/);
  assert.doesNotMatch(html, /execute|go live|wallet|<input|<button/i);
});

test('service worker caches the repair view module', () => {
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(sw, /'engine\/repair-view\.js'/);
});
