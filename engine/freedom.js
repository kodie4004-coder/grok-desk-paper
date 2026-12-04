// Freedom roadmap: an FI number, savings rate, net-worth path and the next
// best money move, from numbers the user types (saved on this device only).
// Pure functions. Educational, not personal financial advice: every rule of
// thumb is labeled as one, and every source is linked.
import { netWorth } from './money.js';
import { ACADEMY_SOURCES as S } from './academy-content.js';

const finite = (n) => typeof n === 'number' && Number.isFinite(n);
const num = (x, lo = 0, hi = 1e9) => { const n = Number(x); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : null; };
export const FREEDOM_KEY = 'gd.freedom';
export const FI_MULTIPLE = 25; // the 4% rule of thumb: 25 x yearly spending
export const REAL_RETURNS = Object.freeze([0.03, 0.05, 0.07]);
export const DEFAULT_REAL = 0.05;
export const FREEDOM_NOTICE = 'Educational, not personal financial advice. The FI number uses the 4% rule of thumb (25 times yearly spending), and the path assumes a steady return after inflation. Real markets are bumpy.';
// Example profile, clearly labeled in the UI. Not anyone's real data.
export const EXAMPLE_PROFILE = Object.freeze({ takeHome: 4200, spend: 3400, age: 30, match: 'yes', matchPct: 4, retirePct: 2, example: true });

export function cleanProfile(p = {}) {
  const o = p && typeof p === 'object' ? p : {};
  return {
    takeHome: num(o.takeHome, 0, 1e7), spend: num(o.spend, 0, 1e7), age: num(o.age, 14, 100),
    match: ['yes', 'no', 'unsure'].includes(o.match) ? o.match : 'unsure',
    matchPct: num(o.matchPct, 0, 25) ?? 0, retirePct: num(o.retirePct, 0, 100) ?? 0,
    example: !!o.example,
  };
}
export const hasProfile = (p) => finite(p?.takeHome) && p.takeHome > 0 && finite(p?.spend) && p.spend >= 0;

export function yearsToTarget(start, yearlySave, target, r = DEFAULT_REAL, cap = 80) {
  if (!(target > 0)) return 0;
  if (start >= target) return 0;
  let v = start;
  for (let m = 1; m <= cap * 12; m++) {
    v = v * (1 + r / 12) + yearlySave / 12;
    if (v >= target) return m / 12;
  }
  return null;
}
export function netWorthPath(start, yearlySave, r = DEFAULT_REAL, years = 40) {
  const out = [{ y: 0, v: start }];
  let v = start;
  for (let y = 1; y <= years; y++) { for (let m = 0; m < 12; m++) v = v * (1 + r / 12) + yearlySave / 12; out.push({ y, v }); }
  return out;
}

export function freedomPlan(profile, accounts = [], { r = DEFAULT_REAL } = {}) {
  const p = cleanProfile(profile);
  const nw = netWorth(accounts);
  if (!hasProfile(p)) return { ready: false, nw };
  const monthlySave = p.takeHome - p.spend;
  const savingsRate = p.takeHome > 0 ? monthlySave / p.takeHome : 0;
  const fi = p.spend * 12 * FI_MULTIPLE;
  const start = Math.max(0, nw.net);
  const yearly = Math.max(0, monthlySave * 12);
  const years = yearsToTarget(start, yearly, fi, r);
  const spread = REAL_RETURNS.map((rr) => ({ r: rr, years: yearsToTarget(start, yearly, fi, rr) }));
  const horizon = Math.min(60, Math.max(10, Math.ceil((years ?? 40) + 3)));
  return {
    ready: true, profile: p, nw, fi, monthlySave, savingsRate, years, spread, r,
    progress: fi > 0 ? Math.max(0, Math.min(1, start / fi)) : 0,
    path: netWorthPath(start, yearly, r, horizon),
    fiAge: years != null && p.age ? p.age + years : null,
    example: p.example,
  };
}

// The money-move ladder. Order follows the common priority used in CFPB and
// SEC guidance: a budget, a starter cushion, free employer money, costly
// debt, a full emergency fund, then tax-advantaged and taxable investing.
export function moneyMoves(profile, accounts = []) {
  const p = cleanProfile(profile);
  const nw = netWorth(accounts);
  const cash = nw.by.cash;
  const spend = p.spend || 0;
  const costly = accounts.filter((a) => a.kind === 'debt' && Number(a.balance) > 0 && (a.rate ?? 0) >= 8);
  const costlyTotal = costly.reduce((s, a) => s + Number(a.balance), 0);
  const starter = Math.max(500, Math.min(1000, spend || 1000));
  const rate = hasProfile(p) && p.takeHome ? (p.takeHome - p.spend) / p.takeHome : null;
  const moves = [
    { id: 'budget', title: 'Know your numbers', why: 'Write down take-home pay and spending. Every other move builds on this.', done: hasProfile(p), go: { tab: 'save', seg: 'budget' }, src: S.cfpbBudget, progress: hasProfile(p) ? 1 : 0 },
    { id: 'starter', title: `Starter cushion: $${starter.toLocaleString('en-US')}`, why: 'A small cash buffer keeps a flat tire from turning into card debt.', done: cash >= starter, go: { tab: 'save', seg: 'emergency' }, src: S.cfpbEmergency, progress: Math.min(1, cash / starter) },
    { id: 'match', title: 'Get the full employer match', why: p.match === 'yes' ? `Your plan matches up to ${p.matchPct}%. You put in ${p.retirePct}%. A match is part of your pay.` : 'If your job offers a 401(k) match, contributing enough to get all of it is free money.', done: p.match === 'no' || (p.match === 'yes' && p.retirePct >= p.matchPct), skip: p.match === 'no', go: { tab: 'learn', lesson: 'retire-accounts' }, src: S.irsLimits, progress: p.match === 'yes' && p.matchPct ? Math.min(1, p.retirePct / p.matchPct) : 0 },
    { id: 'debt', title: 'Pay off costly debt', why: costly.length ? `$${Math.round(costlyTotal).toLocaleString('en-US')} at 8% APR or more. Paying it off is a guaranteed return at that rate.` : 'No debt at 8% APR or more on this device. Add your debts in Accounts to check.', done: !costly.length, go: { tab: 'save', seg: 'debt' }, src: S.cfpbDebt, progress: costly.length ? 0 : 1 },
    { id: 'emergency', title: 'Full emergency fund: 3 to 6 months', why: spend ? `3 months of your spending is $${Math.round(spend * 3).toLocaleString('en-US')}. You have $${Math.round(cash).toLocaleString('en-US')} in cash.` : 'Three to six months of essential spending, in a high-yield savings account.', done: spend > 0 && cash >= spend * 3, go: { tab: 'save', seg: 'emergency' }, src: S.cfpbEmergency, progress: spend ? Math.min(1, cash / (spend * 3)) : 0 },
    { id: 'ira', title: 'Fund an IRA or Roth IRA', why: 'Tax-advantaged accounts let more of your money compound. The 2026 IRA limit is $7,500 ($8,600 at 50 and up).', done: false, go: { tab: 'learn', lesson: 'retire-accounts' }, src: S.irsRoth, progress: 0 },
    { id: 'rate', title: 'Raise your savings rate', why: rate == null ? 'Your savings rate is the single biggest lever on time to freedom.' : `You save ${Math.round(rate * 100)}% of take-home pay. Each extra 5% cuts years off the path.`, done: rate != null && rate >= 0.2, go: { tab: 'save', seg: 'challenges' }, src: S.invCompound, progress: rate == null ? 0 : Math.max(0, Math.min(1, rate / 0.2)) },
    { id: 'invest', title: 'Invest the rest in low-cost index funds', why: 'Broad, cheap index funds are the default long-run engine. Fees matter: at 7% a year, a 1% yearly fee leaves about 25% less after 30 years.', done: false, go: { tab: 'learn', lesson: 'index' }, src: S.invIndex, progress: 0 },
  ];
  const next = moves.find((m) => !m.done && !m.skip) || null;
  return { moves, next, doneCount: moves.filter((m) => m.done).length };
}
