import test from 'node:test';
import assert from 'node:assert/strict';
import {
  VARIANTS, signal, stepJournal, defaultBrain, reviewBrain, eligibleRows, pinCleared, MOM_CHEAP_ADDED_AT, LEARN_SIZE,
} from '../engine/learn.js';
import { RESEARCH_SHADOWS } from '../engine/focus-plan.js';
import { focusDoc } from '../engine/focus.js';
import { botStatus } from '../engine/home-view.js';

const byId = (id) => VARIANTS.find((v) => v.id === id);
const pocket = byId('mom-cheap-late');
const MIN = 60;
const now = Date.parse('2026-12-05T12:00:00Z');
const mk = (yesAsk, leftSec, over = {}) => ({ ticker: 'KXBTC15M-C', series: 'KXBTC15M', floorStrike: 100000, yesAsk, yesBid: yesAsk - 0.01, noAsk: +(1 - yesAsk + 0.01).toFixed(2), closeTime: new Date(now + leftSec * 1000).toISOString(), ...over });
const up = { spots: { BTC: { px: 100050 } } };
const down = { spots: { BTC: { px: 99950 } } };

test('mom-cheap-late is a pinned $2 mom shadow; mom and mom-strict are unchanged', () => {
  assert.deepEqual(
    { id: pocket.id, family: pocket.family, role: pocket.role, kind: pocket.kind, minLeft: pocket.minLeft, maxLeft: pocket.maxLeft, maxAsk: pocket.maxAsk, pinZero: pocket.pinZero, addedAt: pocket.addedAt },
    { id: 'mom-cheap-late', family: 'mom', role: 'challenger', kind: 'mom', minLeft: 120, maxLeft: 300, maxAsk: 0.60, pinZero: true, addedAt: MOM_CHEAP_ADDED_AT },
  );
  assert.equal(MOM_CHEAP_ADDED_AT, '2026-12-04T00:00:00.000Z');
  assert.equal(LEARN_SIZE, 2);
  assert.equal(byId('mom').maxAsk, undefined);
  assert.equal(byId('mom-strict').maxAsk, undefined);
  assert.deepEqual([byId('mom').minLeft, byId('mom').maxLeft, byId('mom').minMove], [120, 600, 0]);
  assert.equal(defaultBrain().champions.mom, 'mom');
  assert.equal(defaultBrain().addedAt['mom-cheap-late'], MOM_CHEAP_ADDED_AT);
  assert.ok(RESEARCH_SHADOWS.some((r) => r.id === 'mom-cheap-late' && r.book === 'kalshi'));
});

test('enters only when the ask is under 0.60 with 120 to 300 seconds left', () => {
  const yes = signal(pocket, mk(0.55, 200), now, up);
  assert.equal(yes.side, 'yes');
  assert.equal(yes.ask, 0.55);
  assert.equal(signal(pocket, mk(0.45, 200), now, down).side, 'no', 'NO side ask 0.56 is in the pocket');
  assert.ok(signal(pocket, mk(0.59, 120), now, up), '120 s is inside');
  assert.ok(signal(pocket, mk(0.59, 300), now, up), '300 s is inside');
  assert.equal(signal(pocket, mk(0.60, 200), now, up), null, 'ask 0.60 is not under 0.60');
  assert.equal(signal(pocket, mk(0.70, 200), now, up), null);
  assert.equal(signal(pocket, mk(0.30, 200), now, down), null, 'NO ask 0.71 is outside');
  assert.equal(signal(pocket, mk(0.55, 119), now, up), null);
  assert.equal(signal(pocket, mk(0.55, 301), now, up), null);
  // The parent mom rule still takes what the pocket skips.
  assert.ok(signal(byId('mom'), mk(0.70, 200), now, up));
  assert.ok(signal(byId('mom'), mk(0.55, 8 * MIN), now, up));
  assert.equal(signal(pocket, mk(0.55, 8 * MIN), now, up), null);
});

test('the journal logs it at $2 and the starter weight, not pinned at 0', () => {
  const market = { ...mk(0.55, 4 * MIN), title: 'BTC', noBid: 0.45, result: '' };
  const next = stepJournal({ markets: [market], open: [], quotes: {}, brain: defaultBrain(), existingIds: [], settledRows: [], spots: up.spots, now });
  const row = next.open.find((r) => r.variant === 'mom-cheap-late');
  assert.ok(row, 'mom-cheap-late opened a line');
  assert.equal(row.sizeUsd, 2);
  assert.equal(row.role, 'challenger');
  assert.equal(next.brain.shadow.includes('mom-cheap-late'), false);
  assert.equal(next.brain.weights['mom-cheap-late'], 0.25);
});

const settled = (variant, day, pnl, i) => ({ id: `${variant}:${day}:${i}`, variant, family: 'mom', series: `S${i % 9}`, ticker: `T${i}`, openedAt: `${day}T10:00:00.000Z`, closeTime: `${day}T10:15:00.000Z`, settledAt: `${day}T10:15:00.000Z`, window: day, pnl, allocated: false, price: 0.5, secondsLeft: 200 });

test('rows on or before the added day never count; that holdout cannot promote it', () => {
  const addedDay = MOM_CHEAP_ADDED_AT.slice(0, 10);
  const rows = [
    ...Array.from({ length: 30 }, (_, i) => settled('mom-cheap-late', '2026-12-02', 2, i)),
    ...Array.from({ length: 30 }, (_, i) => settled('mom-cheap-late', addedDay, 2, 100 + i)),
    ...Array.from({ length: 30 }, (_, i) => settled('mom', addedDay, -1, i)),
  ];
  assert.equal(eligibleRows(pocket, rows).length, 0);
  assert.equal(pinCleared(pocket, rows), false);
  const brain = reviewBrain(defaultBrain(), rows, now, { iters: 40 });
  assert.equal(brain.holdout, addedDay);
  assert.equal(brain.champions.mom, 'mom');
  assert.equal(brain.weights['mom-cheap-late'], 0.25);
  assert.ok(brain.decisions.some((d) => /Momentum, cheap-late pocket was added on 2026-12-04/.test(d)));
  // A later day is forward and does count.
  assert.equal(eligibleRows(pocket, [...rows, settled('mom-cheap-late', '2026-12-05', 1, 999)]).length, 1);
});

test('the Bots tab card uses the short practice pill', () => {
  const focus = focusDoc({ rows: [], memeRows: [], now });
  const row = focus.research.find((r) => r.id === 'mom-cheap-late');
  assert.equal(row.weight, 0);
  assert.equal(row.addedAt, MOM_CHEAP_ADDED_AT);
  assert.equal(botStatus({ id: 'mom-cheap-late', n: 3, small: true }, { focus }).label, 'Practice · new');
  assert.equal(botStatus({ id: 'mom-cheap-late', n: 60, small: false }, { focus }).label, 'Practice · 0/3 windows');
});
