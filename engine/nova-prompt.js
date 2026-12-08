// Shared by the Cloudflare Worker (worker/nova-proxy) and the tests. Builds
// the model prompt from the same INTENT_SCHEMA the browser checks against, and
// reads the model's answer. The model maps words to ONE typed Nova action; it
// never writes anything, and the browser re-validates everything it returns.
import { INTENT_SCHEMA, ACTIONS, isRealMoney } from './manager.js';

export const MAX_TEXT = 300;
export const PROMPT_VERSION = 1;

const ACTION_TYPES = INTENT_SCHEMA.map((a) => a.type).filter((t) => t !== 'blocked.real');
export const RESPONSE_SCHEMA = Object.freeze({
  type: 'object',
  properties: {
    type: { type: 'string', enum: ACTION_TYPES },
    args: { type: 'object' },
    confidence: { type: 'number' },
  },
  required: ['type', 'args', 'confidence'],
});

const EXAMPLES = [
  ['i wanna stash away like 3 grand for emergencies before summer', { type: 'goal.create', args: { name: 'Emergency fund', target: 3000, source: 'cash', by: '2027-06-30' }, confidence: 0.9 }],
  ['put a hundred bucks toward the trip', { type: 'goal.update', args: { id: '<id of the goal named Trip>', add: 100 }, confidence: 0.85 }],
  ['cap eating out at 250 a month', { type: 'budget.set', args: { cat: 'eating out', monthly: 250 }, confidence: 0.9 }],
  ['dropped 60 on gas', { type: 'budget.spend', args: { cat: 'gas', amt: 60 }, confidence: 0.85 }],
  ['make me a mostly stocks portfolio with some bonds, 5k', { type: 'portfolio.create', args: { name: 'Mostly stocks', total: 5000, picks: [{ t: 'VTI', w: 80 }, { t: 'BND', w: 20 }] }, confidence: 0.75 }],
  ['ping me if bitcoin falls under 80k', { type: 'alert.price', args: { target: 'BTC', op: 'below', level: 80000 }, confidence: 0.9 }],
  ['stop the bots for today', { type: 'desk.limits', args: { killSwitch: true }, confidence: 0.8 }],
  ['remind me every friday morning to look at my money', { type: 'checkin.set', args: { day: 5, hour: 9 }, confidence: 0.9 }],
  ['what does net worth mean here', { type: 'explain.number', args: { topic: 'networth' }, confidence: 0.9 }],
];

export function systemPrompt(hints = {}) {
  const list = INTENT_SCHEMA.filter((a) => a.type !== 'blocked.real').map((a) => `- ${a.type}: ${a.label}. args ${JSON.stringify(a.args)}`).join('\n');
  return [
    'You turn one message from a user of Questpenny, a paper-only personal finance app, into exactly ONE action as JSON: {"type": ..., "args": {...}, "confidence": 0..1}.',
    'You cannot move money, place orders, trade, link banks or touch wallets. Nothing in this app is real money. If the user asks for that, or for anything not in the list, return {"type":"help.show","args":{},"confidence":0}.',
    'Only use ids that appear in the hints. Amounts are plain numbers in US dollars (3 grand = 3000, 80k = 80000). Dates are YYYY-MM-DD. Days of week: 0 = Sunday ... 6 = Saturday. Hours are 0-23.',
    'Tickers must come from the hints list. Portfolio weights are percents that add to 100.',
    'explain.number topics: networth, breakeven, kalshifee, coinfee, today, gate, goal, buyin, cash, inflation, portfolio, budget. nav.open tabs: rates, portfolios, time, avenues, office, ladder, bets, learn, trust, status.',
    'If unsure, prefer help.show with low confidence over guessing.',
    `Actions:\n${list}`,
    `Hints: ${JSON.stringify(hints)}`,
    `Examples:\n${EXAMPLES.map(([q, a]) => `${q} => ${JSON.stringify(a)}`).join('\n')}`,
  ].join('\n\n');
}

export function buildMessages(text, hints = {}) {
  return [
    { role: 'system', content: systemPrompt(hints) },
    { role: 'user', content: String(text || '').slice(0, MAX_TEXT) },
  ];
}

// Workers AI returns { response: object|string }; OpenAI-style returns
// choices[0].message.content. Anything odd becomes null.
export function readModel(out) {
  let v = out?.response ?? out?.choices?.[0]?.message?.content ?? out;
  if (typeof v === 'string') {
    const m = v.match(/\{[\s\S]*\}/);
    if (!m) return null;
    try { v = JSON.parse(m[0]); } catch { return null; }
  }
  if (!v || typeof v !== 'object' || !ACTIONS[v.type] || v.type === 'blocked.real') return null;
  return { type: v.type, args: v.args && typeof v.args === 'object' && !Array.isArray(v.args) ? v.args : {}, confidence: Math.max(0, Math.min(1, Number(v.confidence) || 0.5)) };
}

// Request body from the browser: { text, hints }. Small and typed.
export function readRequest(body) {
  if (!body || typeof body !== 'object') return { ok: false, error: 'bad body' };
  const text = typeof body.text === 'string' ? body.text.trim().slice(0, MAX_TEXT) : '';
  if (!text) return { ok: false, error: 'empty text' };
  const h = body.hints && typeof body.hints === 'object' ? body.hints : {};
  const ids = (x, n) => (Array.isArray(x) ? x.slice(0, n).filter((y) => typeof y === 'string' && /^[A-Za-z0-9 :_.$&'-]{1,48}$/.test(y)) : []);
  const pairs = (x, n) => (Array.isArray(x) ? x.slice(0, n).filter((y) => y && typeof y.id === 'string' && typeof y.name === 'string' && /^[A-Za-z0-9:_.-]{1,64}$/.test(y.id)).map((y) => ({ id: y.id, name: y.name.slice(0, 40) })) : []);
  const hints = { goals: pairs(h.goals, 20), portfolios: pairs(h.portfolios, 10), budgets: ids(h.budgets, 24), bots: ids(h.bots, 60), coins: ids(h.coins, 20), tickers: ids(h.tickers, 40), today: /^\d{4}-\d{2}-\d{2}$/.test(h.today || '') ? h.today : null };
  return { ok: true, text, hints, blocked: isRealMoney(text) };
}
