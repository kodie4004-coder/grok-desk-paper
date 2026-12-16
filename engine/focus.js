// Focus board data. Paper only. Node-side (journal step and backtest runner).
// It reads the journal and writes numbers; it never changes a weight, the edge
// gate, graduates(), the $2 size or live_execution.

import { VARIANTS, eligibleRows, gateProgress, dayKey } from './learn.js';
import { summarize } from './backtest.js';
import { isQuoteError } from './quote-guard.js';
import { NEAR_WINNERS, FOCUS_BENCHED, FOCUS_BENCHED_IDS, BENCH_RULE, meetsBench, FOCUS_REGISTERED_AT, RESEARCH_REGISTERED_AT, RESEARCH_SHADOWS, rollBench, rollingBench, setRollingBench } from './focus-plan.js';

const settled = (rows) => (rows || []).filter((row) => row && Number.isFinite(row.pnl) && row.skipped !== true && !isQuoteError(row));
const memeCluster = (row) => row.ca || row.symbol || '?';

// Applies the bench rule to every book with forward rows. Controls are listed but
// never benched.
export function benchScan(rows, memeRows = []) {
  const out = [];
  const kalshi = new Map();
  for (const row of settled(rows)) {
    if (!kalshi.has(row.variant)) kalshi.set(row.variant, []);
    kalshi.get(row.variant).push(row);
  }
  for (const [id, list] of kalshi) {
    const variant = VARIANTS.find((v) => v.id === id);
    const stats = summarize(list);
    const control = variant?.role === 'control';
    out.push({ id, book: 'kalshi', label: variant?.label || id, control, n: stats.n, mean: stats.mean, lo: stats.lo, hi: stats.hi, meets: !control && meetsBench(stats) });
  }
  const meme = new Map();
  for (const row of settled(memeRows)) {
    if (!meme.has(row.variant)) meme.set(row.variant, []);
    meme.get(row.variant).push(row);
  }
  for (const [id, list] of meme) {
    const stats = summarize(list, { cluster: memeCluster });
    out.push({ id, book: 'meme', label: id, control: false, n: stats.n, mean: stats.mean, lo: stats.lo, hi: stats.hi, meets: meetsBench(stats) });
  }
  return out.sort((a, b) => (a.mean ?? 0) - (b.mean ?? 0));
}

const MEME_LABELS = { 'early-entry': 'Early entry', 'meme-safety': 'Meme safety sleeve', 'early-track': 'Early track', 'lonely-entry': 'Lonely entry', 'trend-rotate': 'Hourly trending leader' };
const earlyBook = (id) => id === 'early-entry' || id === 'early-track' || String(id).startsWith('early-exit');
const controlIds = () => new Set(VARIANTS.filter((v) => v.role === 'control').map((v) => v.id));

// A bench return spends rows on or before that UTC day. Later rows are the sample.
function rowDay(row) {
  return row?.window || dayKey(row?.closeTime) || '';
}
function afterReturn(row, back) {
  if (!back) return true;
  const key = rowDay(row);
  return !!key && String(key) > String(back);
}
function benchedAfterReturn(entry, back) {
  const day = String(entry?.benchedAt || '').slice(0, 10);
  return !!day && day > String(back);
}

// Same numbers as benchScan (same summarize(), same seed, same clusters), but
// only forward rows: a Kalshi book counts rows after its added day
// (eligibleRows), and only books the desk still runs are scanned.
// returned is { id: 'YYYY-MM-DD' } from the bench-return rule. Those books
// count only rows after that day.
export function rollingScan(rows, memeRows = [], returned = {}) {
  const back = returned && typeof returned === 'object' ? returned : {};
  const out = [];
  for (const variant of VARIANTS) {
    let list = settled(eligibleRows(variant, rows));
    if (back[variant.id]) list = list.filter((row) => afterReturn(row, back[variant.id]));
    if (!list.length) continue;
    const stats = summarize(list);
    out.push({ id: variant.id, book: 'kalshi', label: variant.label || variant.id, control: variant.role === 'control', n: stats.n, mean: stats.mean, lo: stats.lo, hi: stats.hi });
  }
  const meme = new Map();
  for (const row of settled(memeRows)) {
    if (!row.variant) continue;
    if (!meme.has(row.variant)) meme.set(row.variant, []);
    meme.get(row.variant).push(row);
  }
  for (const [id, list] of meme) {
    const sample = back[id] ? list.filter((row) => afterReturn(row, back[id])) : list;
    if (!sample.length) continue;
    const stats = summarize(sample, { cluster: memeCluster });
    out.push({ id, book: earlyBook(id) ? 'early' : 'meme', label: MEME_LABELS[id] || id, control: false, n: stats.n, mean: stats.mean, lo: stats.lo, hi: stats.hi });
  }
  return out;
}

// Loads a saved list into isFocusBenched(). A control in the file is dropped:
// controls are never benched.
export function applyRollingBench(books) {
  const controls = controlIds();
  return setRollingBench((books || []).filter((row) => row && !controls.has(row.id)));
}

// Re-applies the frozen rule. A saved book with no bench return stays, even
// when later rows recover. A returned book keeps an entry only when that entry
// is already dated after the return. An older entry is dropped and re-added
// only if rows after the return day still meet the rule.
export function rollingBenchDoc({ rows = [], memeRows = [], prev = [], returned = {}, now = Date.now() } = {}) {
  const controls = controlIds();
  const back = returned && typeof returned === 'object' ? returned : {};
  const scan = rollingScan(rows, memeRows, back).filter((row) => !FOCUS_BENCHED_IDS.has(row.id));
  const keep = (prev || []).filter((row) => {
    if (!row || controls.has(row.id)) return false;
    const day = back[row.id];
    if (!day) return true;
    return benchedAfterReturn(row, day);
  });
  const { books, added } = rollBench(scan, keep, now);
  return {
    updatedAt: new Date(now).toISOString(),
    paper: true,
    liveExecution: false,
    rule: BENCH_RULE,
    note: 'Rolling bench. The frozen focus rule (40+ settled forward paper rows, 90% cluster-bootstrap high of the after-fee mean below zero) re-applied each snapshot. Controls are never benched. A book with no bench return stays on. A returned book is judged only on rows after the return day; the old entry comes off unless those rows still meet the rule. Benched books open no new paper lines; history stays.',
    books,
    added: added.map((row) => row.id),
  };
}

function gateLine(variant, rows) {
  const forward = settled(variant ? eligibleRows(variant, rows) : []);
  const gate = gateProgress(forward, 200);
  const cleared = gate.windows.filter((w) => w.n >= 20 && w.mean > 0 && w.lo != null && w.lo > 0).length;
  return { forwardN: forward.length, windows: gate.windows.length, cleared, need: 3, graduated: gate.graduated };
}

export function focusDoc({ rows = [], memeRows = [], backtest = null, brain = null, rolled = null, now = Date.now() } = {}) {
  const bt = new Map((backtest?.reports || []).map((r) => [r.id, r]));
  const near = NEAR_WINNERS.map((id) => {
    const variant = VARIANTS.find((v) => v.id === id);
    const mine = settled(rows).filter((row) => row.variant === id);
    const stats = summarize(mine);
    const report = bt.get(id);
    const pick = (s) => (s && !s.hidden ? { n: s.n, mean: s.mean, lo: s.lo, hi: s.hi, winRate: s.winRate, breakEven: s.breakEven } : null);
    return {
      id,
      label: variant?.label || id,
      addedAt: variant?.addedAt || null,
      weight: Number.isFinite(brain?.weights?.[id]) ? brain.weights[id] : null,
      n: stats.n,
      mean: stats.mean,
      lo: stats.lo,
      hi: stats.hi,
      winRate: stats.winRate,
      gate: variant ? gateLine(variant, rows) : { forwardN: mine.filter((line) => Number.isFinite(line.pnl) && line.skipped !== true).length, windows: 0, cleared: 0, need: 3, graduated: false },
      backtest: report ? { mode: report.mode, cut: report.cut, inSample: pick(report.inSample), outSample: pick(report.outSample) } : null,
    };
  });
  const scan = new Map(benchScan(rows, memeRows).map((row) => [row.id, row]));
  const benched = FOCUS_BENCHED.map((row) => {
    const now2 = scan.get(row.id);
    return { ...row, nowN: now2?.n ?? null, nowMean: now2?.mean ?? null, nowHi: now2?.hi ?? null };
  });
  const rolledList = (Array.isArray(rolled) ? rolled : rollingBench()).filter((row) => row && !FOCUS_BENCHED_IDS.has(row.id)).map((row) => {
    const now2 = scan.get(row.id);
    return { ...row, nowN: now2?.n ?? null, nowMean: now2?.mean ?? null, nowHi: now2?.hi ?? null };
  });
  const research = RESEARCH_SHADOWS.map((row) => {
    const variant = VARIANTS.find((v) => v.id === row.id);
    const mine = settled(row.book === 'meme' ? memeRows : rows).filter((line) => line.variant === row.id);
    const stats = row.book === 'meme' ? summarize(mine, { cluster: memeCluster }) : summarize(mine);
    const report = bt.get(row.id);
    const pick = (s) => (s && !s.hidden ? { n: s.n, mean: s.mean, lo: s.lo, hi: s.hi, winRate: s.winRate, breakEven: s.breakEven } : null);
    return {
      id: row.id,
      label: variant?.label || row.label,
      book: row.book,
      addedAt: variant?.addedAt || RESEARCH_REGISTERED_AT,
      weight: Number.isFinite(brain?.weights?.[row.id]) ? brain.weights[row.id] : 0,
      n: stats.n,
      mean: stats.mean,
      lo: stats.lo,
      hi: stats.hi,
      winRate: stats.winRate,
      gate: variant ? gateLine(variant, rows) : { forwardN: mine.filter((line) => Number.isFinite(line.pnl) && line.skipped !== true).length, windows: 0, cleared: 0, need: 3, graduated: false },
      backtest: report ? { mode: report.mode, cut: report.cut, inSample: pick(report.inSample), outSample: pick(report.outSample) } : null,
    };
  });
  return {
    generatedAt: new Date(now).toISOString(),
    registeredAt: FOCUS_REGISTERED_AT,
    researchAt: RESEARCH_REGISTERED_AT,
    paper: true,
    liveExecution: false,
    sizeUsd: 2,
    rule: BENCH_RULE,
    backtestAt: backtest?.generatedAt || null,
    near,
    research,
    benched,
    rolled: rolledList,
    note: 'Paper only, after fees. Weight moves only when graduates() clears on forward paper rows. A backtest never graduates a strategy.',
  };
}
