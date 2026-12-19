// Paper learning loop. Variants below were written down before any journal
// settlement. A challenger may replace a champion only on a burned holdout.
// The v6 edge gate is not modified here. Size stays $2. Nothing here is real money.

import { kalshiTakerFee, coinFlipSide, feeEdgeClears } from './kalshi.js';
import { makerPick, quoteCrossed, settlePick } from './upgrades.js';
import { reviewRoles, shouldExit, settleExit } from './roles.js';
import { clusterBootstrap } from './eval.js';
import { graduates } from './strategies.js';
import { repairGate, REPAIR_MIN_N } from './repair.js';
import { isFocusBenched } from './focus-plan.js';
import { fairPick, fairPickV2, fairV2Prob, LATE_FAIR_ADDED_AT, FAIR_ADDED_AT, FAIR_MARGIN, FAIR_MIN_LEFT, FAIR_MAX_LEFT, FAIR_V2_ADDED_AT, FAIR_V2_MARGIN } from './fair.js';
import { pairsPick, PAIRS_ADDED_AT, PAIRS_MARGIN, PAIRS_MIN_LEFT, PAIRS_MAX_LEFT } from './pairs.js';
import { modelCalibration } from './calibration.js';
import { recentForm, decayLines, DECAY_RECENT_N } from './decay.js';

export const LEARN_SIZE = 2;
export const HOLD_MIN = 20;
export const BOT_DAY_LOSS = 6;
export const SNAPSHOT_ALLOC_CAP = 8;
export const SNAPSHOT_LINE_CAP = 16;
export const MISSING_RESULT_MS = 6 * 3600000;

// One cent per contract. This is the fee schedule's rounding unit, chosen before
// any trade from the fee-aware challengers. It is not a search over past results.
export const FEE_EDGE_MARGIN = 0.01;
// Days on or before this UTC date cannot promote or bench these challengers.
export const FEE_AWARE_ADDED_AT = '2026-11-20T23:20:00.000Z';
// scalp-95 was written down here before its out-of-sample replay was run.
// Parameters come from the focus plan (ask above 0.95, 5 to 10 minutes left).
// Rows on or before this UTC day are not a forward sample.
export const SCALP95_ADDED_AT = '2026-11-21T07:10:00.000Z';

// Cheap-late guard. Written down 2026-11-26 after data/lessons.json
// (generated 2026-11-26T00:03Z) showed in-sample after-fee losses for buys
// under 0.60 with 2 to 10 minutes left. Because the evidence is in-sample, no
// champion rule changes. Each guard is a $0 shadow copy of its parent that skips
// those entries. Only rows after this UTC day count (eligibleRows), so the days
// that produced the lesson cannot promote it. Weight stays 0 (pinZero).
export const GUARD_ADDED_AT = '2026-11-26T14:30:00.000Z';
export const GUARD_MAX_ASK = 0.60;
export const GUARD_MIN_LEFT = 120;
export const GUARD_MAX_LEFT = 600;

// True when the guard skips: ask under 0.60 and 2 to 10 minutes left.
export function cheapLateSkip(ask, secondsLeft) {
  const a = Number(ask);
  const s = Number(secondsLeft);
  if (ask == null || secondsLeft == null || !(a > 0) || !Number.isFinite(s)) return false;
  return a < GUARD_MAX_ASK && s >= GUARD_MIN_LEFT && s <= GUARD_MAX_LEFT;
}

// Momentum cheap-late pocket. Written down 2026-12-03 after data/lessons.json
// (generated 2026-12-03T09:00Z, training days only) showed Momentum vs target
// with an ask under 0.60 and 2 to 5 minutes left as the one family that made
// money in that pocket. In-sample evidence only, so pinZero holds a scored
// weight at 0 until graduates() clears. The starter weight still applies
// until it has 8 allocated rows, and a holdout win makes it the mom champion.
// Only rows after this UTC day count (eligibleRows). The holdout cannot judge
// it before then.
export const MOM_CHEAP_ADDED_AT = '2026-12-04T00:00:00.000Z';

export const VARIANTS = [
  { id: 'late', family: 'late', label: 'Late favorite', role: 'champion', minAsk: 0.85, minLeft: 180, maxLeft: 300 },
  { id: 'late-loose', family: 'late', label: 'Late favorite, looser ask', role: 'challenger', minAsk: 0.80, minLeft: 180, maxLeft: 300 },
  { id: 'late-tight', family: 'late', label: 'Late favorite, tighter ask', role: 'challenger', minAsk: 0.90, minLeft: 180, maxLeft: 360 },
  { id: 'late-early', family: 'late', label: 'Late favorite, earlier', role: 'challenger', minAsk: 0.85, minLeft: 300, maxLeft: 480 },
  // Retired 2026-11-23: the quote-mid proxy is never above the ask, so the fee filter can never pass.
  { id: 'late-fee', family: 'late', label: 'Late favorite, fee-aware', role: 'challenger', minAsk: 0.85, minLeft: 180, maxLeft: 300, feeAware: true, addedAt: FEE_AWARE_ADDED_AT, retired: true },
  { id: 'mom', family: 'mom', label: 'Momentum vs target', role: 'champion', kind: 'mom', minLeft: 120, maxLeft: 600, minMove: 0 },
  { id: 'mom-strict', family: 'mom', label: 'Momentum, 0.05% past the strike', role: 'challenger', kind: 'mom', minLeft: 120, maxLeft: 600, minMove: 0.0005 },
  { id: 'revert', family: 'revert', label: 'Mean revert', role: 'champion', kind: 'revert', minLeft: 360, maxLeft: 720, cheap: [0.15, 0.40], rich: [0.60, 0.85] },
  { id: 'revert-wide', family: 'revert', label: 'Mean revert, wider band', role: 'challenger', kind: 'revert', minLeft: 360, maxLeft: 720, cheap: [0.10, 0.45], rich: [0.55, 0.90] },
  { id: 'revert-no-longshot', family: 'revert', label: 'Mean revert, skip asks under 0.40', role: 'challenger', kind: 'revert', minLeft: 360, maxLeft: 720, cheap: [0.15, 0.50], rich: [0.50, 0.85], minBuy: 0.40 },
  { id: 'scalp', family: 'scalp', label: 'Intra-window scalp', role: 'champion', kind: 'scalp', minJump: 0.04, maxSpread: 0.03, minLeft: 120 },
  { id: 'scalp-tight', family: 'scalp', label: 'Scalp, larger jump', role: 'challenger', kind: 'scalp', minJump: 0.06, maxSpread: 0.02, minLeft: 120 },
  { id: 'scalp-tp', family: 'scalp', label: 'Scalp, 3c take-profit', role: 'challenger', kind: 'scalp', minJump: 0.04, maxSpread: 0.03, minLeft: 120, exit: 'tp' },
  { id: 'scalp-stop', family: 'scalp', label: 'Scalp, 4c stop', role: 'challenger', kind: 'scalp', minJump: 0.04, maxSpread: 0.03, minLeft: 120, exit: 'stop' },
  { id: 'scalp-time', family: 'scalp', label: 'Scalp, 2-minute time-stop', role: 'challenger', kind: 'scalp', minJump: 0.04, maxSpread: 0.03, minLeft: 120, exit: 'time' },
  { id: 'scalp-fee', family: 'scalp', label: 'Scalp, fee-aware', role: 'challenger', kind: 'scalp', minJump: 0.04, maxSpread: 0.03, minLeft: 120, feeAware: true, addedAt: FEE_AWARE_ADDED_AT, retired: true },
  { id: 'flip', family: 'flip', label: 'Coin-flip control', role: 'control', kind: 'flip', minLeft: 600, maxLeft: 840 },
  { id: 'rest-maker', family: 'maker', label: 'Resting maker', role: 'challenger', kind: 'maker', minLeft: 120, maxLeft: 600 },
  { id: 'mom-settle', family: 'mom', label: 'Momentum, 60-second average', role: 'challenger', kind: 'settle', minLeft: 120, maxLeft: 600 },
  // Scored weight stays 0 until graduates() clears on its own forward rows.
  // The starter weight (fewer than 8 allocated rows) is not pinned.
  { id: 'scalp-95', family: 'scalp95', label: 'Scalp, 95¢ pocket', role: 'challenger', kind: 'pocket', askAbove: 0.95, minLeft: 300, maxLeft: 600, pinZero: true, addedAt: SCALP95_ADDED_AT },
  { id: 'fair-spot', family: 'fair', label: 'Spot-implied fair value', role: 'challenger', kind: 'fair', minLeft: FAIR_MIN_LEFT, maxLeft: FAIR_MAX_LEFT, feeMargin: FAIR_MARGIN, pinZero: true, addedAt: FAIR_ADDED_AT },
  // Basis-corrected fair value, same venue on both sides. Rules are in engine/fair.js.
  { id: 'fair-spot-v2', family: 'fair', label: 'Spot fair value, same-venue anchor', role: 'challenger', kind: 'fair2', minLeft: FAIR_MIN_LEFT, maxLeft: FAIR_MAX_LEFT, feeMargin: FAIR_V2_MARGIN, pinZero: true, addedAt: FAIR_V2_ADDED_AT },
  // Late favorite checked against fair-spot-v2's model. Rules are in engine/fair.js.
  { id: 'late-fair', family: 'fair', label: 'Late favorite, spot-checked', role: 'challenger', kind: 'latefair', minAsk: 0.85, minLeft: 180, maxLeft: 300, feeMargin: FAIR_V2_MARGIN, pinZero: true, addedAt: LATE_FAIR_ADDED_AT },
  // Cheap-late guards: parent rules plus cheapLateSkip(). Shadow only, $2 size.
  { id: 'scalp-guard', family: 'scalp', label: 'Scalp, cheap-late guard', role: 'challenger', kind: 'scalp', minJump: 0.04, maxSpread: 0.03, minLeft: 120, guard: 'cheap-late', parent: 'scalp', pinZero: true, addedAt: GUARD_ADDED_AT },
  { id: 'fair-guard', family: 'fair', label: 'Spot fair value, cheap-late guard', role: 'challenger', kind: 'fair', minLeft: FAIR_MIN_LEFT, maxLeft: FAIR_MAX_LEFT, feeMargin: FAIR_MARGIN, guard: 'cheap-late', parent: 'fair-spot', pinZero: true, addedAt: GUARD_ADDED_AT },
  { id: 'maker-guard', family: 'maker', label: 'Resting maker, cheap-late guard', role: 'challenger', kind: 'maker', minLeft: 120, maxLeft: 600, guard: 'cheap-late', parent: 'rest-maker', pinZero: true, addedAt: GUARD_ADDED_AT },
  { id: 'pairs-lag', family: 'pairs', label: 'BTC/ETH/SOL quote lag', role: 'challenger', kind: 'pairs', minLeft: PAIRS_MIN_LEFT, maxLeft: PAIRS_MAX_LEFT, feeMargin: PAIRS_MARGIN, pinZero: true, addedAt: PAIRS_ADDED_AT },
  // Momentum rule, entered only when the bought side's ask is under 0.60 with 2 to 5 minutes left.
  { id: 'mom-cheap-late', family: 'mom', label: 'Momentum, cheap-late pocket', role: 'challenger', kind: 'mom', minLeft: 120, maxLeft: 300, minMove: 0, maxAsk: 0.60, pinZero: true, addedAt: MOM_CHEAP_ADDED_AT },
];

const FAMILY_LABEL = { late: 'Late favorite', mom: 'Momentum vs target', revert: 'Mean revert', scalp: 'Intra-window scalp', flip: 'Coin-flip control', maker: 'Resting maker' };

export function defaultBrain() {
  return {
    schema: 1,
    paper: true,
    note: 'Paper only. The newest finished UTC day is the holdout and is judged once. The edge gate is not changed here. A loss does not raise size.',
    champions: { late: 'late', mom: 'mom', revert: 'revert', scalp: 'scalp', flip: 'flip' },
    benched: [],
    shadow: [],
    shadowSince: {},
    experimentSince: null,
    judged: [],
    addedAt: Object.fromEntries(VARIANTS.filter((v) => v.addedAt).map((v) => [v.id, v.addedAt])),
    weights: Object.fromEntries(VARIANTS.map((v) => [v.id, v.role === 'challenger' ? 1 : 2])),
    decisions: [],
  };
}

export function dayKey(value) {
  const t = typeof value === 'number' ? value : Date.parse(value || '');
  if (!Number.isFinite(t)) return null;
  return new Date(t).toISOString().slice(0, 10);
}

function hash01(text) {
  let h = 2166136261;
  for (const ch of String(text)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return ((h >>> 0) % 10000) / 10000;
}

function stdev(values) {
  if (!values || values.length < 3) return null;
  const m = values.reduce((a, b) => a + b, 0) / values.length;
  const v = values.reduce((a, b) => a + (b - m) ** 2, 0) / (values.length - 1);
  return Math.sqrt(v);
}

// These two bots do not publish a win probability. The proxy is the quote mid of
// the side being bought: (yes bid + yes ask) / 2, or one minus that mid for NO.
// The 0.85 cut and the 4 cent jump are price rules, not probabilities. A missing
// bid, a bid outside (0, 1), or a bid above the ask is no estimate and no trade.
// This proxy was not fit to past win rates.
export function sideWinProb(market, side) {
  const yesBid = Number(market?.yesBid);
  const yesAsk = Number(market?.yesAsk);
  if (!(yesBid > 0 && yesBid < 1) || !(yesAsk > 0 && yesAsk < 1) || yesBid > yesAsk) return null;
  const yesMid = (yesBid + yesAsk) / 2;
  if (side === 'yes') return yesMid;
  if (side === 'no') {
    const p = 1 - yesMid;
    return p > 0 && p < 1 ? p : null;
  }
  return null;
}

function favorite(market, minAsk) {
  const yes = Number(market.yesAsk);
  const no = Number(market.noAsk);
  const yesOk = yes >= minAsk && yes < 1;
  const noOk = no >= minAsk && no < 1;
  if (yesOk && (!noOk || yes >= no)) return { side: 'yes', ask: yes };
  if (noOk) return { side: 'no', ask: no };
  return null;
}

// The late-favorite side, kept only when fair-spot-v2's probability for it clears
// the ask, the rounded taker fee and the 3¢ margin.
export function lateFairPick(market, spots, minAsk) {
  const fav = favorite(market, minAsk);
  if (!fav) return null;
  const model = fairV2Prob(market, spots);
  if (!model) return null;
  const pEst = fav.side === 'yes' ? model.fair : 1 - model.fair;
  const contracts = Math.floor(LEARN_SIZE / fav.ask);
  if (!(contracts >= 1) || !feeEdgeClears(pEst, fav.ask, contracts, FAIR_V2_MARGIN)) return null;
  return { ...fav, pEst, fair: model.fair, sigma: model.sigma, anchor: model.anchor };
}

export function signal(variant, market, now, ctx = {}) {
  if (variant.retired) return null;
  const left = (Date.parse(market.closeTime) - now) / 1000;
  if (!Number.isFinite(left) || left < variant.minLeft || left > variant.maxLeft) return null;
  const yes = Number(market.yesAsk);
  const no = Number(market.noAsk);
  const bid = Number(market.yesBid);
  let picked = null;
  if (!variant.kind) picked = favorite(market, variant.minAsk);
  else if (variant.kind === 'mom') {
    const base = { KXBTC15M: 'BTC', KXETH15M: 'ETH', KXSOL15M: 'SOL', KXXRP15M: 'XRP', KXDOGE15M: 'DOGE', KXBNB15M: 'BNB', KXHYPE15M: 'HYPE', KXZEC15M: 'ZEC', KXNEAR15M: 'NEAR' }[market.series];
    const px = ctx.spots?.[base]?.px;
    const strike = Number(market.floorStrike);
    if (!(px > 0) || !(strike > 0) || !(yes > 0 && yes < 1) || !(no > 0 && no < 1)) return null;
    const gap = Math.abs(px - strike) / strike;
    if (gap < variant.minMove) return null;
    if (px > strike) picked = { side: 'yes', ask: yes };
    else if (px < strike) picked = { side: 'no', ask: no };
    // maxAsk: only the pocket under this ask (mom-cheap-late). Unset for mom and mom-strict.
    if (picked && variant.maxAsk != null && !(picked.ask < variant.maxAsk)) return null;
  } else if (variant.kind === 'revert') {
    const [c0, c1] = variant.cheap;
    const [r0, r1] = variant.rich;
    if (yes > c0 && yes < c1 && yes > 0 && yes < 1) picked = { side: 'yes', ask: yes };
    else if (yes > r0 && yes < r1 && no > 0 && no < 1) picked = { side: 'no', ask: no };
  } else if (variant.kind === 'scalp') {
    const prev = ctx.prev?.yesAsk;
    const spread = Number.isFinite(yes) && Number.isFinite(bid) ? yes - bid : null;
    if (prev == null || !(yes - prev >= variant.minJump) || !(spread != null && spread <= variant.maxSpread && spread >= 0) || !(yes > 0 && yes < 1)) return null;
    picked = { side: 'yes', ask: yes };
  } else if (variant.kind === 'flip') {
    if (!(yes > 0 && yes < 1) || !(no > 0 && no < 1)) return null;
    const side = coinFlipSide(market.ticker + market.closeTime);
    picked = { side, ask: side === 'yes' ? yes : no };
  } else if (variant.kind === 'maker') {
    picked = makerPick(market);
  } else if (variant.kind === 'settle') {
    picked = settlePick(market, ctx.spots, left);
  } else if (variant.kind === 'pocket') {
    const yesOk = yes > variant.askAbove && yes < 1;
    const noOk = no > variant.askAbove && no < 1;
    if (yesOk && (!noOk || yes >= no)) picked = { side: 'yes', ask: yes };
    else if (noOk) picked = { side: 'no', ask: no };
  } else if (variant.kind === 'fair') {
    picked = fairPick(market, ctx.spots, left);
  } else if (variant.kind === 'fair2') {
    picked = fairPickV2(market, ctx.spots);
  } else if (variant.kind === 'pairs') {
    picked = pairsPick(market, ctx);
  } else if (variant.kind === 'latefair') {
    picked = lateFairPick(market, ctx.spots, variant.minAsk);
  }
  if (!picked || (variant.minBuy && picked.ask < variant.minBuy)) return null;
  if (variant.guard === 'cheap-late' && cheapLateSkip(picked.ask, left)) return null;
  if (variant.feeAware) {
    const contracts = Math.floor(LEARN_SIZE / picked.ask);
    const pEst = sideWinProb(market, picked.side);
    if (!feeEdgeClears(pEst, picked.ask, contracts, FEE_EDGE_MARGIN)) return null;
    picked = { ...picked, pEst };
  }
  const samples = [...(ctx.prev?.samples || []), yes].filter((n) => Number.isFinite(n));
  const spread = Number.isFinite(yes) && Number.isFinite(bid) && yes >= bid ? +(yes - bid).toFixed(4) : null;
  return {
    ...picked,
    features: {
      price: +picked.ask.toFixed(4),
      secondsLeft: Math.round(left),
      spread,
      momentum: ctx.prev && Number.isFinite(ctx.prev.yesAsk) && Number.isFinite(yes) ? +(yes - ctx.prev.yesAsk).toFixed(4) : null,
      volatility: stdev(samples.slice(-5)),
      strategy: variant.id,
      market: market.series || '',
      ...(Number.isFinite(picked.pEst) ? { pEst: picked.pEst } : {}),
    },
  };
}

// The market left the board and never came back with a yes/no result.
// pnl stays null so the row is not a win, a loss, or a fee that was not paid.
export function unresolvedRow(entry, now) {
  return {
    ...entry,
    result: 'missing',
    won: null,
    pnl: null,
    fees: entry.fee || entry.fees || 0,
    settledAt: new Date(now).toISOString(),
    window: dayKey(entry.closeTime) || dayKey(now),
    skipped: true,
    skipReason: 'result left the board',
    paper: true,
    open: false,
  };
}

function addedDay(variant) {
  return variant?.addedAt ? String(variant.addedAt).slice(0, 10) : null;
}

// Rows from the added UTC day, and every earlier day, are not a sample.
export function eligibleRows(variant, rows) {
  const mine = (rows || []).filter((row) => row.variant === variant.id);
  const day = addedDay(variant);
  if (!day) return mine;
  return mine.filter((row) => {
    const key = row.window || dayKey(row.closeTime);
    return key && key > day;
  });
}

// graduates() on a pinned bot's own forward rows after its added day. A backtest
// cannot clear this. Clearing it lifts the scored-weight pin. It is not the
// starter weight: fewer than 8 allocated rows stay at 0.25 either way.
export function pinCleared(variant, rows) {
  if (!variant?.pinZero) return true;
  return gateProgress(eligibleRows(variant, rows).filter((row) => Number.isFinite(row.pnl) && row.skipped !== true)).graduated;
}

function holdoutEligible(variant, holdout) {
  const day = addedDay(variant);
  if (!day || !holdout) return true;
  return holdout > day;
}

export function settleRow(entry, result, now) {
  const won = result === entry.side;
  const contracts = entry.contracts;
  const fee = entry.maker ? 0 : kalshiTakerFee(entry.ask, contracts);
  const pnl = (won ? contracts : 0) - contracts * entry.ask - fee;
  if (entry.sizeUsd !== LEARN_SIZE) throw new Error('paper size is fixed at $2');
  return {
    ...entry,
    result,
    won,
    pnl,
    fees: fee,
    settledAt: new Date(now).toISOString(),
    window: dayKey(entry.closeTime) || dayKey(now),
    paper: true,
  };
}

function openRow(variant, market, sig, now, allocated) {
  const contracts = Math.floor(LEARN_SIZE / sig.ask);
  if (contracts < 1) return null;
  return {
    id: `${variant.id}:${market.ticker}`,
    family: variant.family,
    variant: variant.id,
    role: variant.role,
    allocated,
    ticker: market.ticker,
    series: market.series || '',
    title: market.title || market.ticker,
    side: sig.side,
    ask: sig.ask,
    contracts,
    sizeUsd: LEARN_SIZE,
    fee: kalshiTakerFee(sig.ask, contracts),
    openedAt: new Date(now).toISOString(),
    closeTime: market.closeTime,
    exit: variant.exit || null,
    ...sig.features,
    paper: true,
  };
}

export function pickAllocated(variants, weights, seed) {
  const live = variants.filter((v) => (weights[v.id] ?? 1) > 0);
  if (!live.length) return null;
  const total = live.reduce((sum, v) => sum + (weights[v.id] ?? 1), 0);
  let cursor = hash01(seed) * total;
  for (const variant of live) {
    cursor -= weights[variant.id] ?? 1;
    if (cursor <= 0) return variant.id;
  }
  return live[live.length - 1].id;
}

export function stepJournal({ markets, open = [], quotes = {}, brain, existingIds = [], settledRows = [], spots = {}, now }) {
  const state = brain || defaultBrain();
  const known = new Set(existingIds);
  const settled = [];
  const still = [];
  const byTicker = new Map((markets || []).map((m) => [m.ticker, m]));
  for (const raw of open) {
    const entry = { ...raw };
    const market = byTicker.get(entry.ticker);
    const resolved = market && (market.result === 'yes' || market.result === 'no');
    if (entry.resting && !entry.filled) {
      const crossed = market && quoteCrossed(entry.limit ?? entry.ask, market);
      if (crossed) {
        const limit = entry.limit ?? entry.ask;
        const contracts = Math.floor(LEARN_SIZE / limit);
        if (contracts >= 1) {
          entry.filled = true;
          entry.resting = false;
          entry.maker = true;
          entry.fee = 0;
          entry.ask = limit;
          entry.contracts = contracts;
        }
      }
      if (entry.filled && resolved && !known.has(entry.id)) {
        settled.push(settleRow(entry, market.result, now));
        known.add(entry.id);
        continue;
      }
      if (resolved || (crossed && !(entry.filled))) continue;
      if (!resolved) still.push(entry);
      continue;
    }
    if (resolved) {
      if (!known.has(entry.id)) {
        settled.push(settleRow(entry, market.result, now));
        known.add(entry.id);
      }
      continue;
    }
    const close = Date.parse(entry.closeTime);
    if (Number.isFinite(close) && now - close > MISSING_RESULT_MS && !market) {
      if (!known.has(entry.id)) {
        settled.push(unresolvedRow(entry, now));
        known.add(entry.id);
      }
      continue;
    }
    still.push(entry);
  }
  for (let i = still.length - 1; i >= 0; i -= 1) {
    const entry = still[i];
    const market = byTicker.get(entry.ticker);
    if (!market || entry.skipped) continue;
    const hit = shouldExit(entry, market, now);
    if (!hit || known.has(entry.id)) continue;
    settled.push(settleExit(entry, hit.bid, hit.why, now));
    known.add(entry.id);
    still.splice(i, 1);
  }
  const history = [...(settledRows || []), ...settled];
  const risk = riskShadow(state, history, now);
  const demoted = rollingDemote(history, 40, state);
  const quiet = new Set([...(state.benched || []), ...risk.shadow, ...demoted.map((d) => d.id), ...controls()]);
  const weights = evidenceWeights(history, state, now, 40);
  for (const variant of VARIANTS) {
    if (variant.retired || isFocusBenched(variant.id) || pinHoldsScoredWeight(variant, history, state)) quiet.add(variant.id);
  }
  for (const id of quiet) weights[id] = 0;
  const nextQuotes = {};
  let allocLeft = SNAPSHOT_ALLOC_CAP;
  let lineLeft = SNAPSHOT_LINE_CAP;
  const ordered = [...(markets || [])].sort((a, b) => String(a.ticker).localeCompare(String(b.ticker)));
  for (const market of ordered) {
    const prev = quotes[market.ticker] || null;
    const yes = Number(market.yesAsk);
    if (Number.isFinite(yes)) {
      nextQuotes[market.ticker] = { yesAsk: yes, yesBid: Number(market.yesBid), samples: [...(prev?.samples || []), yes].slice(-5) };
    }
    if (market.result === 'yes' || market.result === 'no') continue;
    const firing = [];
    for (const variant of VARIANTS) {
      // Focus bench: no $2 lines. A focus-benched bot is quiet (weight 0) and
      // logs $0 shadow practice only, so its repair can be measured. Before,
      // it logged nothing, and the loss bench's repair check could never pass.
      const sig = signal(variant, market, now, { spots, prev, board: markets, quotes });
      if (sig) firing.push({ variant, sig });
    }
    const byFamily = new Map();
    for (const row of firing) {
      if (!byFamily.has(row.variant.family)) byFamily.set(row.variant.family, []);
      byFamily.get(row.variant.family).push(row);
    }
    for (const [family, rows] of byFamily) {
      const chosen = pickAllocated(rows.map((r) => r.variant), weights, `${market.ticker}:${market.closeTime}:${family}`);
      const orderedRows = [...rows].sort((a, b) => Number(b.variant.id === chosen) - Number(a.variant.id === chosen));
      for (const row of orderedRows) {
        const id = `${row.variant.id}:${market.ticker}`;
        if (known.has(id) || still.some((e) => e.id === id)) continue;
        const quietBot = quiet.has(row.variant.id) || row.variant.role === 'control';
        // Control and shadow logs do not spend the cap that gates allocated bets.
        if (!quietBot && lineLeft <= 0) continue;
        const chosenOne = !quietBot && chosen === row.variant.id;
        const fee = quietBot ? null : feeVeto(row.variant.id, row.sig, history);
        const capped = chosenOne && allocLeft <= 0;
        const decision = reviewRoles({
          variant: row.variant,
          market,
          sig: row.sig,
          quiet: quietBot || (!chosenOne && !fee),
          settledRows: history,
          room: !capped,
          feeVeto: fee,
        });
        if (!decision.take && !decision.skipped) continue;
        const opened = openRow(row.variant, market, row.sig, now, !!(decision.allocated && !capped && chosenOne));
        if (!opened) continue;
        opened.role = liveRole(row.variant, state, quietBot);
        if (isFocusBenched(row.variant.id)) opened.benchShadow = true;
        if (row.sig.maker) {
          opened.maker = true;
          opened.resting = true;
          opened.filled = false;
          opened.limit = row.sig.limit;
          opened.ask = row.sig.limit;
          opened.fee = 0;
        }
        opened.roles = decision.logs;
        opened.skipped = decision.skipped;
        opened.skipReason = decision.skipReason || null;
        if (opened.allocated) allocLeft -= 1;
        if (!quietBot) lineLeft -= 1;
        still.push(opened);
        known.add(id);
      }
    }
  }
  return {
    settled,
    open: still,
    quotes: nextQuotes,
    brain: {
      ...state,
      shadow: [...quiet].filter((id) => !controls().has(id)),
      shadowSince: { ...risk.shadowSince, ...Object.fromEntries(demoted.map((d) => [d.id, risk.shadowSince[d.id] || dayKey(now)])) },
      shadowReturned: risk.shadowReturned || {},
      weights,
      lessons: demoted.map((d) => `benched ${d.id}: ${usd(d.mean)}/trade over 30`),
    },
  };
}

function dayPnlOf(rows, variantId, day) {
  return (rows || []).filter((row) => row.allocated && row.variant === variantId && dayKey(row.settledAt || row.window) === day).reduce((sum, row) => sum + (row.pnl || 0), 0);
}

function liveRole(variant, state, quietBot) {
  if (variant.role === 'control') return 'control';
  if (quietBot) return 'shadow';
  // One champion per family. The holdout names it. The static role on the
  // variant that used to hold the seat is not a second champion.
  const named = state?.champions?.[variant.family];
  if (named) return named === variant.id ? 'champion' : (variant.role === 'champion' ? 'challenger' : variant.role);
  return variant.role;
}

// Settled $0 practice. Vetoed skips are not practice and do not move the repair bar.
export function shadowPractice(rows, variantId, start) {
  return (rows || []).filter((row) => {
    if (!row || row.variant !== variantId || row.allocated !== false || row.skipped === true || row.pnl == null) return false;
    if (start && !(String(row.openedAt || row.settledAt || '') > start)) return false;
    return true;
  });
}

export function repairPracticeGate(rows, variantId, since = null) {
  const gate = repairGate(shadowPractice(rows, variantId, since));
  return { ...gate, need: REPAIR_MIN_N };
}

export function practiceCleared(rows, variantId, start) {
  const last = shadowPractice(rows, variantId, start).slice(-30);
  if (last.length < 30) return false;
  return last.reduce((sum, row) => sum + row.pnl, 0) / last.length > 0;
}

// One honest line for the nightly decisions about bots resting in shadow.
// Says other bots keep $2 bets only when some non-shadow, non-control bot still has weight.
// The coin-flip control logs $0 lines, so it never counts as taking $2 bets.
export function benchReturnLine(back) {
  if (!back || !back.length) return null;
  const parts = back.map((b) => `${b.id} (${b.n} practice trades, mean ${usd(b.mean)} after fees)`);
  return `Back from the bench after passing shadow practice: ${parts.join(', ')}. Size stays $2 and the edge gate is unchanged.`;
}

export function shadowDecisionLine(shadow, weights) {
  const ids = [...new Set(shadow || [])];
  if (!ids.length) return null;
  const set = new Set(ids);
  const controls = new Set(VARIANTS.filter((v) => v.role === 'control').map((v) => v.id));
  const betting = Object.entries(weights || {}).filter(([id, w]) => !set.has(id) && !controls.has(id) && Number(w) > 0).map(([id]) => id);
  const who = ids.length === 1 ? `${ids[0]} is in shadow after its own paper loss.` : `${ids.length} bots are in shadow after their own paper losses: ${ids.join(', ')}.`;
  const rest = betting.length ? `Other bots keep the $2 bets (${betting.join(', ')}).` : 'No bot takes $2 bets until one passes repair.';
  return `${who} ${rest} They can come back on a later train day.`;
}

export function riskShadow(brain, rows, now) {
  const today = dayKey(now);
  const finished = [...new Set((rows || []).map((row) => dayKey(row.settledAt || row.window)).filter((day) => day && today && day < today))].sort();
  const lastDay = finished.length ? finished[finished.length - 1] : null;
  const since = { ...(brain?.shadowSince || {}) };
  const returned = { ...(brain?.shadowReturned || {}) };
  const shadow = new Set(brain?.shadow || []);
  for (const variant of VARIANTS) {
    if (variant.role === 'control') continue;
    const todayPnl = dayPnlOf(rows, variant.id, today);
    const priorPnl = lastDay ? dayPnlOf(rows, variant.id, lastDay) : 0;
    const priorStillOpen = priorPnl <= -BOT_DAY_LOSS && returned[variant.id] !== lastDay;
    const mark = todayPnl <= -BOT_DAY_LOSS ? today : lastDay;
    const start = since[variant.id] || mark;
    const alreadyCleared = priorStillOpen && !(todayPnl <= -BOT_DAY_LOSS) && practiceCleared(rows, variant.id, start);
    if (alreadyCleared) {
      shadow.delete(variant.id);
      delete since[variant.id];
      if (lastDay) returned[variant.id] = lastDay;
    } else if (todayPnl <= -BOT_DAY_LOSS || priorStillOpen) {
      shadow.add(variant.id);
      if (!since[variant.id]) since[variant.id] = mark;
    }
  }
  const benchedNow = new Set(brain?.benched || []);
  const benchBack = brain?.benchReturned || {};
  for (const id of [...shadow]) {
    const start = since[id];
    // A shadow id with no start date was written by the snapshot from another
    // rule (bench, focus). The bench has its own release. Focus and retired bots
    // are quieted again by their own rules on every snapshot.
    if (!start && benchedNow.has(id)) continue;
    const back = benchBack[id];
    // The return already spent the pre-return record. An id with no shadowSince,
    // or one dated on or before that day, was carried from the bench. Practice
    // from before the return cannot keep it here. A later day-loss sets
    // shadowSince to a day after the return, and that start still has to clear.
    if (back && !benchedNow.has(id) && (!start || String(start) <= String(back))) {
      shadow.delete(id);
      delete since[id];
      continue;
    }
    if (!practiceCleared(rows, id, start || null)) continue;
    shadow.delete(id);
    delete since[id];
    if (lastDay) returned[id] = lastDay;
  }
  return { shadow: [...shadow], shadowSince: since, shadowReturned: returned };
}

function controls() {
  return new Set(VARIANTS.filter((v) => v.role === 'control').map((v) => v.id));
}

// reviewBrain benches again only on windows after benchReturned[id]. The same
// cut applies to allocated evidence. Fewer than 8 such rows keeps the starter weight.
const STARTER_WEIGHT = 0.25;
const ALLOC_WEIGHT_MIN = 8;

function afterBenchReturn(row, back) {
  if (!back) return true;
  return String(row.window || dayKey(row.closeTime) || '') > back;
}

function allocatedAfterReturn(rows, id, back) {
  return (rows || []).filter((row) => row.allocated && row.variant === id && row.pnl != null && afterBenchReturn(row, back));
}

// pinZero holds the scored weight at 0 until graduates() clears. It does not
// erase the starter weight, and it does not apply to the holdout champion.
// That champion is scored by the same allocated-row rule as any other active bot.
// Benched, focus-benched, retired and loss-shadow bots are quiet on their own.
function pinHoldsScoredWeight(variant, rows, state) {
  if (!variant?.pinZero || pinCleared(variant, rows)) return false;
  if (state?.champions?.[variant.family] === variant.id) return false;
  const n = allocatedAfterReturn(rows, variant.id, state?.benchReturned?.[variant.id] || null).length;
  return n >= ALLOC_WEIGHT_MIN;
}

export function rollingDemote(rows, iters = 80, brain = null) {
  const returned = brain?.benchReturned || {};
  const by = new Map();
  for (const row of rows || []) {
    if (!row.allocated || row.pnl == null || !row.variant || controls().has(row.variant)) continue;
    // Same cut as evidenceWeights: a bench return spends the older allocated rows.
    if (!afterBenchReturn(row, returned[row.variant])) continue;
    if (!by.has(row.variant)) by.set(row.variant, []);
    by.get(row.variant).push(row);
  }
  const out = [];
  for (const [id, list] of by) {
    const last = list.slice(-30);
    if (last.length < 30) continue;
    const stats = windowStats(last, iters);
    if (stats.mean < 0 && stats.hi != null && stats.hi < 0) out.push({ id, mean: stats.mean, n: last.length });
  }
  return out;
}

export function feeVeto(variantId, sig, rows) {
  const shadows = (rows || []).filter((row) => row.variant === variantId && row.pnl != null && !row.allocated).slice(-30);
  if (shadows.length < 8 || !(sig?.ask > 0)) return null;
  const mean = shadows.reduce((sum, row) => sum + row.pnl, 0) / shadows.length;
  const contracts = Math.max(1, Math.floor(LEARN_SIZE / sig.ask));
  const fee = kalshiTakerFee(sig.ask, contracts);
  const half = Math.max(0, Number(sig.features?.spread) || 0) / 2 * contracts;
  if (mean > fee + half) return null;
  return `risk: shadow mean ${mean.toFixed(2)} does not clear fee ${fee.toFixed(2)} plus half-spread ${half.toFixed(2)}`;
}

export function evidenceWeights(rows, brain, now, iters = 40) {
  const weights = {};
  const today = dayKey(now);
  const returned = brain?.benchReturned || {};
  for (const variant of VARIANTS) {
    if (variant.role === 'control') { weights[variant.id] = 0; continue; }
    const back = returned[variant.id] || null;
    const mine = allocatedAfterReturn(rows, variant.id, back).slice(-30);
    let weight = STARTER_WEIGHT;
    if (mine.length >= ALLOC_WEIGHT_MIN) {
      const stats = windowStats(mine, iters);
      weight = stats.lo > 0 ? Math.min(1, stats.lo / 0.5) : 0;
    }
    const dayPnl = (rows || []).filter((row) => row.allocated && row.variant === variant.id && dayKey(row.settledAt || row.window) === today && afterBenchReturn(row, back)).reduce((sum, row) => sum + (row.pnl || 0), 0);
    const prev = brain?.weights?.[variant.id];
    if (dayPnl < 0 && prev != null) weight = Math.min(weight, prev);
    weights[variant.id] = weight;
  }
  return weights;
}

export function allocCurve(rows, today = new Date().toISOString().slice(0, 10)) {
  const settled = [...(rows || [])].filter((row) => row.allocated && row.pnl != null).sort((a, b) => String(a.settledAt || '').localeCompare(String(b.settledAt || '')));
  let net = 0;
  let fees = 0;
  let day = 0;
  const raw = [0];
  for (const row of settled) {
    net += row.pnl;
    fees += row.fees || row.fee || 0;
    if (String(row.settledAt || row.window || '').slice(0, 10) === today) day += row.pnl;
    raw.push(Math.round(net * 100) / 100);
  }
  const points = raw.length <= 80 ? raw : raw.filter((_, i) => i === raw.length - 1 || i % Math.ceil(raw.length / 80) === 0);
  return {
    today,
    n: settled.length,
    net: Math.round(net * 100) / 100,
    fees: Math.round(fees * 100) / 100,
    day: Math.round(day * 100) / 100,
    points,
  };
}

export function replayAllocated(rows) {
  const sorted = [...(rows || [])].filter((row) => row.pnl != null).sort((a, b) => String(a.openedAt || '').localeCompare(String(b.openedAt || '')));
  let before = 0;
  let after = 0;
  let nBefore = 0;
  let nAfter = 0;
  const kept = [];
  for (const row of sorted) {
    if (row.allocated) { before += row.pnl; nBefore += 1; }
    const quiet = new Set([...controls(), ...(riskShadow({ shadow: [], shadowSince: {} }, kept, Date.parse(row.openedAt) || 0).shadow), ...rollingDemote(kept, 20).map((d) => d.id)]);
    if (row.allocated && !quiet.has(row.variant)) { after += row.pnl; nAfter += 1; kept.push(row); }
  }
  return { before, after, nBefore, nAfter, inSample: true };
}

function windowStats(rows, iters = 300) {
  const list = (rows || []).filter((row) => row && Number.isFinite(row.pnl));
  if (!list.length) return { n: 0, mean: null, lo: null, hi: null, wins: 0 };
  const boot = clusterBootstrap(list.map((r) => ({ pnl: r.pnl, pool: r.series || r.ticker || '?' })), { iters, seed: 7, qLo: 0.05, qHi: 0.95 });
  return { n: list.length, mean: boot.mean, lo: boot.lo, hi: boot.hi, wins: list.filter((r) => r.won || r.pnl > 0).length };
}

export function sampleLabel(n, lo, hi) {
  if (n < 20) return 'noise';
  if (lo == null || hi == null || (lo <= 0 && hi >= 0)) return 'uncertain';
  if (n < 40) return 'thin';
  return 'clear';
}

export function splitWindows(rows, now) {
  const today = dayKey(now);
  const groups = new Map();
  for (const row of rows) {
    const key = row.window || dayKey(row.closeTime);
    if (!key || key >= today) continue;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  }
  const finished = [...groups.keys()].sort();
  const holdout = finished.length ? finished[finished.length - 1] : null;
  const trainKeys = finished.filter((key) => key !== holdout);
  return { holdout, trainKeys, groups };
}

// A benched bot comes back only after its settled $0 practice since the bench
// passes the repair gate (20+ rows, mean above zero after fees) and its last 30
// practice rows also average above zero. Train rows only: the holdout is not used.
// Skipped (vetoed) rows are not practice. Size, caps and the edge gate are unchanged.
export function benchRelease(benched, benchedSince, trainRows) {
  const out = [];
  for (const id of benched) {
    const variant = VARIANTS.find((v) => v.id === id);
    if (!variant || variant.role === 'control' || variant.retired) continue;
    const since = benchedSince?.[id] || null;
    const gate = repairGate(shadowPractice(trainRows, id, since));
    if (!gate.pass || !practiceCleared(trainRows, id, since)) continue;
    out.push({ id, n: gate.n, mean: gate.mean });
  }
  return out;
}

// Who is back tonight, including returns this review is about to record.
// The rolling bench reads this before weights are set, so a returned book is
// not left at weight 0 on rows the return already spent.
export function nextBenchReturned(brain, rows, now) {
  return benchReturnStep(brain, rows, now).benchReturned;
}

// Bots benched before benchedSince existed have no date, so their repair was
// judged on their whole history. Their real bench day was not recorded, so it
// is not guessed: the repair clock starts on the first review that sees them.
// Thresholds (20+ rows, mean above $0, last 30 above $0) are unchanged.
function benchReturnStep(brain, rows, now) {
  const { trainKeys, groups } = splitWindows(rows || [], now);
  const train = trainKeys.flatMap((key) => groups.get(key) || []);
  const benched = new Set((brain?.benched || []).filter((id) => VARIANTS.some((v) => v.id === id && v.role !== 'control')));
  const benchedSince = { ...(brain?.benchedSince || {}) };
  const benchReturned = { ...(brain?.benchReturned || {}) };
  for (const id of benched) if (!benchedSince[id]) benchedSince[id] = dayKey(now);
  const backFromBench = benchRelease(benched, benchedSince, train);
  const day = trainKeys.length ? trainKeys[trainKeys.length - 1] : dayKey(now);
  for (const back of backFromBench) {
    benched.delete(back.id);
    delete benchedSince[back.id];
    benchReturned[back.id] = day;
  }
  return { benched, benchedSince, benchReturned, backFromBench };
}

export function reviewBrain(brain, rows, now, opts = {}) {
  const base = { ...defaultBrain(), ...brain, champions: { ...defaultBrain().champions, ...(brain?.champions || {}) }, judged: [...(brain?.judged || [])] };
  const { holdout, trainKeys, groups } = splitWindows(rows, now);
  const train = trainKeys.flatMap((key) => groups.get(key) || []);
  const holdRows = holdout ? groups.get(holdout) || [] : [];
  const weights = {};
  const stepped = benchReturnStep(base, rows, now);
  const benched = stepped.benched;
  const benchedSince = stepped.benchedSince;
  const benchReturned = stepped.benchReturned;
  const backFromBench = stepped.backFromBench;
  const decisions = [];
  const clampedMean = {};
  for (const variant of VARIANTS) {
    if (variant.role === 'control') {
      weights[variant.id] = 1;
      continue;
    }
    const back = benchReturned[variant.id];
    // Pre-bench losses already cost this bot its bench. After it returns, only newer rows can bench it again.
    const mine = eligibleRows(variant, train).filter((row) => !back || String(row.window || dayKey(row.closeTime) || '') > back);
    const stats = windowStats(mine, opts.iters || 200);
    const losing = stats.n >= HOLD_MIN && !(stats.mean > 0) && !(stats.lo > 0);
    if (losing && !benched.has(variant.id)) benchedSince[variant.id] = dayKey(now);
    if (losing) benched.add(variant.id);
    const mean = stats.mean == null ? 0 : Math.max(-0.1, Math.min(0.1, stats.mean));
    clampedMean[variant.id] = mean;
    weights[variant.id] = variant.retired || benched.has(variant.id) || isFocusBenched(variant.id) || !pinCleared(variant, rows) ? 0 : Math.exp(mean / 0.02);
  }
  const champions = { ...base.champions };
  const already = !!(holdout && base.judged.includes(holdout));
  if (already) {
    decisions.push(`Holdout ${holdout} was already judged. It was not used to retune.`);
  } else {
    for (const family of Object.keys(FAMILY_LABEL)) {
      if (family === 'flip') continue;
      const champId = champions[family];
      if (!champId) {
        decisions.push(`${FAMILY_LABEL[family]} has no champion. A challenger stays at the starter weight until the holdout can compare it.`);
        continue;
      }
      const champHold = windowStats(holdRows.filter((r) => r.variant === champId), opts.iters || 200);
      let best = null;
      const blocked = [];
      for (const variant of VARIANTS.filter((v) => v.family === family && v.id !== champId && v.role !== 'control' && !v.retired)) {
        if (!holdoutEligible(variant, holdout)) {
          blocked.push(variant);
          continue;
        }
        const stats = windowStats(eligibleRows(variant, holdRows), opts.iters || 200);
        const beats = holdout && stats.n >= HOLD_MIN && champHold.n >= HOLD_MIN && stats.mean > champHold.mean && stats.mean > 0;
        if (beats && (!best || stats.mean > best.stats.mean)) best = { variant, stats };
      }
      for (const variant of blocked) {
        decisions.push(`${variant.label} was added on ${addedDay(variant)}. ${holdout} is not after that day, so it cannot promote this challenger.`);
      }
      if (best) {
        champions[family] = best.variant.id;
        decisions.push(`${best.variant.label} replaces ${champId} on the ${holdout} holdout. n ${best.stats.n}, mean ${usd(best.stats.mean)} after fees, against the champion's ${usd(champHold.mean)}.`);
      } else if (holdout) {
        decisions.push(`${FAMILY_LABEL[family]} keeps ${champId}. The ${holdout} holdout did not clear n ${HOLD_MIN} for both bots with a higher after-fee mean.`);
      } else {
        decisions.push(`${FAMILY_LABEL[family]} keeps ${champId}. No finished holdout day yet.`);
      }
    }
    if (holdout) base.judged.push(holdout);
  }
  // The promotion above is this review's champion. Feed it into the weights
  // that were scored before it was known. A pinned bot with no allocated
  // sample keeps the starter weight. The holdout champion is not pinned:
  // once it has 8 allocated rows it uses the same scored weight as any
  // other active bot. Benched, retired and focus-benched bots stay at 0.
  for (const variant of VARIANTS) {
    if (variant.role === 'control' || variant.retired || benched.has(variant.id) || isFocusBenched(variant.id)) continue;
    if (!variant.pinZero || pinCleared(variant, rows)) continue;
    const n = allocatedAfterReturn(rows, variant.id, benchReturned[variant.id]).length;
    const champ = champions[variant.family] === variant.id;
    if (n < ALLOC_WEIGHT_MIN) weights[variant.id] = STARTER_WEIGHT;
    else if (champ) weights[variant.id] = Math.exp((clampedMean[variant.id] ?? 0) / 0.02);
  }
  return {
    ...base,
    paper: true,
    champions,
    benched: [...benched],
    benchedSince,
    benchReturned,
    backFromBench,
    judged: base.judged,
    weights,
    holdout,
    addedAt: {
      ...(base.addedAt || {}),
      ...Object.fromEntries(VARIANTS.filter((v) => v.addedAt).map((v) => [v.id, v.addedAt])),
    },
    decisions,
    reviewedAt: new Date(now).toISOString(),
  };
}

export function gateProgress(rows, iters = 200) {
  const groups = new Map();
  for (const row of rows) {
    const key = row.window || dayKey(row.closeTime);
    if (!key) continue;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  }
  const windows = [...groups.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([key, list]) => {
    const stats = windowStats(list, iters);
    return { key, seen: false, ...stats };
  });
  return { windows, graduated: graduates(windows) };
}

function usd(x) {
  if (x == null || !Number.isFinite(x)) return '—';
  const sign = x > 0 ? '+' : x < 0 ? '−' : '';
  return `${sign}$${Math.abs(x).toFixed(2)}`;
}

function priceWords(price) {
  if (price >= 0.95) return 'the ask is above 0.95';
  if (price >= 0.85) return 'the ask is from 0.85 to 0.95';
  if (price >= 0.6) return 'the ask is from 0.60 to 0.85';
  return 'the ask is below 0.60';
}

function timeWords(seconds) {
  if (seconds < 120) return 'under 2 minutes are left';
  if (seconds <= 300) return '2 to 5 minutes are left';
  if (seconds <= 600) return '5 to 10 minutes are left';
  return 'more than 10 minutes are left';
}

export function featureLessons(rows) {
  const groups = new Map();
  for (const row of rows) {
    if (row.pnl == null || row.price == null || row.secondsLeft == null) continue;
    const key = `${row.family}|${priceWords(row.price)}|${timeWords(row.secondsLeft)}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  }
  const lessons = [];
  for (const [key, list] of groups) {
    if (list.length < 8) continue;
    const [family, price, time] = key.split('|');
    const stats = windowStats(list, 120);
    if (!(stats.mean > 0) && !(stats.mean < 0)) continue;
    const verb = stats.mean < 0 ? 'loses' : 'makes money';
    const label = sampleLabel(stats.n, stats.lo, stats.hi);
    const wr = stats.n ? Math.round((100 * stats.wins) / stats.n) : 0;
    lessons.push({
      family,
      n: stats.n,
      mean: stats.mean,
      lo: stats.lo,
      hi: stats.hi,
      winRate: wr / 100,
      sample: label,
      text: `${FAMILY_LABEL[family] || family} ${verb} when ${price} and ${time}. n ${stats.n}, win rate ${wr}%, mean ${usd(stats.mean)} after fees, 90% interval ${usd(stats.lo)} to ${usd(stats.hi)}. Sample: ${label}. This describes paper trades. It does not change the rule.`,
    });
  }
  return lessons.sort((a, b) => a.mean - b.mean);
}

export function frozenLessons(prior) {
  return (prior?.rules || []).map((rule) => ({
    source: prior.id || 'frozen-study',
    text: `${rule.label} on the frozen study: n ${rule.n ?? 0}, mean ${usd(rule.mean)} after costs, 90% low ${usd(rule.lo)}. ${rule.graduated ? 'It cleared the gate.' : 'Not ready for real money.'}${rule.note ? ' ' + rule.note : ''}`,
  }));
}

// Repair numbers on a bot card use the same rule as benchRelease(): $0 practice
// since the bench date, train days only (not today, not the holdout). Display only.
export function botCards(rows, brain, now = Date.now()) {
  const state = brain || defaultBrain();
  const benched = new Set(state.benched || []);
  const { trainKeys, groups } = splitWindows(rows || [], now);
  const train = trainKeys.flatMap((key) => groups.get(key) || []);
  return VARIANTS.map((variant) => {
    const mine = rows.filter((r) => r.variant === variant.id && r.pnl != null);
    const stats = windowStats(mine, 80);
    const gate = gateProgress(mine, 80);
    const usable = gate.windows.filter((w) => w.n >= 20).length;
    const shadow = (state.shadow || []).includes(variant.id) || benched.has(variant.id);
    const since = state.benchedSince?.[variant.id] || state.shadowSince?.[variant.id] || null;
    const repair = shadow ? repairPracticeGate(train, variant.id, since) : null;
    return {
      id: variant.id,
      family: variant.family,
      label: variant.label,
      role: liveRole(variant, state, shadow),
      n: mine.length,
      wins: stats.wins,
      mean: stats.mean,
      lo: stats.lo,
      hi: stats.hi,
      sample: sampleLabel(mine.length, stats.lo, stats.hi),
      benched: benched.has(variant.id),
      shadow,
      status: shadow ? 'benched-shadow' : 'active',
      weight: shadow ? 0 : (state.weights?.[variant.id] ?? 1),
      level: 1 + Math.floor(mine.length / 10),
      gateWindows: usable,
      graduated: gate.graduated,
      repairN: repair ? repair.n : 0,
      repairNeed: repair ? repair.need : 0,
      repairMean: repair ? repair.mean : null,
      repairPass: repair ? repair.pass : false,
      repairSince: repair ? since : null,
      repairReady: repair ? repair.pass && practiceCleared(train, variant.id, since) : false,
    };
  });
}

// The closing lines are built from the journal, the feature buckets and the
// brain. Nothing here is a fixed sentence about one past day.
export function lessonBody(text) {
  return String(text || '').replace(/\s*This describes paper trades\. It does not change the rule\.\s*$/, '');
}

export function journalSummary(rows, brain = null, lessons = null) {
  rows = (rows || []).filter((row) => row && Number.isFinite(row.pnl));
  const stats = windowStats(rows, 160);
  const net = rows.reduce((sum, row) => sum + (row.pnl || 0), 0);
  const alloc = rows.filter((row) => row.allocated);
  const allocNet = alloc.reduce((sum, row) => sum + (row.pnl || 0), 0);
  const allocStats = windowStats(alloc, 160);
  const lines = [];
  if (!rows.length) return ['No settled journal trades yet.'];
  lines.push(`All settled lines: n ${stats.n}, win rate ${Math.round((100 * stats.wins) / stats.n)}%, net ${usd(net)} after fees, mean ${usd(stats.mean)}, 90% interval ${usd(stats.lo)} to ${usd(stats.hi)}.`);
  lines.push(`Allocated $2 picks: n ${alloc.length}, net ${usd(allocNet)}, mean ${usd(allocStats.mean)}, 90% interval ${usd(allocStats.lo)} to ${usd(allocStats.hi)}. ${sampleLabel(alloc.length, allocStats.lo, allocStats.hi)}. Shadows are logged and are not a second bet.`);
  for (const family of ['revert', 'late', 'mom', 'scalp', 'flip', 'maker']) {
    const mine = rows.filter((row) => row.family === family);
    const s = windowStats(mine, 120);
    if (!s.n) continue;
    lines.push(`${FAMILY_LABEL[family]}: n ${s.n}, win rate ${Math.round((100 * s.wins) / s.n)}%, mean ${usd(s.mean)}, 90% interval ${usd(s.lo)} to ${usd(s.hi)}. ${sampleLabel(s.n, s.lo, s.hi)}.`);
  }
  const buckets = Array.isArray(lessons) ? lessons : featureLessons(rows);
  const worst = buckets.filter((l) => l.mean < 0 && l.sample === 'clear').sort((a, b) => a.mean - b.mean)[0];
  const best = buckets.filter((l) => l.mean > 0 && (l.sample === 'clear' || l.sample === 'thin')).sort((a, b) => b.mean - a.mean)[0];
  const mom = windowStats(rows.filter((row) => row.family === 'mom'), 120);
  let momWords = '';
  if (mom.n) momWords = mom.lo > 0 ? 'Momentum’s 90% interval is above zero.' : mom.mean > 0 ? 'Momentum’s point estimate is positive, and its 90% interval still includes zero, so that gain is not clear.' : 'Momentum’s point estimate is not above zero.';
  const parts = [];
  parts.push(worst ? `Clearest loss: ${lessonBody(worst.text)}` : 'No feature bucket shows a clear after-fee loss.');
  parts.push(best ? `Best bucket: ${lessonBody(best.text)}` : 'No feature bucket shows a clear after-fee gain yet.');
  if (momWords) parts.push(momWords);
  parts.push('Buckets under 20 trades are noise.');
  lines.push(parts.join(' '));
  const state = brain || null;
  const judged = Array.isArray(state?.judged) ? state.judged : [];
  const shadowSet = new Set([...(state?.shadow || []), ...(state?.benched || [])]);
  // The coin-flip control logs $0 lines. A focus-benched book opens no $2 line.
  // Neither counts as taking $2 bets, even when a weight was left above zero.
  const active = VARIANTS.filter((v) => v.role !== 'control' && !isFocusBenched(v.id) && !shadowSet.has(v.id) && (state?.weights?.[v.id] ?? 1) > 0);
  const champs = Object.entries(state?.champions || {}).map(([family, id]) => `${FAMILY_LABEL[family] || family} ${id}`);
  const holdoutWords = judged.length
    ? `${judged.length} finished UTC ${judged.length === 1 ? 'day has' : 'days have'} been judged as holdouts, latest ${state.holdout || judged[judged.length - 1]}.`
    : 'No finished UTC day has been judged as a holdout yet.';
  const champWords = champs.length ? ` Champions: ${champs.join(', ')}.` : '';
  const allocWords = state ? ` Bots taking $2 allocated paper bets now: ${active.length} of ${VARIANTS.length}; the rest log $0 shadows.` : '';
  lines.push(`${holdoutWords}${champWords}${allocWords} The edge gate was not touched. Live execution stays off.`);
  return lines;
}

export function filterLessons(rows) {
  const skipped = (rows || []).filter((row) => row.skipped && row.pnl != null);
  if (skipped.length < 8) return [];
  const stats = windowStats(skipped, 80);
  const net = skipped.reduce((sum, row) => sum + row.pnl, 0);
  const label = sampleLabel(stats.n, stats.lo, stats.hi);
  return [{
    n: skipped.length,
    mean: stats.mean,
    saved: net < 0,
    text: `Skipped signals: n ${skipped.length}, mean ${usd(stats.mean)} after fees, 90% interval ${usd(stats.lo)} to ${usd(stats.hi)}. Taking them would have ${net < 0 ? 'lost' : 'made'} $${Math.abs(net).toFixed(2)}, so the filters ${net < 0 ? 'saved' : 'cost'} that amount. Sample: ${label}.`,
  }];
}

// decay: optional recentForm() list. Flagged lines lead the lessons text.
export function morningReport(rows, brain, summary, now, decay = null) {
  const day = [...new Set((rows || []).map((row) => row.window).filter(Boolean))].sort().pop() || dayKey(now);
  const dayRows = (rows || []).filter((row) => row.window === day && row.pnl != null);
  const net = dayRows.reduce((sum, row) => sum + row.pnl, 0);
  const by = new Map();
  for (const row of dayRows) {
    const cur = by.get(row.variant) || { n: 0, pnl: 0 };
    cur.n += 1;
    cur.pnl += row.pnl;
    by.set(row.variant, cur);
  }
  const ranked = [...by.entries()].map(([id, v]) => ({ id, ...v, mean: v.n ? v.pnl / v.n : 0 })).sort((a, b) => b.mean - a.mean);
  return {
    paper: true,
    day,
    generatedAt: new Date(now).toISOString(),
    trades: dayRows.length,
    net,
    best: ranked[0] || null,
    worst: ranked.length ? ranked[ranked.length - 1] : null,
    lessons: [...decayLines(decay, { flaggedOnly: true }), ...(summary || []).slice(0, 3)],
    recentForm: decayLines(decay, { flaggedOnly: true }),
    changed: (brain?.decisions || []).slice(0, 6),
    shadow: brain?.shadow || [],
    modelVsMarket: modelCalibration(rows, variantAddedAt()).map((row) => row.text),
  };
}

// Each registered bot's addedAt. Model-vs-market rows before it are not counted.
export function variantAddedAt() {
  return Object.fromEntries(VARIANTS.filter((v) => v.addedAt).map((v) => [v.id, v.addedAt]));
}

function plainMean(list) {
  return list.length ? list.reduce((sum, row) => sum + row.pnl, 0) / list.length : null;
}

// Guard vs parent, after fees, forward rows only: both sides count settled,
// non-skipped rows after GUARD_ADDED_AT's UTC day. Diagnostic only. Promotion
// still goes through reviewBrain's holdout rule; nothing here moves a weight.
export function guardReport(rows, need = HOLD_MIN) {
  const done = (list) => list.filter((row) => Number.isFinite(row.pnl) && row.skipped !== true);
  const pairs = VARIANTS.filter((v) => v.guard === 'cheap-late' && !v.retired).map((variant) => {
    const mine = done(eligibleRows(variant, rows));
    const parent = done(eligibleRows({ id: variant.parent, addedAt: variant.addedAt }, rows));
    const row = {
      id: variant.id,
      label: variant.label,
      parent: variant.parent,
      parentBenched: isFocusBenched(variant.parent),
      n: mine.length,
      mean: plainMean(mine),
      parentN: parent.length,
      parentMean: plainMean(parent),
    };
    row.text = `${variant.id} vs ${variant.parent}, forward only: guard n ${row.n}, mean ${usd(row.mean)} after fees; parent n ${row.parentN}, mean ${usd(row.parentMean)}${row.parentBenched ? ' (parent benched, no new lines)' : ''}. Promotion only through the holdout rule.`;
    return row;
  });
  return {
    paper: true,
    experimentSince: GUARD_ADDED_AT,
    need,
    rule: { maxAsk: GUARD_MAX_ASK, minLeft: GUARD_MIN_LEFT, maxLeft: GUARD_MAX_LEFT },
    pairs,
  };
}

// memeRows is optional; it only feeds the recent-form (edge decay) list.
export function lessonsDocument(rows, prior, brain, now, memeRows = []) {
  const lessons = featureLessons(rows);
  const filters = filterLessons(rows);
  const frozen = frozenLessons(prior);
  const bots = botCards(rows, brain, now);
  return {
    generatedAt: new Date(now).toISOString(),
    paper: true,
    note: 'Paper only, after fees. Lessons do not move the edge gate, raise size, or turn on live execution.',
    summary: journalSummary(rows, brain, lessons),
    lessons,
    filters,
    frozen,
    bots,
    calibration: modelCalibration(rows, variantAddedAt()),
    decay: recentForm({ kalshiRows: rows, memeRows }),
    guard: guardReport(rows),
    decisions: brain?.decisions || [],
    holdout: brain?.holdout || null,
    experimentSince: brain?.experimentSince || null,
  };
}

export function lessonsMarkdown(doc) {
  const lines = ['# Paper lessons', '', doc.note, ''];
  lines.push('## Plain English', '');
  for (const line of doc.summary || []) lines.push(line, '');
  lines.push('## Filters', '');
  if (!(doc.filters || []).length) lines.push('No skipped-signal bucket has 8 settled counterfactuals yet.', '');
  for (const lesson of doc.filters || []) lines.push(`- ${lesson.text}`, '');
  lines.push('## This week from the journal', '');
  if (!doc.lessons.length) lines.push('No feature bucket has 8 settled paper trades yet. Nothing was retuned.', '');
  for (const lesson of doc.lessons) lines.push(`- ${lesson.text}`, '');
  lines.push('## Model vs market', '');
  if (!(doc.calibration || []).length) lines.push('No model-priced bot has a settled paper line since it was added.', '');
  for (const row of doc.calibration || []) lines.push(`- ${row.text}`, '');
  lines.push('## Recent form', '');
  lines.push(`Each bot's last ${DECAY_RECENT_N} settled paper trades after fees, next to the trades before them. Diagnostic only: nothing here moves a weight, a bench or a gate.`, '');
  const flagged = (doc.decay || []).filter((row) => row.flag);
  if (!(doc.decay || []).length) lines.push('No settled paper trades yet.', '');
  else if (!flagged.length) lines.push(`No bot's last ${DECAY_RECENT_N} trades flipped sign against the trades before them.`, '');
  for (const row of flagged) lines.push(`- ${row.text}`, '');
  if (doc.guard) {
    lines.push('## Cheap-late guard', '');
    lines.push(`Shadow challengers that skip asks under ${doc.guard.rule.maxAsk.toFixed(2)} with ${doc.guard.rule.minLeft / 60} to ${doc.guard.rule.maxLeft / 60} minutes left. Rows count after ${String(doc.guard.experimentSince).slice(0, 10)} only.`, '');
    for (const row of doc.guard.pairs || []) lines.push(`- ${row.text}`, '');
  }
  lines.push('## Frozen studies', '');
  for (const lesson of doc.frozen) lines.push(`- ${lesson.text}`, '');
  lines.push('## Champion check', '');
  for (const line of doc.decisions) lines.push(`- ${line}`, '');
  lines.push('Live execution stays off.');
  return lines.join('\n');
}
