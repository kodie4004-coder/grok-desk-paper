import test from 'node:test';
import assert from 'node:assert/strict';
import { decision, otherActive } from '../runner/queue-next.mjs';

const self = 44441797302;

test('an empty in-progress list still dispatches', () => {
  // The 02:09Z run was alive and the API returned no in-progress rows.
  assert.equal(otherActive([], self).length, 0);
  assert.equal(decision([], self), 'dispatch');
});

test('this run being in progress does not count as someone else', () => {
  const runs = [{ databaseId: self, status: 'in_progress' }];
  assert.equal(decision(runs, self), 'dispatch');
});

test('a queued or running successor skips another dispatch', () => {
  const runs = [
    { databaseId: self, status: 'in_progress' },
    { databaseId: self + 1, status: 'queued' },
  ];
  assert.equal(decision(runs, self), 'skip');
  assert.equal(decision([{ databaseId: 9, status: 'waiting' }], self), 'skip');
  assert.equal(decision([{ databaseId: 9, status: 'completed' }], self), 'dispatch');
});

test('a missing list is an error, not a silent skip', () => {
  assert.throws(() => decision(null, self), /run list is missing/);
  assert.throws(() => decision([], 'nope'), /run list is missing/);
});

test('a queued row stuck for hours is a ghost and does not block the chain', () => {
  const now = Date.parse('2026-12-08T14:18:00Z');
  const ghost = { databaseId: 47899683615, status: 'queued', createdAt: '2026-12-07T19:13:46Z' };
  assert.equal(decision([ghost], self, now), 'dispatch');
  const fresh = { databaseId: 9, status: 'queued', createdAt: '2026-12-08T14:10:00Z' };
  assert.equal(decision([ghost, fresh], self, now), 'skip');
  // A long in-progress run is real work, not a ghost.
  assert.equal(decision([{ databaseId: 8, status: 'in_progress', createdAt: '2026-12-08T08:00:00Z' }], self, now), 'skip');
  // No timestamp keeps the old, cautious reading.
  assert.equal(decision([{ databaseId: 7, status: 'queued' }], self, now), 'skip');
});

test('the kick watchdog restarts a stale chain past a ghost queued row', async () => {
  const { watchdogDecision } = await import('../runner/watch-snapshot.mjs');
  const now = Date.parse('2026-12-08T14:18:00Z');
  const runs = [
    { databaseId: 48014797059, status: 'completed', createdAt: '2026-12-08T07:55:15Z', updatedAt: '2026-12-08T08:00:00Z' },
    { databaseId: 47899683615, status: 'queued', createdAt: '2026-12-07T19:13:46Z', updatedAt: '2026-12-07T19:13:46Z' },
  ];
  assert.equal(watchdogDecision(runs, now), 'dispatch');
});
