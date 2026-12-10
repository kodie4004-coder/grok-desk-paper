import test from 'node:test';
import assert from 'node:assert/strict';
import { reviewBrain, defaultBrain, benchRelease } from '../engine/learn.js';

const day = (d) => Date.parse(d + 'T12:00:00Z');
function practice(variant, d, pnls) {
  return pnls.map((pnl, i) => ({
    variant, family: 'late', allocated: false, skipped: false, role: 'shadow', pnl, sizeUsd: 2, series: 'KXBTC15M', ticker: variant + d + i,
    window: d, closeTime: d + 'T12:00:00Z', openedAt: d + 'T01:' + String(i % 60).padStart(2, '0') + ':00Z', settledAt: d + 'T01:' + String(i % 60).padStart(2, '0') + ':30Z',
  }));
}

test('an undated benched bot gets the review day as its bench date, once', () => {
  const rows = practice('late', '2026-12-01', Array(40).fill(-0.5));
  const first = reviewBrain({ ...defaultBrain(), benched: ['late'], benchedSince: { 'mom-settle': '2026-12-08' } }, rows, day('2026-12-10'), { iters: 20 });
  assert.equal(first.benchedSince.late, '2026-12-10');
  assert.equal(first.benchedSince['mom-settle'], '2026-12-08');
  const again = reviewBrain(first, rows, day('2026-12-12'), { iters: 20 });
  assert.equal(again.benchedSince.late, '2026-12-10');
});

test('old losses no longer count against repair, but the same gate still applies', () => {
  const old = practice('late', '2026-12-01', Array(200).fill(-0.5));
  const fresh = practice('late', '2026-12-11', Array(31).fill(0.2));
  assert.equal(benchRelease(new Set(['late']), {}, [...old, ...fresh]).length, 0);
  assert.equal(benchRelease(new Set(['late']), { late: '2026-12-10' }, [...old, ...fresh]).length, 1);
  const few = practice('late', '2026-12-11', Array(10).fill(0.2));
  assert.equal(benchRelease(new Set(['late']), { late: '2026-12-10' }, [...old, ...few]).length, 0);
  const losing = practice('late', '2026-12-11', Array(40).fill(-0.1));
  assert.equal(benchRelease(new Set(['late']), { late: '2026-12-10' }, [...old, ...losing]).length, 0);
});
