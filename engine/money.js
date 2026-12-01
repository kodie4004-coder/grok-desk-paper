// Money hub: manual accounts and goals saved on this device only. Nothing
// here links to a bank or wallet; the user types the balances in.

export const KINDS = Object.freeze([
  { id: 'cash', label: 'Cash', side: 'asset', hint: 'Checking, savings, money market' },
  { id: 'investments', label: 'Investments', side: 'asset', hint: 'Brokerage, 401(k), IRA, HSA' },
  { id: 'crypto', label: 'Crypto', side: 'asset', hint: 'Coins at today\'s value' },
  { id: 'asset', label: 'Other assets', side: 'asset', hint: 'Home equity, car, gold' },
  { id: 'debt', label: 'Debts', side: 'debt', hint: 'Cards, loans, mortgage' },
]);
export const kindOf = (id) => KINDS.find((k) => k.id === id) || KINDS[0];

export function cleanAccount(a = {}, now = Date.now()) {
  const kind = kindOf(a.kind).id;
  const balance = Math.abs(Number(a.balance)) || 0;
  const apr = Number.isFinite(Number(a.rate)) && a.rate !== '' && a.rate != null ? Math.max(0, Math.min(99, Number(a.rate))) : null;
  return { id: String(a.id || `a${now.toString(36)}${Math.floor(Math.random() * 1e4)}`), name: String(a.name || kindOf(kind).label).slice(0, 40), kind, balance: Math.round(balance * 100) / 100, rate: apr, updatedAt: Number(a.updatedAt) || now };
}

export function netWorth(accounts = []) {
  const by = Object.fromEntries(KINDS.map((k) => [k.id, 0]));
  for (const a of accounts) by[kindOf(a.kind).id] += Math.abs(Number(a.balance)) || 0;
  const assets = by.cash + by.investments + by.crypto + by.asset;
  const debts = by.debt;
  return { net: assets - debts, assets, debts, by, count: accounts.length };
}

// Debt-first nudge: any debt costing more than a safe cash rate is the best
// "return" available (study: card APR 22.36%, Fed G.19).
export function priciestDebt(accounts = []) {
  return accounts.filter((a) => a.kind === 'debt' && Number(a.balance) > 0).sort((a, b) => (b.rate ?? 0) - (a.rate ?? 0))[0] || null;
}

export const GOAL_SOURCES = Object.freeze([
  { id: 'cash', label: 'Cash total' },
  { id: 'investments', label: 'Investments total' },
  { id: 'networth', label: 'Net worth' },
  { id: 'debtfree', label: 'Pay off debts' },
  { id: 'manual', label: 'I\'ll update it' },
]);
export function cleanGoal(g = {}, now = Date.now()) {
  const source = GOAL_SOURCES.some((s) => s.id === g.source) ? g.source : 'manual';
  return { id: String(g.id || `g${now.toString(36)}${Math.floor(Math.random() * 1e4)}`), name: String(g.name || 'Goal').slice(0, 32), target: Math.max(1, Math.abs(Number(g.target)) || 1000), source, saved: Math.max(0, Number(g.saved) || 0), startDebt: Math.max(0, Number(g.startDebt) || 0) };
}
export function goalProgress(goal, accounts = []) {
  const nw = netWorth(accounts);
  let have;
  if (goal.source === 'cash') have = nw.by.cash;
  else if (goal.source === 'investments') have = nw.by.investments;
  else if (goal.source === 'networth') have = Math.max(0, nw.net);
  else if (goal.source === 'debtfree') {
    const start = Math.max(goal.startDebt || 0, goal.target || 0);
    have = Math.max(0, start - nw.debts);
    return { have, target: start, pct: start ? Math.min(1, have / start) : 1, done: nw.debts <= 0 };
  } else have = goal.saved || 0;
  const pct = Math.min(1, Math.max(0, have / goal.target));
  return { have, target: goal.target, pct, done: pct >= 1 };
}

// Starter goals from the study's lesson order: emergency fund, then debt.
export const STARTER_GOALS = Object.freeze([
  { name: 'Emergency fund', source: 'cash', target: 3000 },
  { name: 'Debt free', source: 'debtfree', target: 1 },
]);

// SVG ring, 0..1.
export function ringSvg(pct, { size = 64, stroke = 7, color = 'var(--green)' } = {}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(1, Number(pct) || 0));
  return `<svg class="ring" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="${stroke}"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${(c * p).toFixed(2)} ${c.toFixed(2)}" transform="rotate(-90 ${size / 2} ${size / 2})"/></svg>`;
}
