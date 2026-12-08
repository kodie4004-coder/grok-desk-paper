// Savings challenges: a Duolingo-style habit loop for saving money.
// Pure functions over a small store kept on this device (gd.challenges).
// Check-ins are what the user tells us; the money moves in their own bank.
export const CH_KEY = 'gd.challenges';
export const CH_NOTICE = 'Check-ins are what you tell Questpenny. Move the money in your own bank; nothing here touches an account.';
export const XP_CHECKIN = 10;
export const XP_MILESTONE = 50;
export const MILESTONES = Object.freeze([0.25, 0.5, 0.75, 1]);
export const FREEZE_EVERY = 7;
export const FREEZE_MAX = 2;

// Seeded shuffle so a 100-envelope order is stable for one challenge run.
function shuffled(n, seed) {
  let a = (seed >>> 0) || 1;
  const rnd = () => { a ^= a << 13; a ^= a >>> 17; a ^= a << 5; return ((a >>> 0) % 1e9) / 1e9; };
  const out = Array.from({ length: n }, (_, i) => i + 1);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

// amount(i, run) is the dollars for step i. "log" challenges have no fixed
// amount: the user logs what they kept (a no-spend weekend saves what you
// would have spent, which only you know).
export const CATALOG = Object.freeze([
  { id: 'week52', title: '52-week challenge', icon: '📅', steps: 52, unit: 'week', blurb: 'Save $1 in week 1, $2 in week 2, up to $52 in week 52.', amount: (i) => i + 1, tag: 'Classic' },
  { id: 'week52r', title: 'Reverse 52-week', icon: '🔁', steps: 52, unit: 'week', blurb: 'Start at $52 while motivation is high and finish at $1 near the holidays.', amount: (i) => 52 - i, tag: 'Front-loaded' },
  { id: 'env100', title: '100-envelope challenge', icon: '✉️', steps: 100, unit: 'envelope', blurb: 'Open a random envelope from $1 to $100 and save that amount. 100 envelopes add up to $5,050.', amount: (i, run) => shuffled(100, run?.seed || 1)[i], tag: 'Big goal' },
  { id: 'day5', title: '$5 a day for 30 days', icon: '🪙', steps: 30, unit: 'day', blurb: 'Skip one small buy each day and move $5 instead.', amount: () => 5, tag: 'Starter' },
  { id: 'nospend', title: 'No-spend weekends', icon: '🚫', steps: 8, unit: 'weekend', blurb: 'Eight weekends with nothing but needs. Log what you would have spent.', amount: null, tag: 'Habit' },
  { id: 'roundup', title: 'Round-up month', icon: '⬆️', steps: 30, unit: 'day', blurb: 'Round each purchase up to the next $5 and move the difference. Log it daily.', amount: null, tag: 'Habit' },
  { id: 'cook', title: 'Cook-at-home sprint', icon: '🍳', steps: 10, unit: 'dinner', blurb: 'Ten home-cooked dinners instead of takeout. Log what you kept.', amount: null, tag: 'Habit' },
  { id: 'payfirst', title: 'Pay yourself first', icon: '🏦', steps: 12, unit: 'paycheck', blurb: 'Move a set amount the day you get paid, before anything else. Twelve paychecks.', amount: (i, run) => run?.per || 0, needsPer: true, tag: 'Automatic' },
]);
export const CUSTOM_ID = 'custom';
export const findChallenge = (id, run) => (id === CUSTOM_ID || String(id).startsWith('custom-')) && run?.custom
  ? { id, title: run.custom.name, icon: '🎯', steps: run.custom.steps, unit: run.custom.unit, blurb: `Save ${money(run.custom.target)} for ${run.custom.name}.`, amount: (i) => stepShare(run.custom.target, run.custom.steps, i), tag: 'Your goal' }
  : CATALOG.find((c) => c.id === id) || null;
// Split a target into whole-dollar steps that add up exactly.
export function stepShare(target, steps, i) {
  const base = Math.floor(target / steps); const extra = Math.round(target - base * steps);
  return base + (i < extra ? 1 : 0);
}
export function totalOf(c, run) {
  if (!c.amount) return null;
  let t = 0; for (let i = 0; i < c.steps; i++) t += c.amount(i, run) || 0; return t;
}
const money = (n) => '$' + Math.round(n).toLocaleString('en-US');

// Local calendar day (the user's own midnight, not UTC).
export function localDay(ms = Date.now()) {
  const d = new Date(ms); const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
export function dayDiff(a, b) {
  const [y1, m1, d1] = a.split('-').map(Number), [y2, m2, d2] = b.split('-').map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 864e5);
}

const num = (v, lo = 0, hi = 1e7) => (Number.isFinite(Number(v)) ? Math.max(lo, Math.min(hi, Number(v))) : 0);
export function cleanChallenges(x) {
  const o = x && typeof x === 'object' ? x : {};
  const active = {};
  for (const [id, r] of Object.entries(o.active || {})) {
    if (!r || typeof r !== 'object') continue;
    const custom = r.custom && typeof r.custom === 'object' ? { name: String(r.custom.name || 'My goal').slice(0, 40), target: num(r.custom.target, 1, 1e6), steps: Math.round(num(r.custom.steps, 2, 365)), unit: ['day', 'week', 'paycheck'].includes(r.custom.unit) ? r.custom.unit : 'week' } : null;
    const c = findChallenge(id, { custom });
    if (!c) continue;
    const done = [...new Set((Array.isArray(r.done) ? r.done : []).filter((n) => Number.isInteger(n) && n >= 0 && n < c.steps))].sort((a, b) => a - b);
    const logs = {}; for (const [k, v] of Object.entries(r.logs || {})) if (Number.isInteger(Number(k)) && Number(k) < c.steps) logs[k] = num(v, 0, 1e5);
    active[id] = { started: Number.isFinite(r.started) ? r.started : Date.now(), seed: Number.isInteger(r.seed) ? r.seed : 1, per: num(r.per, 0, 1e5), done, logs, custom, seen: (Array.isArray(r.seen) ? r.seen : []).filter((m) => MILESTONES.includes(m)) };
  }
  const st = o.streak || {};
  return {
    active,
    xp: Math.round(num(o.xp, 0, 1e8)),
    streak: { n: Math.round(num(st.n, 0, 1e5)), best: Math.round(num(st.best, 0, 1e5)), last: typeof st.last === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(st.last) ? st.last : null, freezes: Math.round(num(st.freezes, 0, FREEZE_MAX)) },
    days: (Array.isArray(o.days) ? o.days : []).filter((d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)).slice(-400),
  };
}

// Bring check-ins from the older Save > Challenges squares across once.
export function migrateOld(store, oldSavings) {
  const s = cleanChallenges(store);
  for (const [id, v] of Object.entries(oldSavings?.challenges || {})) {
    if (s.active[id] || !CATALOG.some((c) => c.id === id) || !v?.done?.length) continue;
    const logs = {}; if (v.kept) logs[v.done[v.done.length - 1]] = v.kept;
    s.active[id] = { started: v.started || Date.now(), seed: 1, per: 0, done: v.done, logs, custom: null, seen: [] };
  }
  return cleanChallenges(s);
}

export function startChallenge(store, id, { seed = Date.now() % 1e6, per = 0, custom = null } = {}) {
  const s = cleanChallenges(store);
  const key = custom ? `custom-${Date.now().toString(36)}` : id;
  if (s.active[key]) return { store: s, id: key };
  s.active[key] = { started: Date.now(), seed: Math.round(seed), per, done: [], logs: {}, custom, seen: [] };
  return { store: cleanChallenges(s), id: key };
}
export function quitChallenge(store, id) {
  const s = cleanChallenges(store); delete s.active[id]; return s;
}

export function progressOf(id, run) {
  const c = findChallenge(id, run); if (!c) return null;
  const saved = run.done.reduce((a, i) => a + (c.amount ? c.amount(i, run) || 0 : 0), 0) + Object.values(run.logs).reduce((a, b) => a + b, 0);
  const next = Array.from({ length: c.steps }, (_, i) => i).find((i) => !run.done.includes(i)) ?? null;
  const total = totalOf(c, run);
  return { c, n: run.done.length, steps: c.steps, pct: run.done.length / c.steps, saved, total, next, nextAmount: next == null || !c.amount ? null : c.amount(next, run), done: run.done.length === c.steps };
}

// Streak over calendar days with any check-in. One missed day can be covered
// by a freeze; a freeze is earned every 7 days in a row (max 2 held).
export function bumpStreak(streak, today) {
  const s = { ...streak };
  if (s.last === today) return { streak: s, used: false };
  const gap = s.last ? dayDiff(s.last, today) : null;
  let used = false;
  if (gap === 1) s.n += 1;
  else if (gap === 2 && s.freezes > 0) { s.freezes -= 1; s.n += 1; used = true; }
  else s.n = 1;
  s.last = today; s.best = Math.max(s.best, s.n);
  if (s.n > 0 && s.n % FREEZE_EVERY === 0) s.freezes = Math.min(FREEZE_MAX, s.freezes + 1);
  return { streak: s, used };
}
// Streak as of today: broken if the last check-in is too old to save.
export function streakNow(streak, today) {
  if (!streak.last) return 0;
  const gap = dayDiff(streak.last, today);
  return gap <= 1 || (gap === 2 && streak.freezes > 0) ? streak.n : 0;
}

// Tick step i of challenge id. Returns the new store and what to celebrate.
export function checkIn(store, id, i, { logged = 0, now = Date.now() } = {}) {
  const s = cleanChallenges(store);
  const run = s.active[id]; if (!run) return { store: s, events: [] };
  const c = findChallenge(id, run); if (!c || i < 0 || i >= c.steps) return { store: s, events: [] };
  const events = [];
  if (run.done.includes(i)) { // undo
    run.done = run.done.filter((n) => n !== i); delete run.logs[i];
    s.xp = Math.max(0, s.xp - XP_CHECKIN);
    return { store: cleanChallenges(s), events: [{ kind: 'undo' }] };
  }
  run.done = [...run.done, i].sort((a, b) => a - b);
  if (!c.amount && logged > 0) run.logs[i] = logged;
  s.xp += XP_CHECKIN; events.push({ kind: 'xp', xp: XP_CHECKIN });
  const today = localDay(now);
  const b = bumpStreak(s.streak, today); s.streak = b.streak; if (b.used) events.push({ kind: 'freeze-used' });
  if (!s.days.includes(today)) s.days.push(today);
  const pct = run.done.length / c.steps;
  for (const m of MILESTONES) if (pct >= m && !run.seen.includes(m)) { run.seen.push(m); s.xp += XP_MILESTONE; events.push({ kind: m === 1 ? 'complete' : 'milestone', pct: m, xp: XP_MILESTONE }); }
  return { store: cleanChallenges(s), events };
}

export function summary(store, today = localDay()) {
  const s = cleanChallenges(store);
  const rows = Object.entries(s.active).map(([id, run]) => ({ id, ...progressOf(id, run) })).filter((r) => r.c);
  const saved = rows.reduce((a, r) => a + r.saved, 0);
  const open = rows.filter((r) => !r.done).sort((a, b) => b.pct - a.pct);
  return { rows, saved, open, xp: s.xp, streak: streakNow(s.streak, today), best: s.streak.best, freezes: s.streak.freezes, checkedToday: s.streak.last === today, level: Math.floor(s.xp / 200) + 1, toNext: 200 - (s.xp % 200) };
}
