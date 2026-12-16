import test from 'node:test';
import assert from 'node:assert/strict';
import { reviewBrain, riskShadow, defaultBrain, benchRelease, benchReturnLine, nextBenchReturned } from '../engine/learn.js';

const now = Date.parse('2026-12-07T12:00:00Z');

function practice(variant, day, pnls, extra = {}) {
  return pnls.map((pnl, i) => ({
    variant, family: 'late', allocated: false, skipped: false, role: 'shadow', pnl, sizeUsd: 2, series: 'KXBTC15M', ticker: variant + day + i,
    window: day, closeTime: day + 'T12:00:00Z',
    openedAt: day + 'T' + String(Math.floor(i / 60)).padStart(2, '0') + ':' + String(i % 60).padStart(2, '0') + ':00Z',
    settledAt: day + 'T' + String(Math.floor(i / 60)).padStart(2, '0') + ':' + String(i % 60).padStart(2, '0') + ':30Z',
    ...extra,
  }));
}

test('a benched bot with 30 positive practice trades on train days returns', () => {
  const rows = [...practice('late-fair', '2026-12-04', Array(30).fill(0.2)), ...practice('late-fair', '2026-12-06', [0.2])];
  const back = benchRelease(new Set(['late-fair']), {}, rows);
  assert.deepEqual(back.map((b) => b.id), ['late-fair']);
  assert.equal(back[0].n, 31);
  const out = reviewBrain({ ...defaultBrain(), benched: ['late-fair'], benchedSince: { 'late-fair': '2026-12-03' }, shadow: ['late-fair'] }, rows, now, { iters: 20 });
  assert.equal(out.benched.includes('late-fair'), false);
  assert.equal(out.benchReturned['late-fair'], '2026-12-04');
  assert.equal(nextBenchReturned({ ...defaultBrain(), benched: ['late-fair'], benchedSince: { 'late-fair': '2026-12-03' } }, rows, now)['late-fair'], out.benchReturned['late-fair']);
  assert.match(benchReturnLine(out.backFromBench), /late-fair \(30 practice trades, mean \+\$0\.20 after fees\)/);
  const risk = riskShadow(out, rows, now);
  assert.equal(risk.shadow.includes('late-fair'), false);
});

test('a benched bot whose last 30 practice trades average below zero stays benched', () => {
  const rows = practice('late-fair', '2026-12-04', [...Array(140).fill(0.5), ...Array(30).fill(-0.3)]);
  assert.equal(benchRelease(new Set(['late-fair']), {}, rows).length, 0);
  const out = reviewBrain({ ...defaultBrain(), benched: ['late-fair'] }, rows, now, { iters: 20 });
  assert.ok(out.benched.includes('late-fair'));
  assert.ok(riskShadow({ ...out, shadow: ['late-fair'] }, rows, now).shadow.includes('late-fair'));
});

test('skipped rows are not practice and do not release a bench', () => {
  const rows = practice('late-fair', '2026-12-04', Array(30).fill(0.2), { skipped: true });
  assert.equal(benchRelease(new Set(['late-fair']), {}, rows).length, 0);
});

test('holdout-day practice does not release a bench', () => {
  // 2026-12-06 is the newest finished day, so it is the holdout and is not used.
  const rows = [...practice('late-fair', '2026-12-04', Array(5).fill(0.2)), ...practice('late-fair', '2026-12-06', Array(40).fill(0.2))];
  const out = reviewBrain({ ...defaultBrain(), benched: ['late-fair'] }, rows, now, { iters: 20 });
  assert.ok(out.benched.includes('late-fair'));
});

test('practice before the bench date does not count toward release', () => {
  const rows = practice('late-fair', '2026-12-03', Array(30).fill(0.2));
  assert.equal(benchRelease(new Set(['late-fair']), { 'late-fair': '2026-12-04' }, rows).length, 0);
});

test('a returned bot is not benched again by its old pre-bench losses', () => {
  const old = practice('late-fair', '2026-12-01', Array(40).fill(-0.5), { allocated: true, role: 'challenger' });
  const brain = { ...defaultBrain(), benched: [], benchReturned: { 'late-fair': '2026-12-04' } };
  const out = reviewBrain(brain, [...old, ...practice('late-fair', '2026-12-05', [0.1, 0.1]), ...practice('late-fair', '2026-12-06', [0.1])], now, { iters: 20 });
  assert.equal(out.benched.includes('late-fair'), false);
  const fresh = practice('late-fair', '2026-12-05', Array(40).fill(-0.5), { allocated: true, role: 'challenger' });
  const again = reviewBrain(brain, [...old, ...fresh, ...practice('late-fair', '2026-12-06', [0.1])], now, { iters: 20 });
  assert.ok(again.benched.includes('late-fair'));
  assert.equal(again.benchedSince['late-fair'], '2026-12-07');
});
