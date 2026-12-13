import test from 'node:test';
import assert from 'node:assert/strict';
import { botCards } from '../engine/learn.js';

const row = (variant, day, pnl, allocated = false) => ({
  variant, family: 'late', allocated, pnl,
  openedAt: day + 'T12:00:00.000Z', closeTime: day + 'T12:15:00Z', window: day,
});

test('bot card repair counts only practice since the bench, on train days', () => {
  const now = Date.parse('2026-12-13T14:00:00Z');
  const rows = [];
  for (let i = 0; i < 50; i++) rows.push(row('late', '2026-12-05', 0.5)); // before the bench
  for (let i = 0; i < 25; i++) rows.push(row('late', '2026-12-12', 0.5)); // holdout day
  for (let i = 0; i < 25; i++) rows.push(row('late', '2026-12-13', 0.5)); // today
  for (let i = 0; i < 5; i++) rows.push(row('late', '2026-12-11', -0.1)); // train, after bench
  const brain = { benched: ['late'], shadow: [], benchedSince: { late: '2026-12-11' }, shadowSince: { late: '2026-11-25' } };
  const card = botCards(rows, brain, now).find((b) => b.id === 'late');
  assert.equal(card.repairN, 5);
  assert.equal(card.repairPass, false);
  assert.equal(card.repairReady, false);
  assert.equal(card.repairSince, '2026-12-11');
  assert.equal(card.repairNeed, 20);
});

test('bot card is ready only when the gate and the last 30 both pass', () => {
  const now = Date.parse('2026-12-14T14:00:00Z');
  const rows = [];
  for (let i = 0; i < 30; i++) rows.push(row('late', '2026-12-12', 0.2));
  rows.push(row('mom', '2026-12-13', 0.1)); // Dec 13 is the holdout, so Dec 12 is train
  const brain = { benched: ['late'], benchedSince: { late: '2026-12-11' } };
  const card = botCards(rows, brain, now).find((b) => b.id === 'late');
  assert.equal(card.repairN, 30);
  assert.equal(card.repairPass, true);
  assert.equal(card.repairReady, true);
});
