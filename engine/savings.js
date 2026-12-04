// Smart savings planners: budget split, emergency fund, high-yield savings,
// debt payoff and savings challenges. Pure math on numbers the user types.
// Rates are read from data/rates-curated.json with their own source line.
const finite = (n) => typeof n === 'number' && Number.isFinite(n);
export const SAVINGS_KEY = 'gd.savings';
// FDIC national savings rate, Nov 16, 2026 (the $2,500 tier average).
export const FDIC_SAVINGS = Object.freeze({ rate: 0.39, asOf: '2026-11-16', name: 'FDIC national rate for savings, Nov 16, 2026', url: 'https://www.fdic.gov/national-rates-and-rate-caps' });

export function budgetSplit(takeHome, spend = null) {
  const t = Math.max(0, Number(takeHome) || 0);
  const out = { needs: t * 0.5, wants: t * 0.3, save: t * 0.2, takeHome: t };
  if (finite(Number(spend)) && spend != null) { out.spend = Number(spend); out.saveNow = t - out.spend; out.gap = out.save - out.saveNow; }
  return out;
}

export function emergencyPlan({ spend = 0, cash = 0, monthly = 0, months = 3 } = {}) {
  const target = Math.max(0, spend * months);
  const need = Math.max(0, target - cash);
  const m = need <= 0 ? 0 : monthly > 0 ? Math.ceil(need / monthly) : null;
  return { target, need, months: m, pct: target ? Math.min(1, cash / target) : 0, three: spend * 3, six: spend * 6 };
}

// Interest over `months` with monthly compounding of an APY.
export function apyGrowth(balance, apy, months = 12, monthly = 0) {
  const r = Math.pow(1 + apy / 100, 1 / 12) - 1;
  let v = balance;
  for (let i = 0; i < months; i++) v = v * (1 + r) + monthly;
  return { end: v, interest: v - balance - monthly * months };
}
export function hysaCompare(balance, { hysa, national = FDIC_SAVINGS.rate, months = 12, monthly = 0 } = {}) {
  const a = apyGrowth(balance, hysa, months, monthly);
  const b = apyGrowth(balance, national, months, monthly);
  return { hysa: a, national: b, extra: a.interest - b.interest };
}

// Debt payoff: pay every minimum, put the extra on one debt at a time.
// avalanche = highest APR first (least interest); snowball = smallest balance
// first (quick wins). Returns months, total interest and the payoff order.
export function payoff(debts = [], extra = 0, method = 'avalanche', cap = 600) {
  let list = debts.filter((d) => d && d.balance > 0).map((d, i) => ({ id: d.id ?? String(i), name: d.name || `Debt ${i + 1}`, bal: Number(d.balance), apr: Math.max(0, Number(d.apr ?? d.rate) || 0), min: Math.max(0, Number(d.min) || Math.max(25, Number(d.balance) * 0.02)) }));
  if (!list.length) return { months: 0, interest: 0, order: [], ok: true };
  const order = [];
  let interest = 0; let m = 0;
  const budget = list.reduce((s, d) => s + d.min, 0) + Math.max(0, extra);
  while (list.some((d) => d.bal > 0.005) && m < cap) {
    m += 1;
    for (const d of list) if (d.bal > 0) { const i = d.bal * d.apr / 100 / 12; d.bal += i; interest += i; }
    let left = budget;
    for (const d of list) if (d.bal > 0) { const pay = Math.min(d.min, d.bal); d.bal -= pay; left -= pay; }
    const live = list.filter((d) => d.bal > 0.005).sort(method === 'snowball' ? (a, b) => a.bal - b.bal : (a, b) => b.apr - a.apr || a.bal - b.bal);
    for (const d of live) { if (left <= 0) break; const pay = Math.min(left, d.bal); d.bal -= pay; left -= pay; }
    for (const d of list) if (d.bal <= 0.005 && !order.includes(d.name)) { d.bal = 0; order.push(d.name); }
  }
  return { months: m, interest, order, ok: m < cap, budget };
}
export function payoffCompare(debts, extra) {
  const a = payoff(debts, extra, 'avalanche');
  const s = payoff(debts, extra, 'snowball');
  return { avalanche: a, snowball: s, saved: s.interest - a.interest };
}

// Savings challenges. Progress is check-ins stored on this device.
export const CHALLENGES = Object.freeze([
  { id: 'week52', title: '52-week challenge', icon: '📅', blurb: 'Save $1 in week 1, $2 in week 2, up to $52. That is $1,378 in a year.', steps: 52, amount: (i) => i + 1, unit: 'week' },
  { id: 'nospend', title: 'No-spend weekend', icon: '🚫', blurb: 'Eight weekends with nothing but needs. Move what you would have spent.', steps: 8, amount: () => 0, unit: 'weekend' },
  { id: 'roundup', title: 'Round-up month', icon: '🪙', blurb: 'Round every purchase to the next $5 and move the difference, for 30 days.', steps: 30, amount: () => 0, unit: 'day' },
  { id: 'cook', title: 'Cook-at-home sprint', icon: '🍳', blurb: 'Ten home-cooked dinners instead of takeout. Log what you kept.', steps: 10, amount: () => 0, unit: 'dinner' },
]);
export function cleanSavings(x) {
  const o = x && typeof x === 'object' ? x : {};
  const ch = {};
  for (const c of CHALLENGES) {
    const v = o.challenges?.[c.id];
    if (v && Array.isArray(v.done)) ch[c.id] = { started: finite(v.started) ? v.started : Date.now(), done: [...new Set(v.done.filter((n) => Number.isInteger(n) && n >= 0 && n < c.steps))].sort((a, b) => a - b), kept: Math.max(0, Number(v.kept) || 0) };
  }
  const debts = (Array.isArray(o.debts) ? o.debts : []).slice(0, 12).map((d) => ({ name: String(d?.name || 'Debt').slice(0, 30), balance: Math.max(0, Number(d?.balance) || 0), apr: Math.max(0, Math.min(99, Number(d?.apr) || 0)), min: Math.max(0, Number(d?.min) || 0) })).filter((d) => d.balance > 0);
  const opt = (v) => (v == null || v === '' || !Number.isFinite(Number(v)) ? null : Math.max(0, Math.min(1e8, Number(v))));
  return { challenges: ch, debts, extra: Math.max(0, Number(o.extra) || 0), months: [3, 6].includes(o.months) ? o.months : 3, cash: opt(o.cash), efMonthly: opt(o.efMonthly), hyBal: opt(o.hyBal), hyAdd: opt(o.hyAdd) };
}
export function challengeProgress(c, st) {
  const s = st || { done: [], kept: 0 };
  const saved = s.done.reduce((a, i) => a + c.amount(i), 0) + (s.kept || 0);
  return { n: s.done.length, steps: c.steps, pct: s.done.length / c.steps, saved, started: !!st, next: Array.from({ length: c.steps }, (_, i) => i).find((i) => !s.done.includes(i)) ?? null };
}
export function toggleStep(store, id, i) {
  const s = cleanSavings(store);
  const c = CHALLENGES.find((x) => x.id === id);
  if (!c) return s;
  const cur = s.challenges[id] || { started: Date.now(), done: [], kept: 0 };
  cur.done = cur.done.includes(i) ? cur.done.filter((n) => n !== i) : [...cur.done, i];
  s.challenges[id] = cur;
  return cleanSavings(s);
}
