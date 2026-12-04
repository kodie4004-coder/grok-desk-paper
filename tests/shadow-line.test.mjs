import test from 'node:test';
import assert from 'node:assert/strict';
import { shadowDecisionLine } from '../engine/learn.js';

test('no shadow gives no line', () => {
  assert.equal(shadowDecisionLine([], { a: 1 }), null);
});

test('all bots in shadow does not claim others keep bets', () => {
  const line = shadowDecisionLine(['a', 'b'], { a: 0, b: 0, c: 0 });
  assert.match(line, /2 bots are in shadow/);
  assert.match(line, /No bot takes \$2 bets/);
  assert.doesNotMatch(line, /Other bots keep/);
});

test('names the bots that still bet', () => {
  const line = shadowDecisionLine(['a'], { a: 0.5, b: 0.5 });
  assert.match(line, /^a is in shadow/);
  assert.match(line, /Other bots keep the \$2 bets \(b\)/);
});

test('the coin-flip control never counts as taking $2 bets', () => {
  const line = shadowDecisionLine(['a', 'b'], { a: 0, b: 0, flip: 1 });
  assert.ok(!line.includes('Other bots keep'));
  assert.ok(line.includes('No bot takes $2 bets until one passes repair.'));
});
