import test from 'node:test';
import assert from 'node:assert/strict';
import { stepJournal, defaultBrain, evidenceWeights, rollingDemote, riskShadow, practiceCleared } from '../engine/learn.js';

const now = Date.parse('2026-12-15T12:00:00Z');

function allocated(variant, window, pnl, n, tag) {
  return Array.from({ length: n }, (_, i) => ({
    variant,
    allocated: true,
    pnl,
    window,
    closeTime: window + 'T12:00:00Z',
    settledAt: window + 'T18:00:00Z',
    openedAt: window + 'T11:00:00Z',
    series: 'KXBTC15M',
    ticker: tag + i,
    sizeUsd: 2,
  }));
}

test('old allocated losses do not zero a bot that has returned from the bench', () => {
  const rows = [
    ...allocated('late', '2026-11-19', -0.3, 11, 'old'),
    ...allocated('late', '2026-12-13', -0.5, 8, 'edge'),
  ];
  const brain = {
    ...defaultBrain(),
    benched: [],
    shadow: ['late'],
    shadowSince: {},
    benchReturned: { late: '2026-12-13' },
    weights: { late: 0 },
  };
  const weights = evidenceWeights(rows, brain, now, 40);
  assert.equal(weights.late, 0.25);
  assert.equal(weights.flip, 0);
  const next = stepJournal({ markets: [], open: [], quotes: {}, brain, settledRows: rows, now });
  assert.equal(next.brain.weights.late, 0.25);
  assert.equal(next.brain.shadow.includes('late'), false);
});

test('a bot with no bench return still goes to weight 0 on old allocated losses', () => {
  const rows = allocated('late', '2026-11-19', -0.3, 11, 'old');
  const brain = { ...defaultBrain(), weights: { late: 0.2 } };
  const weights = evidenceWeights(rows, brain, now, 40);
  assert.equal(weights.late, 0);
  assert.equal(weights.flip, 0);
  const next = stepJournal({ markets: [], open: [], quotes: {}, brain, settledRows: rows, now });
  assert.equal(next.brain.weights.late, 0);
});

test('a focus-benched bot stays at weight 0 after a bench return; a pinned bot with no new allocated rows keeps the starter', () => {
  const rows = [
    ...allocated('late-tight', '2026-11-19', -0.3, 10, 'tight'),
    ...allocated('scalp-95', '2026-11-19', -0.3, 10, 'pocket'),
  ];
  const brain = {
    ...defaultBrain(),
    benched: [],
    shadow: ['late-tight', 'scalp-95'],
    shadowSince: {},
    benchReturned: { 'late-tight': '2026-12-12', 'scalp-95': '2026-12-12' },
  };
  const next = stepJournal({ markets: [], open: [], quotes: {}, brain, settledRows: rows, now });
  assert.equal(next.brain.weights['late-tight'], 0);
  assert.equal(next.brain.weights['scalp-95'], 0.25);
  assert.equal(next.brain.weights.flip, 0);
});

test('eight new losing allocated rows after a return drop the weight to 0', () => {
  const rows = [
    ...allocated('late', '2026-11-19', -0.3, 11, 'old'),
    ...allocated('late', '2026-12-14', -0.5, 8, 'new'),
  ];
  const brain = { ...defaultBrain(), benched: [], shadow: [], shadowSince: {}, benchReturned: { late: '2026-12-13' } };
  const weights = evidenceWeights(rows, brain, now, 40);
  assert.equal(weights.late, 0);
  const next = stepJournal({ markets: [], open: [], quotes: {}, brain, settledRows: rows, now });
  assert.equal(next.brain.weights.late, 0);
});

test('rolling demote ignores allocated losses from before the bench return', () => {
  const old = allocated('late', '2026-11-19', -0.5, 30, 'old');
  assert.equal(rollingDemote(old, 40).some((d) => d.id === 'late'), true);
  assert.equal(rollingDemote(old, 40, { benchReturned: { late: '2026-12-13' } }).some((d) => d.id === 'late'), false);
  const fresh = allocated('late', '2026-12-14', -0.5, 30, 'new');
  assert.equal(rollingDemote([...old, ...fresh], 40, { benchReturned: { late: '2026-12-13' } }).some((d) => d.id === 'late'), true);
});

test('a returned bot is not kept in shadow by pre-return practice, and a later day loss still shadows', () => {
  const oldPractice = Array.from({ length: 30 }, (_, i) => ({
    variant: 'late',
    allocated: false,
    skipped: false,
    pnl: -0.4,
    window: '2026-11-19',
    openedAt: `2026-11-19T01:${String(i).padStart(2, '0')}:00Z`,
    settledAt: `2026-11-19T01:${String(i).padStart(2, '0')}:30Z`,
  }));
  assert.equal(practiceCleared(oldPractice, 'late', null), false);
  const brain = { ...defaultBrain(), shadow: ['late'], shadowSince: {}, benched: [], benchReturned: { late: '2026-12-13' } };
  const freed = riskShadow(brain, oldPractice, now);
  assert.equal(freed.shadow.includes('late'), false);
  const stayed = riskShadow({ ...brain, benched: ['late'] }, oldPractice, now);
  assert.equal(stayed.shadow.includes('late'), true);
  const dayLoss = [{
    variant: 'late', allocated: true, pnl: -6, sizeUsd: 2,
    window: '2026-12-14', settledAt: '2026-12-14T22:00:00Z', openedAt: '2026-12-14T21:00:00Z',
  }];
  const held = riskShadow(brain, [...oldPractice, ...dayLoss], now);
  assert.equal(held.shadow.includes('late'), true);
  assert.equal(held.shadowSince.late, '2026-12-14');
});
