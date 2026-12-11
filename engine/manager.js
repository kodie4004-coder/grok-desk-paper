// Nova, the in-app manager. Three layers, all pure so node tests cover them:
//   1. interpret(text, ctx): words -> one typed action { type, args }. Rule
//      based, in the browser, no API key. A model can replace this layer
//      later (see docs/MANAGER.md): it must return the same JSON, and the
//      same validate() runs on it, so a model can never reach past the list.
//   2. plan(action, ctx): action -> a preview card plus the exact store
//      changes ({ store, after }). Nothing is written here.
//   3. The app shows the preview, writes the stores only on Confirm, and keeps
//      the "before" values so Undo puts everything back.
// Real money is never in reach: there is no action that moves money, places
// an order or touches a wallet, and real-money words are hard-blocked.
import { cleanGoal, goalProgress, netWorth, priciestDebt } from './money.js';
import { TICKERS, cleanPortfolio, splitBuyIn, valuePortfolio, cleanTicker, seriesFor } from './portfolio.js';
import { normalizeBetSettings } from './bets.js';
import { cleanRule, cleanRules, ruleText } from './user-alerts.js';
import { cleanFollows, toggleBot, toggleCoin } from './follow.js';
import { futureValue } from './timemachine.js';
import { lifeIntent } from './lifepath.js';

export const MANAGER_NAME = 'Nova';
export const STORES = Object.freeze({
  goals: 'gd.goals', budgets: 'gd.budgets', plans: 'gd.plans', portfolios: 'gd.portfolios', alertRules: 'gd.alertRules',
  follows: 'gd.follow', bets: 'gd.bets', checkin: 'gd.checkin', tm: 'gd.tm', tickerWatch: 'gd.tickerWatch', hustles: 'gd.hustles',
});
export const HISTORY_KEY = 'gd.manager';
export const HISTORY_MAX = 30;
export const LIVE_LINE = 'I can\'t move real money, place real orders or touch a wallet. Questpenny is paper only and live trading is off in this build. What it would take is written down in docs/LIVE_READINESS.md.';

const round2 = (x) => Math.round(x * 100) / 100;
export const money = (x, sign = false) => {
  if (!Number.isFinite(x)) return '—';
  const s = Math.abs(x) >= 1000 ? Math.abs(x).toLocaleString('en-US', { maximumFractionDigits: 0 }) : Math.abs(x).toFixed(Math.abs(x) % 1 ? 2 : 0);
  return `${x < 0 ? '−' : sign && x > 0 ? '+' : ''}$${s}`;
};
const pct = (x, d = 0) => `${(x * 100).toFixed(d)}%`;
const day = (ms) => new Date(ms).toISOString().slice(0, 10);
const okId = (s) => typeof s === 'string' && /^[A-Za-z0-9:_.-]{1,64}$/.test(s);
const cleanName = (s, n = 32) => String(s || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

// ---------- small stores the manager owns ----------
export function cleanBudgets(list) {
  const out = [];
  for (const b of Array.isArray(list) ? list : []) {
    const cat = cleanName(b?.cat, 24).toLowerCase();
    const monthly = round2(Math.abs(Number(b?.monthly)) || 0);
    if (!cat || !(monthly > 0) || out.some((x) => x.cat === cat)) continue;
    const log = (Array.isArray(b.log) ? b.log : []).filter((e) => /^\d{4}-\d{2}-\d{2}$/.test(e?.d) && Number(e.amt) > 0).map((e) => ({ d: e.d, amt: round2(Number(e.amt)) })).slice(-200);
    out.push({ id: okId(b.id) ? b.id : `b-${cat.replace(/[^a-z0-9]/g, '')}`.slice(0, 40), cat, monthly, log });
  }
  return out.slice(0, 24);
}
export function budgetMonth(b, now = Date.now()) {
  const m = day(now).slice(0, 7);
  const spent = round2(b.log.filter((e) => e.d.startsWith(m)).reduce((a, e) => a + e.amt, 0));
  return { spent, left: round2(b.monthly - spent), pct: b.monthly > 0 ? spent / b.monthly : 0, over: spent > b.monthly };
}
export function cleanPlans(list) {
  const out = [];
  for (const p of Array.isArray(list) ? list : []) {
    const amount = round2(Math.abs(Number(p?.amount)) || 0);
    if (!(amount > 0)) continue;
    out.push({ id: okId(p.id) ? p.id : `p${out.length}`, amount, every: p.every === 'week' ? 'week' : 'month', goalId: okId(p.goalId) ? p.goalId : null, start: /^\d{4}-\d{2}-\d{2}$/.test(p.start) ? p.start : null });
  }
  return out.slice(0, 12);
}
// Side income by source ("earned $120 from DoorDash"). Typed in by the user.
export function cleanHustles(list) {
  const out = [];
  for (const h of Array.isArray(list) ? list : []) {
    const src = cleanName(h?.src, 24);
    if (!src || out.some((x) => x.src.toLowerCase() === src.toLowerCase())) continue;
    const log = (Array.isArray(h.log) ? h.log : []).filter((e) => /^\d{4}-\d{2}-\d{2}$/.test(e?.d) && Number(e.amt) > 0).map((e) => ({ d: e.d, amt: round2(Number(e.amt)) })).slice(-300);
    out.push({ src, log });
  }
  return out.slice(0, 20);
}
export function hustleTotals(h, now = Date.now()) {
  const m = day(now).slice(0, 7); const y = m.slice(0, 4);
  return { src: h.src, month: round2(h.log.filter((e) => e.d.startsWith(m)).reduce((a, e) => a + e.amt, 0)), year: round2(h.log.filter((e) => e.d.startsWith(y)).reduce((a, e) => a + e.amt, 0)) };
}
export const monthlyOf = (p) => (p.every === 'week' ? (p.amount * 52) / 12 : p.amount);
export function cleanCheckin(c) {
  if (!c || typeof c !== 'object') return null;
  const d = Number(c.day); const h = Number(c.hour);
  return { day: Number.isInteger(d) && d >= 0 && d <= 6 ? d : 0, hour: Number.isInteger(h) && h >= 0 && h <= 23 ? h : 18, on: c.on !== false };
}
export function cleanTickerWatch(list) {
  return [...new Set((Array.isArray(list) ? list : []).map(cleanTicker).filter(Boolean))].slice(0, 20);
}
const hourText = (h) => `${((h + 11) % 12) + 1}${h < 12 ? 'am' : 'pm'}`;
export const checkinText = (c) => `Every ${DAYS[c.day][0].toUpperCase()}${DAYS[c.day].slice(1)} at ${hourText(c.hour)}`;

// Next check-in at or after now (local clock of the device).
export function nextCheckin(c, now = Date.now()) {
  if (!c?.on) return null;
  const d = new Date(now);
  const t = new Date(d.getFullYear(), d.getMonth(), d.getDate(), c.hour, 0, 0, 0);
  let add = (c.day - t.getDay() + 7) % 7;
  if (add === 0 && t.getTime() < now - 3600e3) add = 7;
  t.setDate(t.getDate() + add);
  return t.getTime();
}
// A calendar file for the weekly check-in, so the reminder lives in the
// user's own calendar app too. No account, no server.
export function checkinIcs(c, now = Date.now()) {
  const first = new Date(nextCheckin({ ...c, on: true }, now));
  const p = (n) => String(n).padStart(2, '0');
  const local = `${first.getFullYear()}${p(first.getMonth() + 1)}${p(first.getDate())}T${p(first.getHours())}0000`;
  const stamp = new Date(now).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const by = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'][c.day];
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Questpenny//Nova check-in//EN', 'BEGIN:VEVENT', `UID:gd-checkin-${by}-${c.hour}@grokdesk`, `DTSTAMP:${stamp}`, `DTSTART:${local}`, 'DURATION:PT15M', `RRULE:FREQ=WEEKLY;BYDAY=${by}`, 'SUMMARY:Weekly money check-in (Questpenny)', 'DESCRIPTION:Open Questpenny and ask Nova for your plan. Paper only.', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
}

// ---------- parsing helpers ----------
export function parseAmount(text) {
  const m = String(text).replace(/,/g, '').match(/\$\s?(\d+(?:\.\d+)?)\s?(k|m)?\b|\b(\d+(?:\.\d+)?)\s?(k|m)?\s?(?:dollars|bucks|usd)\b|\b(\d+(?:\.\d+)?)\s?(k)\b/i);
  if (!m) return null;
  const n = Number(m[1] ?? m[3] ?? m[5]);
  const mult = (m[2] || m[4] || m[6] || '').toLowerCase();
  return n * (mult === 'k' ? 1e3 : mult === 'm' ? 1e6 : 1);
}
const bareNumbers = (text) => (String(text).replace(/,/g, '').match(/\d+(?:\.\d+)?/g) || []).map(Number);
function parseEvery(text) {
  if (/\b(a|per|each|every|\/)\s?(week|wk)\b|\bweekly\b/i.test(text)) return 'week';
  if (/\b(a|per|each|every|\/)\s?(month|mo)\b|\bmonthly\b/i.test(text)) return 'month';
  return null;
}
export function parseDeadline(text, now = Date.now()) {
  const t = String(text).toLowerCase();
  const m = t.match(/\bby\s+(?:the\s+end\s+of\s+)?([a-z]{3,9})\.?\s*(\d{4})?\b/);
  if (m) {
    const mi = MONTHS.indexOf(m[1].slice(0, 3));
    if (mi >= 0) {
      const d = new Date(now);
      let y = m[2] ? Number(m[2]) : d.getFullYear();
      if (!m[2] && mi < d.getMonth()) y += 1;
      return new Date(Date.UTC(y, mi + 1, 0)).toISOString().slice(0, 10);
    }
  }
  const y = t.match(/\bby\s+(20\d{2})\b/);
  if (y) return `${y[1]}-12-31`;
  const n = t.match(/\bin\s+(\d{1,2})\s+(month|year)s?\b/);
  if (n) { const d = new Date(now); if (n[2] === 'month') d.setMonth(d.getMonth() + Number(n[1])); else d.setFullYear(d.getFullYear() + Number(n[1])); return day(d.getTime()); }
  return null;
}
export function monthsUntil(iso, now = Date.now()) {
  const a = new Date(now); const b = new Date(`${iso}T12:00:00Z`);
  return Math.max(1, (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + (b.getUTCMonth() - a.getUTCMonth()));
}
function findGoal(text, goals = []) {
  const t = String(text).toLowerCase();
  let best = null; let score = 0;
  for (const g of goals) {
    const words = g.name.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2);
    const s = words.filter((w) => t.includes(w)).length;
    if (s > score) { best = g; score = s; }
  }
  return best;
}
function tickersIn(text) {
  const up = ` ${String(text).toUpperCase().replace(/[^A-Z0-9.%\s]/g, ' ')} `;
  return TICKERS.filter((x) => new RegExp(`\\s${x.t.replace('.', '\\.')}\\s`).test(up)).map((x) => x.t);
}
// "60% VTI 40% BND", "VTI 60 BND 40", "60/40", presets.
export const PRESETS = Object.freeze({
  'three-fund': { name: 'Three-fund', picks: [{ t: 'VTI', w: 60 }, { t: 'VXUS', w: 30 }, { t: 'BND', w: 10 }] },
  '60/40': { name: '60/40', picks: [{ t: 'VTI', w: 60 }, { t: 'BND', w: 40 }] },
  's&p 500': { name: 'S&P 500', picks: [{ t: 'VOO', w: 100 }] },
  'total world': { name: 'Total world', picks: [{ t: 'VT', w: 100 }] },
  dividend: { name: 'Dividend', picks: [{ t: 'SCHD', w: 70 }, { t: 'BND', w: 30 }] },
});
export function parseWeights(text) {
  const t = String(text).toLowerCase();
  if (/three[- ]?fund|3[- ]fund|boglehead/.test(t)) return { preset: 'three-fund', ...PRESETS['three-fund'] };
  if (/\bdividend/.test(t) && !tickersIn(text).length) return { preset: 'dividend', ...PRESETS.dividend };
  if (/total world/.test(t)) return { preset: 'total world', ...PRESETS['total world'] };
  if (/s&p|sp ?500/.test(t) && !tickersIn(text).length) return { preset: 's&p 500', ...PRESETS['s&p 500'] };
  const ts = tickersIn(text);
  const up = String(text).toUpperCase();
  const picks = [];
  for (const tk of ts) {
    const m = up.match(new RegExp(`(\\d{1,3})\\s?%?\\s*(?:IN\\s+|OF\\s+)?${tk}\\b`)) || up.match(new RegExp(`\\b${tk}\\s*(?:AT\\s+)?(\\d{1,3})\\s?%`)) || up.match(new RegExp(`\\b${tk}\\s+(\\d{1,3})\\b(?!\\s*(?:K|DOLLARS))`));
    picks.push({ t: tk, w: m ? Number(m[1]) : null });
  }
  if (!picks.length && /\b60\s?\/\s?40\b/.test(t)) return { preset: '60/40', ...PRESETS['60/40'] };
  if (!picks.length) return null;
  const given = picks.filter((p) => p.w != null).reduce((a, p) => a + p.w, 0);
  const blank = picks.filter((p) => p.w == null);
  for (const p of blank) p.w = Math.max(0, (100 - Math.min(100, given)) / blank.length) || Math.floor(100 / picks.length);
  return { preset: null, name: '', picks };
}
const COINS = { btc: 'BTC', bitcoin: 'BTC', eth: 'ETH', ether: 'ETH', ethereum: 'ETH', sol: 'SOL', solana: 'SOL' };

// Words that ask for real money. Checked before anything else.
const REAL_MONEY = /\b(real|actual|live)\s+(money|cash|dollars|trades?|orders?|bets?|account)\b|\b(deposit|withdraw|withdrawal|wire|ach|venmo|zelle|cash ?app|paypal)\b|\btransfer\b.*\b(money|funds|\$)|\bsend\s+(money|\$|funds)|\b(link|connect)\s+(my\s+)?(bank|card|brokerage|wallet|account|coinbase|robinhood|kalshi|phantom|metamask|schwab|fidelity|webull)\b|\bwallet\b|\bseed phrase\b|\bprivate key\b|\b(go|turn|switch)\s+(on\s+)?live\b|\benable\s+live\b|\blive\s+(mode|execution|trading)\b|\bfor real\b|\bmargin\b|\bleverage\b|\btransfer\b|\b(to|from|into) my (bank|checking|savings account|brokerage)\b|\breal\s+(btc|eth|sol|bitcoin|crypto|stocks?|shares?)\b|\b(buy|sell|short)\s+(some\s+|\d+\s+)?(shares?|stocks?|btc|bitcoin|eth|ether|sol|solana|crypto|coins?)\b|\bplace (an? )?(order|trade)\b/i;

// ---------- the action list (the only things Nova can do) ----------
export const ACTIONS = Object.freeze({
  'goal.create': { kind: 'change', label: 'Create a goal', args: { name: 'string', target: 'number>0', source: 'cash|investments|networth|debtfree|manual', by: 'YYYY-MM-DD?' } },
  'goal.update': { kind: 'change', label: 'Change a goal', args: { id: 'goal id', target: 'number?', add: 'number?', remove: 'bool?' } },
  'budget.set': { kind: 'change', label: 'Set a monthly budget', args: { cat: 'string', monthly: 'number>0' } },
  'budget.spend': { kind: 'change', label: 'Log spending', args: { cat: 'string', amt: 'number>0' } },
  'income.log': { kind: 'change', label: 'Log side income', args: { src: 'string', amt: 'number>0' } },
  'plan.save': { kind: 'change', label: 'Savings plan', args: { amount: 'number>0', every: 'week|month', goalId: 'goal id?' } },
  'portfolio.create': { kind: 'change', label: 'Build a paper portfolio', args: { name: 'string', total: 'number>0', picks: '[{t, w}]' } },
  'portfolio.rebalance': { kind: 'change', label: 'Rebalance a paper portfolio', args: { id: 'portfolio id', picks: '[{t, w}]?' } },
  'watch.add': { kind: 'change', label: 'Watch a ticker', args: { t: 'ticker' } },
  'alert.price': { kind: 'change', label: 'Price alert', args: { target: 'BTC|ETH|SOL', op: 'above|below', level: 'number>0' } },
  'alert.recap': { kind: 'change', label: 'Daily recap alert', args: { hour: '0-23' } },
  'follow.bot': { kind: 'change', label: 'Follow a paper bot', args: { id: 'bot id', on: 'bool' } },
  'follow.coin': { kind: 'change', label: 'Follow a coin pick', args: { ca: 'address', symbol: 'string', on: 'bool' } },
  'desk.buyin': { kind: 'change', label: 'Buy-in sim', args: { amount: 'number' } },
  'desk.limits': { kind: 'change', label: 'Desk limits', args: { dailyLossCap: 'number|null?', maxOpen: 'number|null?', killSwitch: 'bool?', pause: 'bot id?', resume: 'bot id?' } },
  'checkin.set': { kind: 'change', label: 'Weekly check-in', args: { day: '0-6', hour: '0-23' } },
  'tm.run': { kind: 'change', label: 'Run the Time Machine', args: { start: 'number?', monthly: 'number?', years: 'number?' } },
  'fit.open': { kind: 'nav', label: 'Fit quiz', args: {} },
  'draft.open': { kind: 'nav', label: 'Draft a paper bet', args: {} },
  'nav.open': { kind: 'nav', label: 'Open a page', args: { tab: 'tab id' } },
  'market.open': { kind: 'nav', label: "Today's market and stock ideas", args: {} },
  'lifepath.open': { kind: 'nav', label: 'Life path and local jobs', args: { location: 'city, state or ZIP', title: 'job or field' } },
  'brief.today': { kind: 'view', label: 'Plan for today', args: {} },
  'summary.show': { kind: 'view', label: 'Net worth and progress', args: {} },
  'explain.number': { kind: 'view', label: 'Explain a number', args: { topic: 'topic id' } },
  'undo.last': { kind: 'undo', label: 'Undo', args: {} },
  'help.show': { kind: 'view', label: 'What I can do', args: {} },
  'blocked.real': { kind: 'blocked', label: 'Real money', args: {} },
});
// JSON-schema-ish list for a model to fill later. Kept beside the rules so the
// two never drift.
export const INTENT_SCHEMA = Object.freeze(Object.entries(ACTIONS).map(([type, a]) => ({ type, kind: a.kind, label: a.label, args: a.args })));

const NAV = { games: ['games', 'arcade', 'a game', 'take a break'], challenges: ['challenges?', 'savings challenges?', '52[- ]week'], lifepath: ['life path', 'career path'], rates: ['rate', 'rates', 'savings rate', 'cd', 't-bill', 'treasury'], portfolios: ['portfolios'], time: ['time machine'], avenues: ['avenues', 'ways to grow'], office: ['office', 'ai desk'], ladder: ['ladder'], bets: ['bets'], learn: ['learn', 'lessons'], trust: ['trust', 'how it works'], status: ['data status', 'status'] };

export function help() {
  return [
    ['Goals', 'save $5,000 for an emergency fund by June'],
    ['Plans', 'save $50 a week toward vacation'],
    ['Budgets', 'budget $400 a month for groceries · spent $45 on groceries'],
    ['Side income', 'earned $120 from DoorDash'],
    ['Portfolios', 'build a three-fund portfolio with $1,000 · rebalance my portfolio'],
    ['Alerts', 'alert me when BTC is above 100k · watch VOO'],
    ['Follow', 'follow mom-settle'],
    ['Desk', 'set buy-in to $5 · daily loss limit $20 · pause flip'],
    ['Time Machine', 'what if I invest $200 a month for 30 years'],
    ['Check-in', 'weekly check-in Sunday 6pm'],
    ['Explain', 'explain net worth · explain break-even · how am I doing'],
    ['Life path', 'find a job in Tampa, FL · what career fits me'],
    ['Market', "today's market · stock ideas · what stocks should I buy"],
    ['Play', 'open the games · show savings challenges'],
  ];
}

// "Stock ideas" asks open the Today's picks view. Navigation only; Nova never places trades.
const MARKET_ASK = /\b(what|which|any|some|good)\s+(\w+\s+)?(stocks?|shares|equities)\b.*\b(buy|invest|pick|watch|look|research|consider|good)|\b(stock (ideas?|picks?|tips?|brief)|today'?s picks)\b|\b(today'?s|the|stock)\s+(stock\s+)?market\b(?!\s+(crash|history))|\bmarket (brief|today|pulse|update|mood|snapshot)\b|\b(stocks?|picks?) (to|for) (buy|watch|research)\b|\bhow'?s the market\b/;

// Words -> one action. ctx gives names to match against (goals, bots, coins).
export function interpret(text, ctx = {}) {
  const raw = String(text || '').trim().slice(0, 300);
  const t = raw.toLowerCase();
  const now = ctx.now ?? Date.now();
  const A = (type, args = {}, confidence = 0.8) => ({ type, args, confidence, text: raw });
  if (!t) return A('help.show', {}, 1);
  if (REAL_MONEY.test(t)) return A('blocked.real', {}, 1);
  if (/^(undo|take (that|it) back|revert)\b/.test(t)) return A('undo.last', {}, 1);
  if (/^(help|\?|what can you do|commands)/.test(t)) return A('help.show', {}, 1);
  { const li = lifeIntent(t); if (li) return A('lifepath.open', { location: li.location, title: li.title }, 0.9); }
  if (MARKET_ASK.test(t) && !/^(explain|teach|define|what is (a|the) stock market)/.test(t)) return A('market.open', {}, 0.9);
  if (/^how (do|can|should) i (start |begin )?(sav|build (up )?savings)|^help me (start )?sav/.test(t)) return A('nav.open', { tab: 'challenges' }, 0.85);
  if (/\b(play|open|start) (a |some )?(money )?games?\b|\bi'?m bored\b/.test(t)) return A('nav.open', { tab: 'games' }, 0.85);
  if (/plan for today|today'?s plan|briefing|brief me|morning|what should i do( today)?|daily plan/.test(t)) return A('brief.today', {}, 0.95);
  if (/^(explain|what('?s| is| does)|why|how (is|does|do you)|where does|source)/.test(t) && !/\b(goal|budget|alert|follow|portfolio)\b.*\$/.test(t)) {
    const topic = explainTopic(t);
    if (topic) return A('explain.number', { topic }, 0.9);
  }
  if (/how am i doing|my progress|net worth|summary|summari[sz]e|overview|where do i stand/.test(t)) return A('summary.show', {}, 0.9);
  if (/check-?in|money review|weekly review/.test(t)) {
    const d = DAYS.findIndex((x) => t.includes(x) || t.includes(x.slice(0, 3) + ' '));
    const hm = t.match(/\b(\d{1,2})(?::\d{2})?\s?(am|pm)\b/);
    let hour = hm ? (Number(hm[1]) % 12) + (hm[2] === 'pm' ? 12 : 0) : 18;
    if (/morning/.test(t) && !hm) hour = 9;
    return A('checkin.set', { day: d >= 0 ? d : 0, hour }, 0.9);
  }
  if (/draft|practice (call|bet)|paper (call|bet)|bet idea|make a (paper )?bet/.test(t)) return A('draft.open', {}, 0.9);
  if (/fit quiz|which (avenue|option)s? fit|what fits me|quiz/.test(t)) return A('fit.open', {}, 0.9);
  if (/time machine|what if i (invest|save|put)|if i invest|compound/.test(t)) {
    const amt = parseAmount(raw);
    const yrs = t.match(/(\d{1,2})\s?(years|yrs|yr|year)/);
    const every = parseEvery(t);
    const args = { years: yrs ? Number(yrs[1]) : null };
    if (amt != null) { if (every) args.monthly = every === 'week' ? round2((amt * 52) / 12) : amt; else args.start = amt; }
    return A('tm.run', args, 0.85);
  }
  if (/\b(un)?follow(ing)?\b/.test(t) && !/\bfollow(ing)? (feed|tab)\b/.test(t)) {
    const on = !/\bunfollow|stop following\b/.test(t);
    const bot = (ctx.bots || []).filter((b) => t.includes(String(b).toLowerCase())).sort((a, b) => b.length - a.length)[0];
    if (bot) return A('follow.bot', { id: bot, on }, 0.9);
    const coin = (ctx.coins || []).find((c) => c.symbol && new RegExp(`\\$?\\b${c.symbol.toLowerCase().replace(/[^a-z0-9]/g, '')}\\b`).test(t));
    if (coin) return A('follow.coin', { ca: coin.ca, symbol: coin.symbol, on }, 0.85);
    return A('follow.bot', { id: null, on }, 0.4);
  }
  if (/\b(alert|notify|ping|tell me|let me know)\b/.test(t)) {
    if (/recap|summary|daily/.test(t)) { const hm = t.match(/\b(\d{1,2})\s?(am|pm)\b/); return A('alert.recap', { hour: hm ? (Number(hm[1]) % 12) + (hm[2] === 'pm' ? 12 : 0) : 21 }, 0.85); }
    const coin = Object.keys(COINS).find((k) => new RegExp(`\\b${k}\\b`).test(t));
    const op = /\b(below|under|drops?|falls?|less than|dips?)\b/.test(t) ? 'below' : 'above';
    const lvl = parseAmount(raw) ?? bareNumbers(raw).filter((n) => n > 0).pop() ?? null;
    if (coin) return A('alert.price', { target: COINS[coin], op, level: lvl }, lvl ? 0.9 : 0.5);
    const tk = tickersIn(raw)[0];
    if (tk) return A('watch.add', { t: tk }, 0.7);
    return A('alert.price', { target: null, op, level: lvl }, 0.3);
  }
  if (/\bwatch(list)?\b/.test(t)) { const tk = tickersIn(raw)[0]; if (tk) return A('watch.add', { t: tk }, 0.9); }
  if (/rebalanc/.test(t)) {
    const p = (ctx.portfolios || []).find((x) => t.includes(x.name.toLowerCase())) || (ctx.portfolios || [])[0] || null;
    const w = parseWeights(raw);
    return A('portfolio.rebalance', { id: p?.id || null, picks: w?.picks || null }, p ? 0.85 : 0.4);
  }
  if (/portfolio|basket|three[- ]fund|3[- ]fund|boglehead/.test(t) || (/\b(build|make|start|create)\b/.test(t) && tickersIn(raw).length)) {
    const w = parseWeights(raw);
    const total = parseAmount(raw) ?? 1000;
    const nm = raw.match(/\b(?:called|named)\s+["']?([^"']{2,40})["']?$/i);
    return A('portfolio.create', { name: nm ? nm[1] : (w?.name || ''), total, picks: w?.picks || null }, w ? 0.85 : 0.4);
  }
  if (/kill ?switch/.test(t)) return A('desk.limits', { killSwitch: !/\boff|disable|stop the kill/.test(t) }, 0.9);
  if (/\b(pause|resume|unpause|restart)\b/.test(t)) {
    const bot = (ctx.bots || []).filter((b) => t.includes(String(b).toLowerCase())).sort((a, b) => b.length - a.length)[0] || null;
    return A('desk.limits', /\b(resume|unpause|restart)\b/.test(t) ? { resume: bot } : { pause: bot }, bot ? 0.9 : 0.4);
  }
  if (/loss (limit|cap)|max(imum)? (daily )?loss|stop at/.test(t)) {
    const n = /\b(off|none|remove|clear|no limit)\b/.test(t) ? null : parseAmount(raw) ?? bareNumbers(raw)[0] ?? null;
    return A('desk.limits', { dailyLossCap: n }, 0.9);
  }
  if (/max(imum)? open|open (lines|bets) (limit|cap)/.test(t)) {
    const n = /\b(off|none|remove|clear)\b/.test(t) ? null : bareNumbers(raw)[0] ?? null;
    return A('desk.limits', { maxOpen: n }, 0.85);
  }
  if (/buy-?in|stake|bet size|bet amount/.test(t)) return A('desk.buyin', { amount: parseAmount(raw) ?? bareNumbers(raw)[0] ?? null }, 0.9);
  if (/\bbudget\b/.test(t)) {
    const amt = parseAmount(raw) ?? bareNumbers(raw)[0] ?? null;
    const c = t.match(/\b(?:for|on)\s+([a-z][a-z &-]{1,22}?)(?:\s+(?:a|per|each|every)\s+(?:month|week)|\s*$|\s+budget)/) || t.match(/budget\s+(?:of\s+)?\$?[\d,.]+k?\s+(?:for\s+)?([a-z][a-z &-]{1,22})/) || t.match(/([a-z][a-z &-]{1,22}?)\s+budget/);
    let monthly = amt;
    if (amt && parseEvery(t) === 'week') monthly = round2((amt * 52) / 12);
    return A('budget.set', { cat: c ? c[1].trim() : null, monthly }, amt && c ? 0.9 : 0.5);
  }
  if (/\b(earned|made|got paid|income|tips?)\b/.test(t) && parseAmount(raw) != null) {
    const c = raw.match(/\b(?:from|on|at|with|doing|in)\s+([A-Za-z0-9][\w &'.-]{1,22}?)(?:\s+(?:today|yesterday|this week))?\s*$/i) || raw.match(/\$\s?[\d,.]+k?\s+([A-Za-z][\w &'.-]{1,22}?)(?:\s+(?:today|yesterday|this week))?\s*$/i);
    return A('income.log', { src: c ? c[1].trim() : null, amt: parseAmount(raw) }, c ? 0.85 : 0.5);
  }
  if (/\b(spent|paid|bought|spend)\b/.test(t) && parseAmount(raw) != null) {
    const c = t.match(/\b(?:on|for)\s+([a-z][a-z &-]{1,22})/);
    return A('budget.spend', { cat: c ? c[1].trim() : null, amt: parseAmount(raw) }, c ? 0.85 : 0.5);
  }
  const every = parseEvery(t);
  if (every && /\b(save|put|set aside|stash|invest|contribute)\b/.test(t) && parseAmount(raw) != null) {
    const g = findGoal(t, ctx.goals || []);
    return A('plan.save', { amount: parseAmount(raw), every, goalId: g?.id || null }, 0.85);
  }
  if (/\b(add|put|deposit(ed)? into|moved?)\b.*\bto\b|\bset\b.*\bgoal\b.*\bto\b|\b(delete|remove)\b.*\bgoal\b|\bgoal\b.*\b(delete|remove)\b/.test(t)) {
    const g = findGoal(t, ctx.goals || []);
    if (g) {
      if (/\b(delete|remove)\b/.test(t)) return A('goal.update', { id: g.id, remove: true }, 0.85);
      if (/\bset\b|\bchange\b|\btarget\b/.test(t)) return A('goal.update', { id: g.id, target: parseAmount(raw) ?? bareNumbers(raw)[0] }, 0.85);
      return A('goal.update', { id: g.id, add: parseAmount(raw) ?? bareNumbers(raw)[0] }, 0.85);
    }
  }
  if (/\bgoal\b|\bsave (up )?(\$|\d|for\b)|\bsaving (up )?for\b|\bpay off\b|\bdebt[- ]free\b|\bemergency fund\b/.test(t)) {
    const target = parseAmount(raw) ?? bareNumbers(raw).find((n) => n >= 10) ?? null;
    let source = 'manual';
    if (/emergency|rainy day|cash cushion/.test(t)) source = 'cash';
    else if (/pay off|debt[- ]free|debt/.test(t)) source = 'debtfree';
    else if (/net worth/.test(t)) source = 'networth';
    else if (/invest(ed|ments)?\b/.test(t) && !/\bfor\b/.test(t)) source = 'investments';
    const nm = t.match(/\bfor\s+(?:a|an|my|the)?\s*([a-z][a-z' -]{1,30}?)(?=\s+(?:by|in\s+\d|\$?\d)|\s*$)/) || t.match(/\b(?:goal|called|named)\s*(?:of|for|:)?\s*(?:a|an|my)?\s*([a-z][a-z' -]{1,30}?)(?:\s+(?:of|for|by|at|to)\b|\s*\$|\s*$)/);
    const name = source === 'cash' && /emergency/.test(t) ? 'Emergency fund' : source === 'debtfree' ? 'Debt free' : nm ? nm[1].replace(/\b(goal|of|to)\b/g, '').trim() : '';
    return A('goal.create', { name: name ? name[0].toUpperCase() + name.slice(1) : 'New goal', target: source === 'debtfree' && !target ? 1 : target, source, by: parseDeadline(t, now) }, target || source === 'debtfree' ? 0.85 : 0.5);
  }
  for (const [tab, words] of Object.entries(NAV)) if (words.some((w) => new RegExp(`\\b${w}\\b`).test(t)) && /\b(open|show|go|take me|see|play|start|let me|want)\b/.test(t)) return A('nav.open', { tab }, 0.8);
  return A('help.show', { unknown: raw }, 0.2);
}

// ---------- model path (optional) ----------
// A model only ever proposes one of ACTIONS. Its output goes through
// sanitizeArgs (declared keys only, typed, ids must exist), the real-money
// block runs on the user's own words again, and plan() + Confirm still apply.
export const isRealMoney = (text) => REAL_MONEY.test(String(text || ''));
const finite = (x, lo = -Infinity, hi = Infinity) => { const n = Number(x); return Number.isFinite(n) && n >= lo && n <= hi ? n : null; };
const str = (x, n = 40) => (typeof x === 'string' && x.trim() ? cleanName(x, n) : null);
const bool = (x) => (typeof x === 'boolean' ? x : x === 'true' ? true : x === 'false' ? false : null);
const oneOf = (x, list) => (list.includes(x) ? x : null);
const NAV_LABEL = { games: 'the games', challenges: 'savings challenges', lifepath: 'your life path' };
const NAV_TABS = Object.freeze(['games', 'challenges', 'lifepath', 'rates', 'portfolios', 'time', 'avenues', 'office', 'ladder', 'bets', 'learn', 'trust', 'status', 'hub', 'grow']);
function picksOf(x) {
  if (!Array.isArray(x)) return null;
  const out = x.slice(0, 12).map((p) => ({ t: cleanTicker(p?.t), w: finite(p?.w, 0, 100) })).filter((p) => p.t && p.w != null);
  return out.length ? out : null;
}
export function sanitizeArgs(type, args, ctx = {}) {
  const a = args && typeof args === 'object' && !Array.isArray(args) ? args : {};
  const goalId = (id) => ((ctx.goals || []).some((g) => g.id === id) ? id : null);
  const out = {};
  const put = (k, v) => { if (v !== null && v !== undefined) out[k] = v; };
  switch (type) {
    case 'goal.create': put('name', str(a.name, 32)); put('target', finite(a.target, 0.01, 1e9)); put('source', oneOf(a.source, ['cash', 'investments', 'networth', 'debtfree', 'manual']) || 'manual'); put('by', /^\d{4}-\d{2}-\d{2}$/.test(a.by || '') ? a.by : null); break;
    case 'goal.update': { const g = goalId(a.id) || (ctx.goals || []).find((x) => str(a.name, 40) && x.name.toLowerCase() === str(a.name, 40).toLowerCase())?.id; if (!g) return null; out.id = g; } put('target', finite(a.target, 0.01, 1e9)); put('add', finite(a.add, 0.01, 1e9)); if (bool(a.remove)) out.remove = true; break;
    case 'budget.set': put('cat', str(a.cat, 24)); put('monthly', finite(a.monthly, 0.01, 1e7)); break;
    case 'budget.spend': put('cat', str(a.cat, 24)); put('amt', finite(a.amt, 0.01, 1e7)); break;
    case 'income.log': put('src', str(a.src, 24)); put('amt', finite(a.amt, 0.01, 1e7)); break;
    case 'plan.save': put('amount', finite(a.amount, 0.01, 1e7)); put('every', oneOf(a.every, ['week', 'month']) || 'month'); put('goalId', goalId(a.goalId)); break;
    case 'portfolio.create': put('name', str(a.name, 40) || ''); put('total', finite(a.total, 1, 1e8) ?? 1000); put('picks', picksOf(a.picks)); break;
    case 'portfolio.rebalance': put('id', (ctx.portfolios || []).some((p) => p.id === a.id) ? a.id : (ctx.portfolios || [])[0]?.id ?? null); put('picks', picksOf(a.picks)); break;
    case 'watch.add': put('t', cleanTicker(a.t) || null); break;
    case 'alert.price': put('target', oneOf(String(a.target || '').toUpperCase(), ['BTC', 'ETH', 'SOL'])); put('op', oneOf(a.op, ['above', 'below']) || 'above'); put('level', finite(a.level, 1e-9, 1e9)); break;
    case 'alert.recap': put('hour', finite(a.hour, 0, 23) != null ? Math.round(a.hour) : 21); break;
    case 'follow.bot': put('id', (ctx.bots || []).includes(a.id) ? a.id : null); out.on = bool(a.on) !== false; if (!('id' in out)) out.id = null; break;
    case 'follow.coin': { const c = (ctx.coins || []).find((x) => x.ca === a.ca || (a.symbol && x.symbol?.toLowerCase() === String(a.symbol).replace(/^\$/, '').toLowerCase())); if (!c) return null; out.ca = c.ca; out.symbol = c.symbol; out.on = bool(a.on) !== false; break; }
    case 'desk.buyin': put('amount', finite(a.amount, 0.01, 1e6)); break;
    case 'desk.limits': {
      if ('killSwitch' in a && bool(a.killSwitch) != null) out.killSwitch = bool(a.killSwitch);
      if ('dailyLossCap' in a) out.dailyLossCap = a.dailyLossCap === null ? null : finite(a.dailyLossCap, 0.01, 1e6);
      if ('maxOpen' in a) out.maxOpen = a.maxOpen === null ? null : finite(a.maxOpen, 1, 1e4);
      if ('pause' in a) out.pause = (ctx.bots || []).includes(a.pause) ? a.pause : null;
      else if ('resume' in a) out.resume = (ctx.bots || []).includes(a.resume) ? a.resume : null;
      if (!Object.keys(out).length) return null;
      break;
    }
    case 'checkin.set': put('day', finite(a.day, 0, 6) != null ? Math.round(a.day) : 0); put('hour', finite(a.hour, 0, 23) != null ? Math.round(a.hour) : 18); break;
    case 'tm.run': put('start', finite(a.start, 0, 1e8)); put('monthly', finite(a.monthly, 0, 1e7)); put('years', finite(a.years, 1, 50)); break;
    case 'nav.open': { const t = oneOf(a.tab, NAV_TABS); if (!t) return null; out.tab = t; break; }
    case 'market.open': break;
    case 'lifepath.open': put('location', str(a.location, 60) || ''); put('title', str(a.title, 60) || ''); break;
    case 'explain.number': { const t = oneOf(a.topic, Object.keys(EXPLAIN)); if (!t) return null; out.topic = t; break; }
    default: break;
  }
  return out;
}
// json: what the model returned. text: the user's own words (never the model's).
export function fromModel(json, ctx = {}, text = json?.text) {
  const words = String(text || '').slice(0, 300);
  if (isRealMoney(words)) return { type: 'blocked.real', args: {}, confidence: 1, text: words, via: 'model' };
  if (!json || typeof json !== 'object' || !ACTIONS[json.type]) return { type: 'help.show', args: { unknown: words || 'model output' }, confidence: 0, text: words, via: 'model' };
  if (json.type === 'undo.last') return { type: 'undo.last', args: {}, confidence: 1, text: words, via: 'model' };
  const args = sanitizeArgs(json.type, json.args, ctx);
  if (args === null) return { type: 'help.show', args: { unknown: words }, confidence: 0, text: words, via: 'model' };
  return { type: json.type, args, confidence: Math.max(0, Math.min(1, Number(json.confidence) || 0.5)), text: words, via: 'model' };
}
// What the model may see: names and ids to fill slots. No balances, no amounts.
export function modelHints(ctx = {}) {
  return {
    goals: (ctx.goals || []).slice(0, 20).map((g) => ({ id: g.id, name: g.name })),
    portfolios: (ctx.portfolios || []).slice(0, 10).map((p) => ({ id: p.id, name: p.name })),
    budgets: cleanBudgets(ctx.budgets).map((b) => b.cat),
    bots: (ctx.bots || []).slice(0, 60),
    coins: (ctx.coins || []).slice(0, 20).map((c) => c.symbol),
    tickers: TICKERS.map((x) => x.t),
    today: day(ctx.now ?? Date.now()),
  };
}

// ---------- explain ----------
export const EXPLAIN = Object.freeze({
  networth: { words: ['net worth', 'networth', 'worth'], title: 'Net worth' },
  breakeven: { words: ['break-even', 'break even', 'breakeven'], title: 'Break-even' },
  kalshifee: { words: ['kalshi fee', 'taker fee', 'fee', 'fees'], title: 'Kalshi fee' },
  coinfee: { words: ['coin fee', 'coin pick', 'slippage'], title: 'Coin pick costs' },
  today: { words: ['today', 'p&l', 'pnl', 'profit', 'desk'], title: 'Today\'s desk P&L' },
  gate: { words: ['edge gate', 'gate', 'graduat', 'ladder', 'live'], title: 'The edge gate' },
  goal: { words: ['goal', 'ring', 'progress'], title: 'Goal rings' },
  buyin: { words: ['buy-in', 'buy in', 'stake'], title: 'Buy-in sim' },
  cash: { words: ['best cash', 'cash rate', 't-bill', 'treasury', 'yield', 'apy', 'rate'], title: 'Cash rates' },
  inflation: { words: ['inflation', 'cpi'], title: 'Inflation' },
  portfolio: { words: ['portfolio'], title: 'Paper portfolio value' },
  budget: { words: ['budget'], title: 'Budgets' },
});
export function explainTopic(t) {
  for (const [id, e] of Object.entries(EXPLAIN)) if (e.words.some((w) => t.includes(w))) return id;
  return null;
}
export function explain(topic, ctx = {}) {
  const nw = netWorth(ctx.accounts || []);
  const d = ctx.betsDoc;
  switch (topic) {
    case 'networth': return { title: 'Net worth', value: ctx.accounts?.length ? money(nw.net) : 'Not set up', how: `Assets ${money(nw.assets)} (cash, investments, crypto, other) minus debts ${money(nw.debts)}.`, source: 'The balances you typed into Accounts, saved on this device only. Nothing is linked to a bank.' };
    case 'breakeven': return { title: 'Break-even', value: 'ask + fee ÷ contracts', how: 'On a Kalshi paper ticket you need to be right at least this often to not lose money after the fee. Buying YES at 40¢ on 5 contracts with a 9¢ fee needs 41.8%.', source: 'engine/ticket.js, Kalshi fee schedule.' };
    case 'kalshifee': return { title: 'Kalshi taker fee', value: 'ceil(0.07 × C × P × (1 − P))', how: 'C is contracts, P is the price in dollars, rounded up to the next cent. It is biggest near 50¢.', source: 'Kalshi fee schedule; engine/kalshi.js kalshiTakerFee.' };
    case 'coinfee': return { title: 'Coin pick costs', value: '1.25% each way + slippage', how: 'Every coin-pick mark (15 min, 1 hr, 4 hr) is shown after a 1.25% fee in and out plus the measured slippage.', source: 'data/coin-watch.json, written by the runner.' };
    case 'today': {
      if (!d?.bots) return { title: 'Today\'s desk P&L', value: 'Loading', how: 'The runner snapshot has not loaded yet.', source: 'data/bets.json' };
      const net = Object.values(d.bots).reduce((a, b) => a + (Number(b.todayNet) || 0), 0);
      const n = Object.values(d.bots).reduce((a, b) => a + (Number(b.todayN) || 0), 0);
      return { title: 'Today\'s desk P&L', value: money(net, true), how: `${n} paper lines settled today across ${Object.keys(d.bots).length} bots, each at the recorded $2 stake, after fees. Paper money.`, source: `data/bets.json, generated ${d.generatedAt || 'unknown'}.` };
    }
    case 'gate': {
      const rows = [...(ctx.focus?.near || []), ...(ctx.focus?.research || [])];
      const grad = rows.filter((r) => r.gate?.graduated).length;
      return { title: 'The edge gate', value: `${grad} of ${rows.length} cleared`, how: 'A bot clears it only on forward paper lines: enough lines, several windows, and a lower bound on its average above zero. A backtest never counts. Even then live stays off.', source: 'data/focus.json, docs/LIVE_READINESS.md.' };
    }
    case 'goal': return { title: 'Goal rings', value: `${(ctx.goals || []).length} goals`, how: 'A ring fills from your balances: cash goals use your cash total, net-worth goals use net worth, debt-free goals use how much debt is gone, and "I\'ll update it" goals use what you add.', source: 'engine/money.js goalProgress, your Accounts.' };
    case 'buyin': { const b = normalizeBetSettings(ctx.bets); return { title: 'Buy-in sim', value: money(b.defaultBuyIn), how: 'Re-scales every paper number on this device to show what a different stake would have done. The runner keeps recording $2 lines; buy-ins never feed strategy logic or the gate.', source: 'data/settings.json (exported), engine/sim.js.' }; }
    case 'cash': return { title: 'Cash rates', value: ctx.bestCash ? `${ctx.bestCash.rate.toFixed(2)}%` : 'Loading', how: ctx.bestCash ? `Best cash rate on the board: ${ctx.bestCash.name}.` : 'The rate board has not loaded yet.', source: 'Treasury yield curve and curated bank rates (Grow > Rate board), with as-of dates.' };
    case 'inflation': return { title: 'Inflation', value: Number.isFinite(ctx.cpi) ? `${ctx.cpi.toFixed(1)}%` : 'Loading', how: 'Year-over-year change in CPI-U. A cash rate below this loses buying power.', source: 'BLS CPI-U via the rate board.' };
    case 'portfolio': return { title: 'Paper portfolio value', value: `${(ctx.portfolios || []).length} portfolios`, how: 'Each holding buys at the first daily close on or after the buy date and is marked at its latest close. Expense ratios are inside the price.', source: 'data/portfolio-prices.json (daily closes from the runner).' };
    case 'budget': return { title: 'Budgets', value: `${(ctx.budgets || []).length} budgets`, how: 'A monthly limit per category, and the spending you log here. It resets each calendar month. Nothing reads your bank.', source: 'Saved on this device only (gd.budgets).' };
    default: return { title: 'Explain', value: '', how: 'Try: explain net worth, break-even, fee, today, edge gate, goal rings, buy-in, cash rate, inflation.', source: '' };
  }
}

// ---------- plan: preview + ops ----------
const need = (msg) => ({ ok: false, need: msg });
export function plan(action, ctx = {}) {
  const now = ctx.now ?? Date.now();
  const a = action?.args || {};
  const P = (title, lines, ops, extra = {}) => ({ ok: true, kind: ACTIONS[action.type]?.kind || 'change', type: action.type, title, lines, ops, ...extra });
  switch (action?.type) {
    case 'blocked.real': return { ok: true, kind: 'blocked', type: action.type, title: 'That one is off limits', lines: [LIVE_LINE], ops: [], link: 'docs/LIVE_READINESS.md' };
    case 'help.show': return { ok: true, kind: 'view', type: action.type, title: a.unknown ? 'I didn\'t catch that' : `${MANAGER_NAME} can do these`, lines: a.unknown ? ['Try one of these, or tap a chip.'] : ['Everything is paper and saved on this device. You confirm every change, and you can undo it.'], help: help(), ops: [] };
    case 'brief.today': return { ok: true, kind: 'view', type: action.type, title: 'Plan for today', brief: briefing(ctx), ops: [] };
    case 'summary.show': return { ok: true, kind: 'view', type: action.type, title: 'Where you stand', summary: summary(ctx), ops: [] };
    case 'explain.number': return { ok: true, kind: 'view', type: action.type, title: 'Explain', explain: explain(a.topic, ctx), ops: [] };
    case 'undo.last': return { ok: true, kind: 'undo', type: action.type, title: 'Undo', lines: [], ops: [] };
    case 'fit.open': return P('Fit quiz', ['Seven questions, then the order that fits: debt, cushion, match, time. No product picks.'], [], { nav: { open: 'fit' } });
    case 'draft.open': return P('Draft a paper bet', ['Opens Draft a bet. It fills a $2 paper ticket from the desk\'s own signals and fee math, and records nothing until you tap Confirm there.'], [], { nav: { open: 'draft' } });
    case 'nav.open': return P('Open', [`Going to ${NAV_LABEL[a.tab] || a.tab}.`], [], { nav: { tab: a.tab } });
    case 'market.open': return P("Today's market", ["Opens today's picks: a market snapshot and a few stocks with real catalysts to research.", 'These are research ideas, not advice, and I never place real trades. Your watchlist stays on this device.'], [], { nav: { open: 'market' } });
    case 'lifepath.open': return P('Life path', [a.location ? `Opens your life path with job searches near ${a.location}.` : 'Opens your life path. Tell me your work, school, goals and city, and I will suggest three paths with real pay data and job-search links.', 'Your answers stay on this device.'], [], { nav: { open: 'lifepath', location: a.location || '', title: a.title || '' } });
    case 'goal.create': {
      const target = Number(a.target);
      if (!(target > 0)) return need('How much is the goal? Try "save $3,000 for a trip".');
      const g = cleanGoal({ name: cleanName(a.name) || 'New goal', target, source: a.source }, now);
      const goals = [...(ctx.goals || []), g];
      const lines = [`${g.source === 'debtfree' && g.target <= 1 ? 'Target: every debt you list' : `Target ${money(g.target)}`} · tracks ${({ cash: 'your cash total', investments: 'your investments', networth: 'net worth', debtfree: 'debt paid off', manual: 'what you add' })[g.source]}`];
      const ops = [{ store: 'goals', after: goals }];
      if (a.by && /^\d{4}-\d{2}-\d{2}$/.test(a.by)) {
        const have = goalProgress(g, ctx.accounts || []).have;
        const months = monthsUntil(a.by, now);
        const perMonth = round2(Math.max(0, g.target - have) / months);
        lines.push(`By ${a.by}: about ${money(perMonth)} a month for ${months} months.`);
        if (perMonth > 0) ops.push({ store: 'plans', after: [...cleanPlans(ctx.plans), { id: `p-${g.id}`, amount: perMonth, every: 'month', goalId: g.id, start: day(now) }] });
      }
      return P(`New goal: ${g.name}`, lines, ops, { ring: { pct: goalProgress(g, ctx.accounts || []).pct, label: g.name } });
    }
    case 'goal.update': {
      const goals = ctx.goals || [];
      const g = goals.find((x) => x.id === a.id);
      if (!g) return need('Which goal? Name it, like "add $100 to vacation".');
      if (a.remove) return P(`Delete goal: ${g.name}`, ['The ring and any savings plan pointed at it go away. Undo brings them back.'], [{ store: 'goals', after: goals.filter((x) => x.id !== g.id) }, { store: 'plans', after: cleanPlans(ctx.plans).filter((p) => p.goalId !== g.id) }], { tone: 'warn' });
      if (a.target != null) { const n = Number(a.target); if (!(n > 0)) return need('What should the new target be?'); const next = cleanGoal({ ...g, target: n }); return P(`${g.name}: new target`, [`${money(g.target)} → ${money(next.target)}`], [{ store: 'goals', after: goals.map((x) => (x.id === g.id ? next : x)) }]); }
      const add = Number(a.add);
      if (!(add > 0)) return need('How much did you add?');
      if (g.source && g.source !== 'manual') return need(`${g.name} tracks your ${g.source === 'cash' ? 'cash total' : g.source === 'debtfree' ? 'debts' : g.source}, so update the balance in Accounts instead.`);
      const next = cleanGoal({ ...g, saved: round2((g.saved || 0) + add) });
      return P(`${g.name}: +${money(add)}`, [`Saved ${money(g.saved || 0)} → ${money(next.saved)} of ${money(g.target)}`], [{ store: 'goals', after: goals.map((x) => (x.id === g.id ? next : x)) }], { ring: { pct: Math.min(1, next.saved / next.target), label: g.name } });
    }
    case 'budget.set': {
      const cat = cleanName(a.cat, 24).toLowerCase(); const monthly = Number(a.monthly);
      if (!cat) return need('Budget for what? Try "budget $400 a month for groceries".');
      if (!(monthly > 0)) return need(`How much a month for ${cat}?`);
      const list = cleanBudgets(ctx.budgets);
      const cur = list.find((b) => b.cat === cat);
      const after = cur ? list.map((b) => (b.cat === cat ? { ...b, monthly: round2(monthly) } : b)) : [...list, { id: `b-${cat.replace(/[^a-z0-9]/g, '')}`, cat, monthly: round2(monthly), log: [] }];
      return P(`Budget: ${cat}`, [cur ? `${money(cur.monthly)} → ${money(monthly)} a month` : `${money(monthly)} a month · resets on the 1st`], [{ store: 'budgets', after: cleanBudgets(after) }]);
    }
    case 'budget.spend': {
      const amt = Number(a.amt); const list = cleanBudgets(ctx.budgets);
      if (!(amt > 0)) return need('How much did you spend?');
      const cat = cleanName(a.cat, 24).toLowerCase();
      const b = list.find((x) => x.cat === cat) || list.find((x) => cat && (x.cat.includes(cat) || cat.includes(x.cat)));
      if (!b) return need(cat ? `No ${cat} budget yet. Say "budget $300 a month for ${cat}" first.` : 'Spent on what? Try "spent $45 on groceries".');
      const nb = { ...b, log: [...b.log, { d: day(now), amt: round2(amt) }] };
      const m = budgetMonth(nb, now);
      return P(`Log ${money(amt)} · ${b.cat}`, [`This month ${money(m.spent)} of ${money(b.monthly)} · ${m.over ? `${money(-m.left)} over` : `${money(m.left)} left`}`], [{ store: 'budgets', after: list.map((x) => (x.id === b.id ? nb : x)) }], { ring: { pct: Math.min(1, m.pct), label: b.cat, tone: m.over ? 'r' : m.pct > 0.8 ? 'y' : 'g' } });
    }
    case 'income.log': {
      const amt = Number(a.amt);
      if (!(amt > 0)) return need('How much did you earn?');
      const src = cleanName(a.src, 24);
      if (!src) return need('From what? Try "earned $120 from DoorDash".');
      const list = cleanHustles(ctx.hustles);
      const cur = list.find((x) => x.src.toLowerCase() === src.toLowerCase());
      const name = cur ? cur.src : src[0].toUpperCase() + src.slice(1);
      const nh = { src: name, log: [...(cur?.log || []), { d: day(now), amt: round2(amt) }] };
      const after = cur ? list.map((x) => (x === cur ? nh : x)) : [...list, nh];
      const tot = hustleTotals(nh, now);
      return P(`+${money(amt)} · ${name}`, [`${name} this month ${money(tot.month)} · this year ${money(tot.year)}`, 'Side income you typed in. Set some aside for taxes; it is usually self-employment income.'], [{ store: 'hustles', after: cleanHustles(after) }]);
    }
    case 'plan.save': {
      const amount = Number(a.amount);
      if (!(amount > 0)) return need('How much each time?');
      const every = a.every === 'week' ? 'week' : 'month';
      const g = (ctx.goals || []).find((x) => x.id === a.goalId) || null;
      const p = { id: `p${now.toString(36)}`, amount: round2(amount), every, goalId: g?.id || null, start: day(now) };
      const lines = [`${money(amount)} every ${every} · about ${money(monthlyOf(p))} a month`];
      if (g) {
        const left = Math.max(0, goalProgress(g, ctx.accounts || []).target - goalProgress(g, ctx.accounts || []).have);
        const months = Math.ceil(left / monthlyOf(p));
        const done = new Date(now); done.setMonth(done.getMonth() + months);
        lines.push(left > 0 ? `${g.name}: ${money(left)} to go · about ${months} month${months === 1 ? '' : 's'} (${done.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })})` : `${g.name} is already done.`);
      } else {
        const fv = futureValue({ monthly: monthlyOf(p), years: 10, rate: 0.04 });
        lines.push(`Not tied to a goal. At 4% a year that is about ${money(fv.value)} in 10 years (${money(fv.paidIn)} put in).`);
      }
      return P('Savings plan', lines, [{ store: 'plans', after: [...cleanPlans(ctx.plans), p] }], { note: 'A plan is a reminder and a pace. Nothing moves money; you move it yourself.' });
    }
    case 'portfolio.create': {
      const total = Number(a.total);
      if (!Array.isArray(a.picks) || !a.picks.length) return need('Which funds? Try "build a three-fund portfolio with $1,000" or "60% VTI 40% BND".');
      if (!(total > 0)) return need('How much paper money?');
      const holdings = splitBuyIn(total, a.picks);
      if (!holdings.length) return need('Give at least one ticker a weight above 0%.');
      const last = ctx.pfPrices ? Object.values(ctx.pfPrices.tickers || {}).map((e) => e.asOf).sort().pop() : null;
      const p = cleanPortfolio({ name: cleanName(a.name, 40) || 'Paper portfolio', buyDate: last || day(now), holdings }, now);
      return P(`Paper portfolio: ${p.name}`, [`${money(total)} of paper money, bought at the ${last ? `latest close (${last})` : 'next close'}`, ...p.holdings.map((h) => `${h.t} ${money(h.amount)} · ${pct(h.amount / total)}`)], [{ store: 'portfolios', after: [...(ctx.portfolios || []), p] }], { alloc: p.holdings.map((h) => ({ t: h.t, w: h.amount / total })), note: 'Paper only. Nothing is bought.' });
    }
    case 'portfolio.rebalance': {
      const list = ctx.portfolios || [];
      const p = list.find((x) => x.id === a.id);
      if (!p) return need(list.length ? 'Which portfolio? Name it.' : 'No paper portfolios yet. Try "build a three-fund portfolio with $1,000".');
      if (!ctx.pfPrices) return need('Prices are still loading. Try again in a moment.');
      const v = valuePortfolio(p, ctx.pfPrices);
      if (!v.priced || v.missing.length) return need('Some holdings have no price yet, so I can\'t value it fairly. Try after the next close.');
      const cost = p.holdings.reduce((s, h) => s + h.amount, 0);
      const picks = Array.isArray(a.picks) && a.picks.length ? a.picks : p.holdings.map((h) => ({ t: h.t, w: (h.amount / cost) * 100 }));
      const holdings = splitBuyIn(round2(v.value), picks);
      const asOf = v.asOf;
      const next = cleanPortfolio({ ...p, buyDate: asOf, holdings });
      const lines = [`Value ${money(v.value)} on ${asOf} · back to ${picks.map((x) => `${x.t} ${Math.round(x.w)}%`).join(' · ')}`];
      for (const r of v.rows) { const tgt = holdings.find((h) => h.t === r.t)?.amount || 0; const diff = tgt - r.value; if (Math.abs(diff) >= 0.01) lines.push(`${r.t}: ${diff > 0 ? 'add' : 'trim'} ${money(Math.abs(diff))} (${pct(r.weight)} → ${pct(tgt / v.value)})`); }
      for (const h of holdings) if (!v.rows.some((r) => r.t === h.t)) lines.push(`${h.t}: add ${money(h.amount)} (new)`);
      return P(`Rebalance ${p.name}`, lines, [{ store: 'portfolios', after: list.map((x) => (x.id === p.id ? next : x)) }], { note: 'Paper only. Gains so far are kept in the new value; real rebalancing can trigger taxes and trading costs, which this does not model.' });
    }
    case 'watch.add': {
      const tk = cleanTicker(a.t);
      if (!tk) return need('Which ticker?');
      const list = cleanTickerWatch(ctx.tickerWatch);
      if (list.includes(tk)) return need(`${tk} is already on your watchlist.`);
      const ser = seriesFor(ctx.pfPrices, tk);
      const last = ser.length ? ser[ser.length - 1] : null;
      return P(`Watch ${tk}`, [TICKERS.find((x) => x.t === tk)?.name || tk, last ? `Last close ${money(last.c)} on ${last.d}` : 'Price shows after the next daily close.'], [{ store: 'tickerWatch', after: [...list, tk] }]);
    }
    case 'alert.price': {
      if (!a.target) return need('Price alerts work for BTC, ETH and SOL. Try "alert me when BTC is above 100k".');
      const level = Number(a.level);
      if (!(level > 0)) return need(`At what ${a.target} price?`);
      const r = cleanRule({ id: `price-${a.target}-${a.op}-${Math.round(level)}`, type: 'price', target: a.target, op: a.op, level, on: true, notify: true });
      if (!r) return need('That alert did not validate.');
      const spot = ctx.spots?.[a.target]?.px;
      return P('Price alert', [ruleText(r), spot ? `Now ${money(spot)} (${a.op === 'above' ? (spot >= level ? 'already above' : `${pct(level / spot - 1, 1)} away`) : (spot <= level ? 'already below' : `${pct(1 - level / spot, 1)} away`)})` : 'Checked while the app is open.'], [{ store: 'alertRules', after: cleanRules([...(ctx.alertRules || []).filter((x) => x.id !== r.id), r]) }], { note: 'An alert only tells you. It never places anything.' });
    }
    case 'alert.recap': {
      const r = cleanRule({ id: 'recap', type: 'recap', hour: a.hour, on: true, notify: true });
      return P('Daily recap', [ruleText(r)], [{ store: 'alertRules', after: cleanRules([...(ctx.alertRules || []).filter((x) => x.id !== 'recap'), r]) }]);
    }
    case 'follow.bot': {
      if (!a.id) return need('Which bot? Say its name, like "follow mom-settle". The Office lists them all.');
      const f = cleanFollows(ctx.follows);
      const on = a.on !== false;
      if (f.bots.includes(a.id) === on) return need(on ? `You already follow ${a.id}.` : `You don't follow ${a.id}.`);
      const rec = ctx.betsDoc?.bots?.[a.id];
      return P(`${on ? 'Follow' : 'Unfollow'} ${a.id}`, [rec ? `Paper bot · ${rec.n} lines · ${money(rec.net, true)} after fees` : 'Paper bot · no settled lines yet', on ? 'New settled lines show in Alerts > Following.' : 'It leaves your Following feed.'], [{ store: 'follows', after: toggleBot(f, a.id) }]);
    }
    case 'follow.coin': {
      const f = cleanFollows(ctx.follows);
      const on = a.on !== false;
      if (f.coins.some((c) => c.ca === a.ca) === on) return need(on ? `You already follow $${a.symbol}.` : `You don't follow $${a.symbol}.`);
      return P(`${on ? 'Follow' : 'Unfollow'} $${a.symbol}`, ['Coin pick · marks at 15 min, 1 hr and 4 hr after 1.25% fees each way.'], [{ store: 'follows', after: toggleCoin(f, a.ca, a.symbol) }]);
    }
    case 'desk.buyin': {
      const n = Number(a.amount);
      if (!(n > 0)) return need('What buy-in? Try "set buy-in to $5".');
      const cur = normalizeBetSettings(ctx.bets);
      const next = normalizeBetSettings({ ...cur, defaultBuyIn: n });
      if (next.defaultBuyIn === cur.defaultBuyIn) return need(`Buy-in is already ${money(cur.defaultBuyIn)}.`);
      return P('Buy-in sim', [`${money(cur.defaultBuyIn)} → ${money(next.defaultBuyIn)}${next.defaultBuyIn !== round2(n) ? ' (the allowed range)' : ''}`, 'Re-scales the paper numbers on this device. The runner keeps recording $2 lines.'], [{ store: 'bets', after: next }], { exportSettings: true });
    }
    case 'desk.limits': {
      const cur = normalizeBetSettings(ctx.bets);
      const patch = {}; const lines = [];
      if ('killSwitch' in a) { patch.killSwitch = !!a.killSwitch; lines.push(`Kill switch ${cur.killSwitch ? 'on' : 'off'} → ${a.killSwitch ? 'on: no new paper lines' : 'off'}`); }
      if ('dailyLossCap' in a) { patch.dailyLossCap = a.dailyLossCap; }
      if ('maxOpen' in a) { patch.maxOpen = a.maxOpen; }
      if ('pause' in a || 'resume' in a) {
        const id = a.pause ?? a.resume;
        if (!id) return need('Which bot? Say its name.');
        const set = new Set(cur.paused); if ('pause' in a) set.add(id); else set.delete(id);
        patch.paused = [...set];
        lines.push(`${id}: ${'pause' in a ? 'paused' : 'on'}`);
      }
      const next = normalizeBetSettings({ ...cur, ...patch });
      if ('dailyLossCap' in a) lines.push(`Daily loss limit ${cur.dailyLossCap ? money(cur.dailyLossCap) : 'none'} → ${next.dailyLossCap ? money(next.dailyLossCap) : 'none'}`);
      if ('maxOpen' in a) lines.push(`Max open lines ${cur.maxOpen ?? 'none'} → ${next.maxOpen ?? 'none'}`);
      if (JSON.stringify(next) === JSON.stringify(cur)) return need('That is already the setting.');
      lines.push('Limits only stop new paper lines. They never loosen the edge gate.');
      return P('Desk limits', lines, [{ store: 'bets', after: next }], { exportSettings: true, tone: patch.killSwitch ? 'warn' : '' });
    }
    case 'checkin.set': {
      const c = cleanCheckin({ day: a.day, hour: a.hour, on: true });
      const nx = nextCheckin(c, now);
      return P('Weekly check-in', [checkinText(c), `Next: ${new Date(nx).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric' })}`, 'I\'ll put your plan in Alerts at that time while the app is open. Add it to your calendar too.'], [{ store: 'checkin', after: c }], { ics: true });
    }
    case 'tm.run': {
      const cur = { ...(ctx.tm || {}) };
      const next = { ...cur, mode: 'grow' };
      if (Number(a.start) >= 0 && a.start != null) next.start = Math.min(1e7, Math.round(Number(a.start)));
      if (Number(a.monthly) >= 0 && a.monthly != null) next.monthly = Math.min(1e6, Math.round(Number(a.monthly)));
      if (Number(a.years) > 0) next.years = Math.min(50, Math.max(1, Math.round(Number(a.years))));
      const fv = futureValue({ start: next.start || 0, monthly: next.monthly || 0, years: next.years || 30, rate: ctx.tmRate ?? 0.07 });
      return P('Time Machine', [`${money(next.start || 0)} now + ${money(next.monthly || 0)} a month for ${next.years || 30} years`, `About ${money(fv.value)} at ${pct(ctx.tmRate ?? 0.07, 1)} a year (${money(fv.paidIn)} put in). Not a promise.`], [{ store: 'tm', after: next }], { nav: { tab: 'time' }, hero: money(fv.value) });
    }
    default: return need('I don\'t know that one yet.');
  }
}

// ---------- briefing and summary (real data only) ----------
export function summary(ctx = {}) {
  const accts = ctx.accounts || [];
  const nw = netWorth(accts);
  const goals = (ctx.goals || []).map((g) => ({ ...g, p: goalProgress(g, accts) }));
  const pv = (ctx.portfolios || []).map((p) => (ctx.pfPrices ? valuePortfolio(p, ctx.pfPrices) : null)).filter((v) => v?.priced);
  const pfValue = pv.reduce((a, v) => a + v.value, 0); const pfCost = pv.reduce((a, v) => a + v.cost, 0);
  return {
    net: accts.length ? nw.net : null, assets: nw.assets, debts: nw.debts, accounts: accts.length,
    updated: accts.length ? Math.max(...accts.map((a) => a.updatedAt || 0)) : null,
    goals: goals.map((g) => ({ name: g.name, pct: g.p.pct, have: g.p.have, target: g.p.target, done: g.p.done })),
    portfolios: pv.length ? { value: pfValue, change: pfValue - pfCost, count: pv.length } : null,
    budgets: cleanBudgets(ctx.budgets).map((b) => ({ cat: b.cat, monthly: b.monthly, ...budgetMonth(b, ctx.now ?? Date.now()) })),
    income: cleanHustles(ctx.hustles).map((h) => hustleTotals(h, ctx.now ?? Date.now())).filter((x) => x.year > 0),
  };
}
// Ordered, short, honest. Each item may carry a one-tap command for Nova.
export function briefing(ctx = {}) {
  const now = ctx.now ?? Date.now();
  const items = [];
  const add = (icon, title, body, cmd = null, tone = '') => items.push({ icon, title, body, cmd, tone });
  const accts = ctx.accounts || [];
  const s = summary(ctx);
  if (!accts.length) add('◎', 'Start with your balances', 'Add cash, investments and debts so I can track net worth. Typed in by you; nothing links to a bank.', 'open accounts', 'y');
  else {
    const age = Math.floor((now - (s.updated || now)) / 86400e3);
    add('◎', `Net worth ${money(s.net)}`, `${money(s.assets)} assets − ${money(s.debts)} debts · ${s.accounts} account${s.accounts === 1 ? '' : 's'} · updated ${age <= 0 ? 'today' : `${age} day${age === 1 ? '' : 's'} ago`}${age > 30 ? '. Worth a refresh.' : ''}`, null, age > 30 ? 'y' : '');
  }
  const debt = priciestDebt(accts);
  if (debt && debt.rate != null && ctx.bestCash && debt.rate > ctx.bestCash.rate) add('↓', `Pay down ${debt.name} first`, `${debt.rate.toFixed(1)}% APR beats the best cash rate (${ctx.bestCash.rate.toFixed(2)}%). Every extra dollar there "earns" ${debt.rate.toFixed(1)}%.`, null, 'y');
  const open = s.goals.filter((g) => !g.done).sort((a, b) => b.pct - a.pct);
  const plans = cleanPlans(ctx.plans);
  if (!s.goals.length) add('◔', 'Set one goal', 'An emergency fund of 3 months of bills is the usual first one.', 'save $3000 for an emergency fund', '');
  else if (open.length) {
    const g = open[0];
    const pl = plans.find((p) => p.goalId === (ctx.goals || []).find((x) => x.name === g.name)?.id);
    const pace = pl ? ` · at ${money(monthlyOf(pl))}/mo about ${Math.ceil(Math.max(0, g.target - g.have) / monthlyOf(pl))} months left` : '';
    add('◔', `${g.name}: ${pct(g.pct)}`, `${money(g.have)} of ${money(g.target)}${pace}`, pl ? null : `save $100 a month toward ${g.name.toLowerCase()}`);
  } else add('✓', 'Every goal is done', 'Set the next one.', 'save $5000 for an investing goal', 'g');
  const due = plans.filter((p) => p.every === 'week' || new Date(now).getDate() <= 3);
  if (due.length) add('↻', 'Savings plan', `${due.map((p) => `${money(p.amount)} this ${p.every}`).join(' · ')}. You move the money yourself; tell me "add $X to <goal>" after.`);
  for (const b of s.budgets.filter((x) => x.pct >= 0.8).slice(0, 2)) add('▤', `${b.cat}: ${money(b.spent)} of ${money(b.monthly)}`, b.over ? `${money(-b.left)} over this month.` : `${money(b.left)} left this month.`, null, b.over ? 'r' : 'y');
  const inc = s.income.reduce((a, x) => a + x.month, 0);
  if (inc > 0) add('＋', `Side income ${money(inc)} this month`, `${s.income.map((x) => `${x.src} ${money(x.month)}`).join(' · ')}. Consider setting about a quarter aside for taxes.`, null, 'g');
  if (ctx.bestCash && Number.isFinite(ctx.cpi)) { const real = ctx.bestCash.rate - ctx.cpi; add('%', `Best cash ${ctx.bestCash.rate.toFixed(2)}%`, `${ctx.bestCash.name}. Inflation ${ctx.cpi.toFixed(1)}%, so about ${real >= 0 ? '+' : ''}${real.toFixed(1)}% after inflation.`); }
  else add('%', 'Rates loading', 'The rate board has not loaded yet, so no cash-rate tip today.', null, 'muted');
  if (s.portfolios) add('▲', `Paper portfolios ${money(s.portfolios.value)}`, `${money(s.portfolios.change, true)} since bought · ${s.portfolios.count} portfolio${s.portfolios.count === 1 ? '' : 's'} · paper money`);
  const d = ctx.betsDoc;
  if (d?.bots) {
    const net = Object.values(d.bots).reduce((a, b) => a + (Number(b.todayNet) || 0), 0);
    const rows = [...(ctx.focus?.near || []), ...(ctx.focus?.research || [])];
    const grad = rows.filter((r) => r.gate?.graduated).length;
    add('◈', `Desk today ${money(net, true)}`, `Paper bots, after fees.${rows.length ? ` ${grad} of ${rows.length} have cleared the edge gate;` : ''} 0 are live. Nothing here is a signal to bet real money.`, null, net < 0 ? 'r' : 'g');
  } else add('◈', 'Desk loading', 'The runner snapshot has not loaded yet.', null, 'muted');
  const c = cleanCheckin(ctx.checkin);
  if (!c) add('◷', 'Pick a weekly check-in', 'Ten minutes a week beats a perfect plan you never look at.', 'weekly check-in sunday 6pm');
  else { const nx = nextCheckin(c, now); if (nx - now < 86400e3) add('◷', 'Check-in today', `${checkinText(c)}. Update balances, log spending, then ask me "how am I doing".`, 'how am i doing', 'g'); }
  return items.slice(0, 8);
}

// Check-in event for the inbox when one is due (at most once per week).
export function checkinDue(c, lastIso, now = Date.now()) {
  const cc = cleanCheckin(c);
  if (!cc?.on) return false;
  const d = new Date(now);
  if (d.getDay() !== cc.day || d.getHours() < cc.hour) return false;
  return !lastIso || now - Date.parse(lastIso) > 5 * 86400e3;
}

// Undo history: keeps the last HISTORY_MAX applied plans with their before values.
export function cleanHistory(list) {
  return (Array.isArray(list) ? list : []).filter((h) => h && Array.isArray(h.ops) && h.ops.every((o) => STORES[o.store])).slice(-HISTORY_MAX);
}
export function record(history, p, before, now = Date.now()) {
  return cleanHistory([...cleanHistory(history), { at: now, title: p.title, type: p.type, ops: p.ops.map((o) => ({ store: o.store, before: before[o.store] ?? null, after: o.after })) }]);
}
export function undoLast(history) {
  const h = cleanHistory(history);
  const last = h[h.length - 1];
  if (!last) return { ok: false, history: h };
  return { ok: true, title: last.title, ops: last.ops.map((o) => ({ store: o.store, after: o.before })), history: h.slice(0, -1) };
}
