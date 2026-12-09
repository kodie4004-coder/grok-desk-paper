// Repair progress for benched bots. Runner side (write-today). Display only.
// It reads the bench release rule from learn.js and does not change it:
// benchRelease() lets a bot back when its $0 practice since the bench, on
// train days only, passes repairGate() (20+ rows, mean above zero after fees)
// AND practiceCleared() (its last 30 practice rows average above zero).
// Nothing here moves a weight, a bench, the gate, the holdout or the $2 size.
import { VARIANTS, splitWindows, shadowPractice, practiceCleared } from './learn.js';
import { repairGate, REPAIR_MIN_N } from './repair.js';

export const LAST_N = 30;
const r2 = (n) => (Number.isFinite(n) ? Math.round(n * 100) / 100 : null);
const r4 = (n) => (Number.isFinite(n) ? Math.round(n * 10000) / 10000 : null);

// Cumulative after-fee practice P&L, thinned to at most `max` points.
export function practiceSpark(rows, max = 24) {
  let sum = 0;
  const cum = rows.map((row) => (sum += row.pnl));
  if (cum.length <= max) return cum.map(r2);
  const out = [];
  for (let i = 1; i <= max; i += 1) out.push(r2(cum[Math.round((i * cum.length) / max) - 1]));
  return out;
}

export function benchRepairProgress(rows, brain, now = Date.now()) {
  const { trainKeys, groups } = splitWindows(rows || [], now);
  const train = trainKeys.flatMap((key) => groups.get(key) || []);
  const out = [];
  for (const id of [...new Set(brain?.benched || [])]) {
    const variant = VARIANTS.find((v) => v.id === id);
    if (!variant || variant.role === 'control' || variant.retired) continue;
    const since = brain?.benchedSince?.[id] || null;
    const practice = shadowPractice(train, id, since);
    const gate = repairGate(practice);
    const last = practice.slice(-LAST_N);
    const lastMean = last.length ? last.reduce((s, row) => s + row.pnl, 0) / last.length : null;
    const checks = [gate.n >= REPAIR_MIN_N, gate.mean > 0, last.length >= LAST_N && lastMean > 0];
    out.push({
      id,
      family: variant.family,
      since,
      n: gate.n,
      need: REPAIR_MIN_N,
      mean: r4(gate.mean),
      wins: gate.wins,
      lastN: last.length,
      lastNeed: LAST_N,
      lastMean: r4(lastMean),
      checks: checks.filter(Boolean).length,
      of: checks.length,
      ready: gate.pass && practiceCleared(train, id, since),
      pinned: !!variant.pinZero,
      spark: practiceSpark(practice),
    });
  }
  return out;
}
