import test from 'node:test';
import assert from 'node:assert/strict';
import { stepJournal, defaultBrain, reviewBrain, evidenceWeights, pinCleared, botCards, VARIANTS } from '../engine/learn.js';

const now = Date.parse('2026-12-17T14:20:00Z');
const pocket = VARIANTS.find((v) => v.id === 'mom-cheap-late');

function brainWith(over = {}) {
  const base = defaultBrain();
  return { ...base, ...over, champions: { ...base.champions, ...(over.champions || {}) } };
}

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

function shadowRows(variant, window, pnl, n) {
  return Array.from({ length: n }, (_, i) => ({
    variant,
    family: 'mom',
    allocated: false,
    pnl,
    window,
    closeTime: window + 'T12:00:00Z',
    settledAt: window + 'T18:00:00Z',
    openedAt: window + 'T11:00:00Z',
    series: `S${i % 5}`,
    ticker: variant + window + i,
    sizeUsd: 2,
  }));
}

const momMarket = (ticker = 'KXBTC15M-C') => ({
  ticker,
  series: 'KXBTC15M',
  title: 'BTC',
  floorStrike: 100000,
  yesAsk: 0.55,
  yesBid: 0.54,
  noAsk: 0.46,
  noBid: 0.45,
  closeTime: new Date(now + 200 * 1000).toISOString(),
  result: '',
});

test('a never-allocated active bot keeps the starter weight, including the holdout champion', () => {
  const rows = [
    ...shadowRows('mom-cheap-late', '2026-12-10', 0.3, 40),
    ...shadowRows('late-fair', '2026-12-10', 0.12, 30),
    ...allocated('mom', '2026-12-16', -0.4, 8, 'mom'),
    ...allocated('mom-strict', '2026-12-16', -0.4, 8, 'strict'),
    ...allocated('mom-settle', '2026-12-16', -0.4, 8, 'settle'),
  ];
  assert.equal(pinCleared(pocket, rows), false);
  const brain = brainWith({
    champions: { mom: 'mom-cheap-late' },
    benched: [],
    shadow: [],
    weights: { mom: 4.45, 'mom-strict': 11.1, 'mom-cheap-late': 0, 'late-fair': 0 },
  });
  const weights = evidenceWeights(rows, brain, now, 40);
  assert.equal(weights['mom-cheap-late'], 0.25);
  assert.equal(weights['late-fair'], 0.25);
  assert.equal(weights.mom, 0);
  assert.equal(weights['mom-strict'], 0);
  assert.equal(weights.flip, 0);
  const next = stepJournal({
    markets: [momMarket()],
    open: [],
    quotes: {},
    brain,
    existingIds: [],
    settledRows: rows,
    spots: { BTC: { px: 100050 } },
    now,
  });
  assert.equal(next.brain.weights['mom-cheap-late'], 0.25);
  assert.equal(next.brain.weights['late-fair'], 0.25);
  assert.equal(next.brain.shadow.includes('mom-cheap-late'), false);
  assert.equal(next.brain.shadow.includes('late-fair'), false);
  const taken = next.open.find((row) => row.variant === 'mom-cheap-late' && row.ticker === 'KXBTC15M-C');
  assert.ok(taken);
  assert.equal(taken.allocated, true);
  assert.equal(taken.sizeUsd, 2);
  assert.equal(taken.role, 'champion');
  const momLine = next.open.find((row) => row.variant === 'mom');
  assert.ok(momLine);
  assert.equal(momLine.allocated, false);
  assert.equal(momLine.role, 'challenger');
  assert.equal(momLine.sizeUsd, 2);
});

test('the same review that names the holdout champion gives it the starter weight', () => {
  const hold = '2026-12-16';
  const rows = [
    ...shadowRows('mom', hold, -0.2, 25),
    ...shadowRows('mom-cheap-late', hold, 0.3, 25),
  ];
  const brain = reviewBrain(defaultBrain(), rows, now, { iters: 40 });
  assert.equal(brain.champions.mom, 'mom-cheap-late');
  assert.equal(brain.weights['mom-cheap-late'], 0.25);
  assert.equal(pinCleared(pocket, rows), false);
  assert.equal(brain.weights.mom > 0, true);
  const cards = botCards(rows, { ...brain, shadow: [], benched: brain.benched }, now);
  const momCards = cards.filter((bot) => bot.family === 'mom' && bot.role === 'champion');
  assert.deepEqual(momCards.map((bot) => bot.id), ['mom-cheap-late']);
  assert.equal(cards.find((bot) => bot.id === 'mom').role, 'challenger');
});

test('eight allocated wins do not lift a pinned challenger, and they do score the champion', () => {
  const wins = (id) => allocated(id, '2026-12-06', 0.4, 8, id);
  const challenger = evidenceWeights(wins('late-fair'), defaultBrain(), now, 40);
  assert.ok(challenger['late-fair'] > 0);
  const pinned = stepJournal({
    markets: [], open: [], quotes: {}, brain: defaultBrain(), existingIds: [], settledRows: wins('late-fair'), now,
  });
  assert.equal(pinned.brain.weights['late-fair'], 0);
  assert.equal(pinCleared(VARIANTS.find((v) => v.id === 'late-fair'), wins('late-fair')), false);
  const champRows = [
    ...wins('mom-cheap-late'),
    { variant: 'mom', allocated: false, pnl: 0, window: '2026-12-07', closeTime: '2026-12-07T12:00:00Z', series: 'KXBTC15M', ticker: 'hold' },
  ];
  const reviewed = reviewBrain(brainWith({ champions: { mom: 'mom-cheap-late' } }), champRows, Date.parse('2026-12-08T12:00:00Z'), { iters: 40 });
  assert.equal(reviewed.champions.mom, 'mom-cheap-late');
  assert.equal(pinCleared(pocket, champRows), false);
  assert.ok(Math.abs(reviewed.weights['mom-cheap-late'] - Math.exp(0.1 / 0.02)) < 1e-9);
  const allocatedChamp = stepJournal({
    markets: [], open: [], quotes: {}, brain: reviewed, existingIds: [], settledRows: champRows, now: Date.parse('2026-12-08T12:00:00Z'),
  });
  assert.ok(allocatedChamp.brain.weights['mom-cheap-late'] > 0);
  assert.equal(allocatedChamp.brain.weights['mom-cheap-late'] <= 1, true);
});

test('a benched bot, a focus-benched bot, and a day-loss shadow stay at weight 0', () => {
  const rows = allocated('mom-cheap-late', '2026-12-10', 0.4, 4, 'old');
  const benched = stepJournal({
    markets: [momMarket('KXBTC15M-B')],
    open: [],
    quotes: {},
    brain: brainWith({ champions: { mom: 'mom-cheap-late' }, benched: ['mom-cheap-late'], shadow: [] }),
    existingIds: [],
    settledRows: [],
    spots: { BTC: { px: 100050 } },
    now,
  });
  assert.equal(benched.brain.weights['mom-cheap-late'], 0);
  assert.equal(benched.open.find((row) => row.variant === 'mom-cheap-late').allocated, false);
  const loss = [{
    variant: 'late-fair', allocated: true, pnl: -6, sizeUsd: 2,
    window: '2026-12-16', settledAt: '2026-12-16T22:00:00Z', openedAt: '2026-12-16T21:00:00Z', series: 'KXBTC15M',
  }];
  const shadowed = evidenceWeights(loss, defaultBrain(), now, 20);
  assert.equal(shadowed['late-fair'], 0.25);
  const quiet = stepJournal({
    markets: [], open: [], quotes: {}, brain: defaultBrain(), existingIds: [], settledRows: loss, now,
  });
  assert.equal(quiet.brain.weights['late-fair'], 0);
  assert.equal(quiet.brain.shadow.includes('late-fair'), true);
  const focus = stepJournal({
    markets: [], open: [], quotes: {}, brain: defaultBrain(), existingIds: [], settledRows: [], now,
  });
  assert.equal(focus.brain.weights['late-tight'], 0);
  assert.equal(focus.brain.weights.flip, 0);
  assert.equal(rows.length, 4);
});
