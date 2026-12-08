// Arcade layer for the money games: levels, unlocks, a daily challenge,
// streaks, combo scoring, a local leaderboard, plus two richer games
// (Freedom Run, Side-hustle Tycoon). Imports nothing on purpose: games can
// never reach tickets, bots, sizes or trades. Pure functions; seeded RNG.
const finite = (n) => typeof n === 'number' && Number.isFinite(n);
export const ARCADE_KEY = 'gd.arcade';
export const ARCADE_GAMES = Object.freeze(['ride', 'catch', 'freedom', 'tycoon', 'runner', 'sort', 'scam', 'hilo']);

// ---------- seeded rng ----------
export function seeded(seed = 1) { let a = seed >>> 0 || 1; return () => { a ^= a << 13; a ^= a >>> 17; a ^= a << 5; return ((a >>> 0) % 1e9) / 1e9; }; }
export function hashStr(s = '') { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

// ---------- levels and unlocks ----------
export const LEVELS = Object.freeze([
  [0, 'Penny Rookie'], [60, 'Coin Collector'], [150, 'Budget Builder'], [280, 'Steady Saver'], [450, 'Smart Spender'],
  [700, 'Investor'], [1000, 'Compounder'], [1400, 'Wealth Builder'], [1900, 'Freedom Seeker'], [2500, 'Freedom Legend'],
]);
export function levelInfo(xp = 0) {
  const x = Math.max(0, Number(xp) || 0);
  let i = 0;
  while (i + 1 < LEVELS.length && x >= LEVELS[i + 1][0]) i += 1;
  const cur = LEVELS[i][0], next = LEVELS[i + 1]?.[0] ?? null;
  return { level: i + 1, title: LEVELS[i][1], xp: x, cur, next, pct: next == null ? 1 : (x - cur) / (next - cur), toNext: next == null ? 0 : next - x };
}
export const UNLOCKS = Object.freeze([
  { id: 'tycoon', level: 2, title: 'Side-hustle Tycoon', kind: 'game' },
  { id: 'skin-nova', level: 3, title: 'Nova runner skin', kind: 'skin' },
  { id: 'hard', level: 4, title: 'Hard mode (faster timers, double points)', kind: 'mode' },
  { id: 'skin-gold', level: 5, title: 'Golden trail skin', kind: 'skin' },
]);
export const unlocked = (xp, id) => { const u = UNLOCKS.find((x) => x.id === id); return !u || levelInfo(xp).level >= u.level; };
export function newUnlocks(xpBefore, xpAfter) { const a = levelInfo(xpBefore).level, b = levelInfo(xpAfter).level; return UNLOCKS.filter((u) => u.level > a && u.level <= b); }

// ---------- store ----------
export function cleanArcade(x) {
  const o = x && typeof x === 'object' ? x : {};
  const hi = {};
  for (const g of ARCADE_GAMES) hi[g] = (Array.isArray(o.hi?.[g]) ? o.hi[g] : []).filter((r) => r && finite(r.s) && typeof r.d === 'string').map((r) => ({ s: Math.round(r.s), d: r.d.slice(0, 10), n: r.n ? String(r.n).slice(0, 40) : undefined })).sort((a, b) => b.s - a.s).slice(0, 5);
  const daily = o.daily && typeof o.daily.day === 'string' ? { day: o.daily.day.slice(0, 10), done: !!o.daily.done } : { day: '', done: false };
  return { hi, daily, dstreak: finite(o.dstreak) ? Math.max(0, Math.floor(o.dstreak)) : 0, dlast: typeof o.dlast === 'string' ? o.dlast.slice(0, 10) : '', sfx: o.sfx !== false, relaxed: !!o.relaxed, hard: !!o.hard, skin: ['coin', 'nova', 'gold'].includes(o.skin) ? o.skin : 'coin' };
}
export function addScore(store, game, s, day, note) {
  const a = cleanArcade(store);
  if (!ARCADE_GAMES.includes(game) || !finite(s)) return { store: a, rank: null };
  const row = { s: Math.round(s), d: day, n: note };
  const list = [...a.hi[game], row].sort((x, y) => y.s - x.s);
  const rank = list.indexOf(row);
  a.hi[game] = list.slice(0, 5);
  return { store: a, rank: rank < 5 ? rank + 1 : null };
}

// ---------- daily challenge ----------
export const DAILY_POOL = Object.freeze([
  { game: 'sort', n: 1800, text: 'Score 1,800+ points in Budget sort' },
  { game: 'scam', n: 1500, text: 'Score 1,500+ points in Spot the scam' },
  { game: 'hilo', n: 900, text: 'Score 900+ points in Higher or lower' },
  { game: 'runner', n: 30000, text: 'Finish the Compound runner above $30,000' },
  { game: 'freedom', n: 2500, text: 'Score 2,500+ in Freedom Run' },
  { game: 'tycoon', n: 6500, text: 'Finish Side-hustle Tycoon worth $6,500+' },
  { game: 'sort', n: 2400, text: 'Hot streak: 2,400+ points in Budget sort' },
  { game: 'freedom', n: 3500, text: 'Retire early: 3,500+ in Freedom Run' },
  { game: 'ride', n: 1000, text: 'Ride the chart and finish above $1,000' },
  { game: 'catch', n: 150, text: 'Save $150+ in Coin catcher' },
]);
export const DAILY_XP = 40;
export function dailyFor(day) { const r = seeded(hashStr(`qp-${day}`)); return { ...DAILY_POOL[Math.floor(r() * DAILY_POOL.length)], day }; }
const prevDay = (day) => new Date(Date.parse(`${day}T12:00:00Z`) - 86400e3).toISOString().slice(0, 10);
export function checkDaily(store, game, score, day) {
  const a = cleanArcade(store);
  const ch = dailyFor(day);
  if (a.daily.day === day && a.daily.done) return { store: a, done: false, already: true, ch };
  if (ch.game !== game || !(score >= ch.n)) return { store: a, done: false, ch };
  a.daily = { day, done: true };
  a.dstreak = a.dlast === prevDay(day) ? a.dstreak + 1 : 1;
  a.dlast = day;
  return { store: a, done: true, ch, streak: a.dstreak };
}
export function dailyStreakNow(store, day) { const a = cleanArcade(store); return a.dlast === day || a.dlast === prevDay(day) ? a.dstreak : 0; }

// ---------- combo scoring (quiz games) ----------
export const MULTS = Object.freeze([1, 1, 1.5, 2, 2.5, 3]);
export function comboPoints({ right, combo = 0, ms = 0, limit = 8000, hard = false }) {
  if (!right) return { pts: 0, combo: 0, mult: 1, speed: 0 };
  const c = combo + 1;
  const mult = MULTS[Math.min(c, MULTS.length - 1)];
  const speed = limit > 0 ? Math.max(0, Math.round(((limit - Math.min(ms, limit)) / limit) * 50)) : 0;
  const pts = Math.round((100 + speed) * mult * (hard ? 2 : 1));
  return { pts, combo: c, mult, speed };
}
// Timer per card: shrinks as the round goes on (difficulty ramp).
export function cardLimit(game, i, { hard = false, relaxed = false } = {}) {
  if (relaxed) return 0;
  const base = game === 'scam' ? 12000 : game === 'hilo' ? 9000 : 8000;
  const floor = game === 'scam' ? 7000 : game === 'hilo' ? 6000 : 4000;
  const v = Math.max(floor, base - i * 450);
  return hard ? Math.round(v * 0.7) : v;
}

// ---------- Freedom Run: a life sim from age 22 to financial freedom ----------
// Game simplifications, labeled in the UI: take-home is 78% of pay, pay
// keeps up with inflation plus 1% a year, two years per turn. Market years are real S&P 500 total returns
// and inflation is real CPI, both drawn from the 1928-2025 history passed in.
export const FR_TAKEHOME = 0.78;
export const FR_RAISE = 0.01; // real raise on top of inflation
export const FR_START_AGE = 22;
export const FR_END_AGE = 66;
export const FR_EVENTS = Object.freeze([
  { id: 'car', icon: '🚗', title: 'Your car dies', text: 'A replacement costs $8,000.', a: { label: 'Pay from savings', fx: { cash: -8000 } }, b: { label: 'Put it on a card at 22%', fx: { debt: 8000 } } },
  { id: 'raise', icon: '📈', title: 'You get a 10% raise', text: 'Spend it or bank it?', a: { label: 'Bank the raise', fx: { pay: 0.10 } }, b: { label: 'Upgrade your lifestyle', fx: { pay: 0.10, spend: 0.10, joy: 12 } } },
  { id: 'crash', icon: '📉', title: 'Headlines scream "crash!"', text: 'Your friends are selling.', a: { label: 'Stay the course', fx: {} }, b: { label: 'Sell everything for 2 years', fx: { out: 1 } } },
  { id: 'tip', icon: '🪙', title: 'A friend\'s hot coin tip', text: 'Put $5,000 in a coin that "can\'t lose"?', a: { label: 'Pass', fx: {} }, b: { label: 'Go all in with $5,000', fx: { gamble: 5000 } } },
  { id: 'hustle', icon: '⚒', title: 'Side-hustle offer', text: 'Weekend work for about $6,000 a year, but less free time.', a: { label: 'Take it', fx: { side: 6000, joy: -8 } }, b: { label: 'Keep weekends free', fx: { joy: 6 } } },
  { id: 'match', icon: '🎁', title: 'Your job adds a 401(k) match', text: 'They match 4% of pay if you put in 4%.', a: { label: 'Contribute 4%', fx: { match: 0.04 } }, b: { label: 'Skip it for now', fx: { joy: 2 } } },
  { id: 'trip', icon: '🏝', title: 'Dream trip with friends', text: 'It costs $4,000.', a: { label: 'Go, paid in cash', fx: { cash: -4000, joy: 15 } }, b: { label: 'Skip it this time', fx: { joy: -6 } } },
  { id: 'layoff', icon: '📦', title: 'Laid off for 4 months', text: 'Savings cover the gap, or a card does.', a: { label: 'Live off savings', fx: { layoff: 4 } }, b: { label: 'Cut costs hard and search', fx: { layoff: 3, joy: -10 } } },
  { id: 'cert', icon: '🎓', title: 'A $3,000 certificate', text: 'It could lift your pay about 12%.', a: { label: 'Take the course', fx: { cash: -3000, pay: 0.12 } }, b: { label: 'Not now', fx: {} } },
  { id: 'house', icon: '🏡', title: 'Bigger apartment?', text: 'Nicer, but rent rises 20%.', a: { label: 'Stay put', fx: { joy: -3 } }, b: { label: 'Move up', fx: { spend: 0.20, joy: 14 } } },
  { id: 'fees', icon: '✂', title: 'An adviser pitches a 1.5% fee fund', text: 'Or keep a 0.05% index fund.', a: { label: 'Keep the index fund', fx: {} }, b: { label: 'Switch to the 1.5% fund', fx: { fee: 0.015 } } },
]);
export function freedomStart({ career, seed = 1, history }) {
  const pay = Math.max(20000, Number(career?.pay) || 50000);
  const take = pay * FR_TAKEHOME;
  return { seed, step: 0, age: FR_START_AGE, career: career?.title || 'Your job', pay, spend: take * 0.82, cash: 1000, invest: 0, debt: 0, joy: 60, side: 0, match: 0, fee: 0.0005, out: 0, gambleLog: [], log: [], done: false, won: false, history: history || null, used: [] };
}
const pick = (r, list) => list[Math.floor(r() * list.length)];
export function freedomEvent(st) {
  const r = seeded(hashStr(`ev-${st.seed}-${st.step}`));
  const pool = FR_EVENTS.filter((e) => !(st.used || []).includes(e.id) || ['car', 'raise', 'crash', 'trip'].includes(e.id));
  return pick(r, pool);
}
export const fiTarget = (st) => st.spend * 25;
export function freedomTurn(st, choice = 'a') {
  const s = { ...st, gambleLog: [...st.gambleLog], log: [...st.log], used: [...(st.used || [])] };
  const ev = freedomEvent(st);
  const opt = ev[choice === 'b' ? 'b' : 'a'];
  const fx = opt.fx || {};
  const r = seeded(hashStr(`yr-${st.seed}-${st.step}`));
  const notes = [];
  s.used.push(ev.id);
  if (fx.pay) s.pay *= 1 + fx.pay;
  if (fx.spend) s.spend *= 1 + fx.spend;
  if (fx.cash) { if (s.cash + fx.cash >= 0) s.cash += fx.cash; else { s.debt += -(s.cash + fx.cash); s.cash = 0; notes.push('Savings ran short; the rest went on a card.'); } }
  if (fx.debt) s.debt += fx.debt;
  if (fx.joy) s.joy += fx.joy;
  if (fx.side) s.side = fx.side;
  if (fx.match) s.match = fx.match;
  if (fx.fee) s.fee = fx.fee;
  if (fx.out) s.out = 2;
  if (fx.gamble) { const cost = Math.min(fx.gamble, s.cash + s.invest); const win = r() < 0.2; const back = win ? cost * 2 : cost * 0.15; s.cash = Math.max(0, s.cash - cost) + back; notes.push(win ? `The coin doubled: $${Math.round(cost).toLocaleString('en-US')} became $${Math.round(back).toLocaleString('en-US')}. Lucky, not skill.` : `The coin crashed 85%. $${Math.round(cost).toLocaleString('en-US')} became $${Math.round(back).toLocaleString('en-US')}.`); }
  if (fx.layoff) { const lost = (s.pay * FR_TAKEHOME / 12) * fx.layoff; if (s.cash >= lost) s.cash -= lost; else { s.debt += lost - s.cash; s.cash = 0; notes.push('No cushion: the gap went on a card.'); } }
  // Two years pass, each with a real market year and real inflation.
  const H = s.history;
  for (let y = 0; y < 2; y++) {
    const idx = H?.sp500?.length ? Math.floor(r() * H.sp500.length) : -1;
    const mk = idx >= 0 ? H.sp500[idx] : 0.07;
    const cpi = idx >= 0 && H.cpi?.[idx] != null ? H.cpi[idx] : 0.03;
    const yearLabel = idx >= 0 ? (H.start || 1928) + idx : null;
    const take = s.pay * FR_TAKEHOME + s.side * 0.8;
    const matchAdd = s.match ? s.pay * s.match * 2 : 0;
    s.debt *= 1.22;
    let free = take - s.spend - (s.match ? s.pay * s.match : 0);
    if (s.debt > 0 && free > 0) { const p = Math.min(s.debt, free); s.debt -= p; free -= p; }
    const cushion = s.spend * 0.5;
    if (free > 0) { const toCash = Math.max(0, Math.min(free, cushion - s.cash)); s.cash += toCash; s.invest += free - toCash; } else { s.cash += free; if (s.cash < 0) { s.debt += -s.cash; s.cash = 0; } }
    s.invest += matchAdd;
    const ret = s.out > 0 ? 0.03 : mk - s.fee;
    s.invest *= 1 + ret;
    s.cash *= 1.01;
    s.pay *= (1 + Math.max(0, cpi)) * (1 + FR_RAISE);
    s.side *= 1 + Math.max(0, cpi);
    s.spend *= 1 + Math.max(0, cpi);
    s.out = Math.max(0, s.out - 1);
    s.age += 1;
    s.log.push({ age: s.age, year: yearLabel, mk, sat: s.out > 0 || (fx.out && y === 0) });
  }
  s.joy = Math.max(0, Math.min(100, s.joy - (s.spend < s.pay * FR_TAKEHOME * 0.6 ? 4 : 0)));
  if (s.joy <= 0) { s.spend *= 1.15; s.joy = 35; notes.push('Burnout: all work and no joy led to a spending spree.'); }
  s.step += 1;
  s.lastEvent = { id: ev.id, title: ev.title, choice: opt.label, notes, years: s.log.slice(-2) };
  const nw = s.cash + s.invest - s.debt;
  if (s.invest + s.cash - s.debt >= fiTarget(s)) { s.done = true; s.won = true; }
  else if (s.age >= FR_END_AGE) s.done = true;
  s.nw = nw;
  return s;
}
export function freedomScore(st) {
  const base = st.won ? 1000 + (FR_END_AGE - st.age) * 120 : Math.round(Math.max(0, st.invest + st.cash - st.debt) / fiTarget(st) * 900);
  return Math.max(0, Math.round(base + st.joy * 10 - (st.debt > 0 ? 200 : 0)));
}

// ---------- Side-hustle Tycoon: 12 months, reinvest or cash out ----------
// Made-up round numbers for a game, labeled as such in the UI.
export const TY_MONTHS = 12;
export const TY_SHOP = Object.freeze([
  { id: 'sign', icon: '🪧', title: 'Better sign', cost: 200, adds: 60 },
  { id: 'stand2', icon: '🍋', title: 'Second stand', cost: 700, adds: 180 },
  { id: 'cart', icon: '☕', title: 'Coffee cart', cost: 2000, adds: 520 },
  { id: 'web', icon: '🛒', title: 'Online shop', cost: 3500, adds: 900 },
  { id: 'truck', icon: '🚚', title: 'Food truck', cost: 7000, adds: 1900 },
  { id: 'insure', icon: '☂', title: 'Insurance', cost: 300, adds: 0, shield: true },
]);
export const TY_EVENTS = Object.freeze([
  { id: 'calm', text: 'A normal month.', mult: 1 },
  { id: 'rain', text: 'Rainy month: sales drop by half.', mult: 0.5 },
  { id: 'fest', text: 'Street festival: sales double!', mult: 2 },
  { id: 'break', text: 'Equipment breaks: $400 repair.', mult: 1, cost: 400, insurable: true },
  { id: 'viral', text: 'A post about you goes viral: +50% sales.', mult: 1.5 },
  { id: 'tax', text: 'Tax time: set aside 15% of this month\'s profit.', mult: 1, tax: 0.15 },
]);
export const tyStart = (seed = 1) => ({ seed, month: 0, cash: 500, base: 120, owned: [], paid: 0, log: [], done: false });
export const tyIncome = (st) => st.base + st.owned.reduce((a, id) => a + (TY_SHOP.find((x) => x.id === id)?.adds || 0), 0);
export const tyPayback = (item) => (item.adds ? Math.ceil(item.cost / item.adds) : null);
export function tyBuy(st, id) {
  const it = TY_SHOP.find((x) => x.id === id);
  const have = st.owned.filter((x) => x === id).length;
  if (!it || st.cash < it.cost || have >= (it.shield ? 1 : 3) || st.done) return st;
  return { ...st, cash: st.cash - it.cost, owned: [...st.owned, id] };
}
export function tyMonth(st, payYourself = 0) {
  if (st.done) return st;
  const r = seeded(hashStr(`ty-${st.seed}-${st.month}`));
  const ev = TY_EVENTS[Math.floor(r() * TY_EVENTS.length)];
  const gross = tyIncome(st) * ev.mult;
  let cost = ev.cost && !(ev.insurable && st.owned.includes('insure')) ? ev.cost : 0;
  const tax = ev.tax ? Math.round(Math.max(0, gross) * ev.tax) : 0;
  const pay = Math.min(Math.max(0, payYourself), st.cash + gross - cost - tax);
  const cash = st.cash + gross - cost - tax - pay;
  const month = st.month + 1;
  const log = [...st.log, { month, ev: ev.text, gross: Math.round(gross), cost: cost + tax, saved: ev.insurable && st.owned.includes('insure') && ev.cost ? ev.cost : 0 }];
  return { ...st, month, cash: Math.round(cash), paid: st.paid + pay, log, done: month >= TY_MONTHS, last: log[log.length - 1] };
}
export function tyWorth(st) { return Math.round(st.cash + st.paid + st.owned.reduce((a, id) => a + (TY_SHOP.find((x) => x.id === id)?.cost || 0) * 0.5, 0)); }
