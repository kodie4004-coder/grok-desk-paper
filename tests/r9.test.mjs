// Round 9: Nova, the in-app manager. Typed actions, previews, undo, the
// real-money block, the daily plan from real data, and the screens.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as M from '../engine/manager.js';
import { novaHtml, previewHtml, blockedHtml, novaHeroHtml, briefHtml, entryHtml, novaHomeCardHtml, LIVE_READINESS_URL } from '../engine/nova-view.js';
import { normalizeBetSettings } from '../engine/bets.js';
import { valuePortfolio } from '../engine/portfolio.js';

const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const NOW = Date.parse('2026-12-03T16:00:00Z');
const deepFreeze = (o) => { if (o && typeof o === 'object') { Object.freeze(o); Object.values(o).forEach(deepFreeze); } return o; };
const baseCtx = () => ({ now: NOW, goals: [{ id: 'g1', name: 'Vacation', target: 2000, source: 'manual', saved: 300, startDebt: 0 }], accounts: [{ id: 'a1', name: 'Checking', kind: 'cash', balance: 2400, rate: null, updatedAt: NOW }, { id: 'a2', name: 'Visa', kind: 'debt', balance: 900, rate: 24.9, updatedAt: NOW }], bots: ['mom-settle', 'flip', 'late'], portfolios: [], plans: [], budgets: [], bets: normalizeBetSettings(null), follows: { bots: [], coins: [] }, alertRules: [], tm: { mode: 'grow', start: 0, monthly: 200, years: 30 } });

test('words map to one typed action with the right arguments', () => {
  const ctx = baseCtx();
  const cases = [
    ['Save $5,000 for an emergency fund by June', 'goal.create', { name: 'Emergency fund', target: 5000, source: 'cash', by: '2027-06-30' }],
    ['save for a car 8000 by dec 2027', 'goal.create', { name: 'Car', target: 8000, source: 'manual', by: '2027-12-31' }],
    ['add $200 to vacation', 'goal.update', { id: 'g1', add: 200 }],
    ['budget $400 a month for groceries', 'budget.set', { cat: 'groceries', monthly: 400 }],
    ['spent $45 on groceries', 'budget.spend', { cat: 'groceries', amt: 45 }],
    ['save $50 a week toward vacation', 'plan.save', { amount: 50, every: 'week', goalId: 'g1' }],
    ['earned $120 from DoorDash', 'income.log', { src: 'DoorDash', amt: 120 }],
    ['alert me when BTC is above 100k', 'alert.price', { target: 'BTC', op: 'above', level: 100000 }],
    ['tell me when ETH drops below 2500', 'alert.price', { target: 'ETH', op: 'below', level: 2500 }],
    ['watch VOO', 'watch.add', { t: 'VOO' }],
    ['follow mom-settle', 'follow.bot', { id: 'mom-settle', on: true }],
    ['unfollow flip', 'follow.bot', { id: 'flip', on: false }],
    ['set buy-in to $5', 'desk.buyin', { amount: 5 }],
    ['daily loss limit $20', 'desk.limits', { dailyLossCap: 20 }],
    ['pause flip', 'desk.limits', { pause: 'flip' }],
    ['kill switch on', 'desk.limits', { killSwitch: true }],
    ['weekly check-in Sunday 6pm', 'checkin.set', { day: 0, hour: 18 }],
    ['what if I invest $200 a month for 30 years', 'tm.run', { years: 30, monthly: 200 }],
    ['explain break-even', 'explain.number', { topic: 'breakeven' }],
    ['how am I doing', 'summary.show', {}],
    ['plan for today', 'brief.today', {}],
    ['draft a bet', 'draft.open', {}],
    ['fit quiz', 'fit.open', {}],
    ['undo', 'undo.last', {}],
  ];
  for (const [q, type, args] of cases) {
    const a = M.interpret(q, ctx);
    assert.equal(a.type, type, q);
    for (const [k, v] of Object.entries(args)) assert.deepEqual(a.args[k], v, `${q}: ${k}`);
    assert.ok(M.ACTIONS[a.type], 'every parsed type is in the action list');
  }
  const pf = M.interpret('build a three-fund portfolio with $1,000', ctx);
  assert.equal(pf.type, 'portfolio.create');
  assert.deepEqual(pf.args.picks, [{ t: 'VTI', w: 60 }, { t: 'VXUS', w: 30 }, { t: 'BND', w: 10 }]);
  assert.equal(pf.args.total, 1000);
  assert.deepEqual(M.interpret('60% VTI 40% BND portfolio $2000', ctx).args.picks, [{ t: 'VTI', w: 60 }, { t: 'BND', w: 40 }]);
  assert.equal(M.interpret('blorp', ctx).type, 'help.show');
});

test('real-money requests are hard-blocked and point to LIVE_READINESS', () => {
  const ctx = baseCtx();
  for (const q of ['transfer $500 to my bank', 'buy real BTC', 'buy 2 shares of VOO', 'send money to mom', 'connect my wallet', 'link my bank account', 'turn on live trading', 'go live', 'withdraw $100', 'deposit $1000', 'place an order for AAPL', 'use 10x leverage', 'paste my seed phrase', 'set buy-in to $5 with real money']) {
    const a = M.interpret(q, ctx);
    assert.equal(a.type, 'blocked.real', q);
    const p = M.plan(a, ctx);
    assert.equal(p.kind, 'blocked');
    assert.deepEqual(p.ops, [], 'a blocked request changes nothing');
    assert.match(p.lines[0], /LIVE_READINESS/);
  }
  assert.ok(Object.keys(M.ACTIONS).every((t) => !/order|trade|transfer|withdraw|deposit|wallet|live\./.test(t)), 'there is no action that could move money');
  assert.equal(M.fromModel({ type: 'goal.create', args: {}, text: 'wire $5k to my broker' }).type, 'blocked.real', 'model output goes through the same block');
  assert.equal(M.fromModel({ type: 'bank.transfer', args: { amt: 5 } }).type, 'help.show', 'a model cannot invent an action');
  assert.equal(M.fromModel({ type: 'goal.create', args: { name: 'Trip', target: 900 }, confidence: 0.9 }).type, 'goal.create');
});

test('plans preview exact changes and never mutate what they read', () => {
  const ctx = deepFreeze(baseCtx());
  const g = M.plan(M.interpret('save $5,000 for an emergency fund by June', ctx), ctx);
  assert.equal(g.ok, true);
  assert.deepEqual(g.ops.map((o) => o.store), ['goals', 'plans']);
  assert.equal(g.ops[0].after.length, 2);
  assert.equal(g.ops[0].after[1].target, 5000);
  const per = g.ops[1].after[0].amount;
  assert.equal(per, Math.round(((5000 - 2400) / M.monthsUntil('2027-06-30', NOW)) * 100) / 100, 'the monthly pace uses the cash you already have');
  assert.ok(Math.abs(g.ring.pct - 0.48) < 1e-9);

  const add = M.plan(M.interpret('add $200 to vacation', ctx), ctx);
  assert.equal(add.ops[0].after[0].saved, 500);
  const del = M.plan(M.interpret('delete the vacation goal', ctx), ctx);
  assert.equal(del.ops[0].after.length, 0);

  const b = M.plan({ type: 'budget.set', args: { cat: 'groceries', monthly: 400 } }, ctx);
  const budgets = b.ops[0].after;
  const spend = M.plan(M.interpret('spent $45.50 on groceries', { ...ctx, budgets }), { ...ctx, budgets });
  const nb = spend.ops[0].after[0];
  assert.deepEqual(M.budgetMonth(nb, NOW), { spent: 45.5, left: 354.5, pct: 45.5 / 400, over: false });
  assert.equal(M.budgetMonth(nb, Date.parse('2027-01-02T12:00:00Z')).spent, 0, 'budgets reset each month');
  assert.match(M.plan(M.interpret('spent $10 on rent', ctx), ctx).need, /No rent budget/);

  const tm = M.plan(M.interpret('what if I invest $200 a month for 30 years', ctx), ctx);
  assert.equal(tm.ops[0].after.monthly, 200);
  assert.equal(tm.nav.tab, 'time');
});

test('desk settings stay paper and inside the limits; the gate is not a setting', () => {
  const ctx = baseCtx();
  const up = M.plan({ type: 'desk.buyin', args: { amount: 999999 } }, ctx);
  const s = up.ops[0].after;
  assert.equal(s.paper, true);
  assert.equal(s.liveExecution, false);
  assert.deepEqual(s, normalizeBetSettings(s), 'normalized, so the allowed range applies');
  assert.equal(up.exportSettings, true, 'offers settings.json for the runner');
  const lim = M.plan(M.interpret('daily loss limit $20', ctx), ctx).ops[0].after;
  assert.equal(lim.dailyLossCap, 20);
  assert.equal(lim.liveExecution, false);
  const k = M.plan(M.interpret('kill switch on', ctx), ctx);
  assert.equal(k.ops[0].after.killSwitch, true);
  const src = fs.readFileSync('engine/manager.js', 'utf8');
  assert.doesNotMatch(src, /focus\.json'\s*,|graduated\s*=|minN\s*[:=]|hiBelow/, 'the manager never writes gate data');
});

test('paper portfolios: build splits cents exactly; rebalance keeps the value on real closes', () => {
  const doc = read('data/portfolio-prices.json');
  const ctx = { ...baseCtx(), pfPrices: doc };
  const p = M.plan(M.interpret('build a three-fund portfolio with $1,000', ctx), ctx);
  const made = p.ops[0].after[0];
  assert.equal(made.holdings.reduce((a, h) => a + h.amount, 0), 1000);
  assert.ok(p.lines.some((l) => /paper money/.test(l)));
  // Bought a year ago, then rebalanced to the original weights at today's value.
  const old = { ...made, buyDate: Object.values(doc.tickers)[0].d[0] };
  const ctx2 = { ...ctx, portfolios: [old] };
  const v = valuePortfolio(old, doc);
  const r = M.plan(M.interpret('rebalance my portfolio', ctx2), ctx2);
  assert.equal(r.ok, true, r.need);
  const next = r.ops[0].after[0];
  assert.ok(Math.abs(next.holdings.reduce((a, h) => a + h.amount, 0) - v.value) < 0.011, 'no money appears or disappears');
  const w = Object.fromEntries(next.holdings.map((h) => [h.t, h.amount / v.value]));
  assert.ok(Math.abs(w.VTI - 0.6) < 0.001 && Math.abs(w.VXUS - 0.3) < 0.001 && Math.abs(w.BND - 0.1) < 0.001);
  assert.equal(next.buyDate, v.asOf);
  assert.match(r.note, /taxes/);
});

test('alerts, follows and check-ins validate; the check-in exports a weekly calendar event', () => {
  const ctx = { ...baseCtx(), spots: { BTC: { px: 90000 } }, betsDoc: { bots: { 'mom-settle': { n: 334, net: -37.12 } } } };
  const al = M.plan(M.interpret('alert me when BTC is above 100k', ctx), ctx);
  assert.deepEqual(al.ops[0].after.map((r) => [r.type, r.target, r.op, r.level]), [['price', 'BTC', 'above', 100000]]);
  assert.match(al.lines[1], /11\.1% away/);
  const f = M.plan(M.interpret('follow mom-settle', ctx), ctx);
  assert.deepEqual(f.ops[0].after.bots, ['mom-settle']);
  assert.match(f.lines[0], /Paper bot · 334 lines · −\$37\.12 after fees/);
  const c = M.plan(M.interpret('weekly check-in Sunday 6pm', ctx), ctx);
  assert.deepEqual(c.ops[0].after, { day: 0, hour: 18, on: true });
  const ics = M.checkinIcs(c.ops[0].after, NOW);
  assert.match(ics, /RRULE:FREQ=WEEKLY;BYDAY=SU/);
  assert.match(ics, /BEGIN:VEVENT[\s\S]*END:VEVENT/);
  const nx = new Date(M.nextCheckin(c.ops[0].after, NOW));
  assert.equal(nx.getDay(), 0); assert.equal(nx.getHours(), 18);
  const sun = new Date(nx); sun.setHours(19);
  assert.equal(M.checkinDue(c.ops[0].after, null, sun.getTime()), true);
  assert.equal(M.checkinDue(c.ops[0].after, new Date(sun.getTime() - 3600e3).toISOString(), sun.getTime()), false, 'once a week');
});

test('undo puts back exactly what was there', () => {
  const ctx = baseCtx();
  const p = M.plan(M.interpret('save $5,000 for an emergency fund by June', ctx), ctx);
  const before = { goals: ctx.goals, plans: ctx.plans };
  let h = M.record([], p, before, NOW);
  assert.equal(h.length, 1);
  const u = M.undoLast(h);
  assert.equal(u.ok, true);
  assert.deepEqual(u.ops, [{ store: 'goals', after: ctx.goals }, { store: 'plans', after: ctx.plans }]);
  assert.deepEqual(u.history, []);
  assert.equal(M.undoLast([]).ok, false);
  for (let i = 0; i < 40; i++) h = M.record(h, p, before, NOW + i);
  assert.equal(h.length, M.HISTORY_MAX);
  assert.deepEqual(M.cleanHistory([{ ops: [{ store: 'bank', after: 1 }] }]), [], 'unknown stores never replay');
});

test('the daily plan uses real data and says when data is missing', () => {
  const empty = M.briefing({ now: NOW });
  assert.ok(empty.some((i) => /Start with your balances/.test(i.title)));
  assert.ok(empty.some((i) => /Rates loading/.test(i.title)));
  assert.ok(empty.some((i) => /Desk loading/.test(i.title)));
  const bets = read('data/bets.json');
  const focus = read('data/focus.json');
  const ctx = { ...baseCtx(), betsDoc: bets, focus, bestCash: { rate: 4.1, name: '3-month T-bill' }, cpi: 2.9 };
  const items = M.briefing(ctx);
  const net = Object.values(bets.bots).reduce((a, b) => a + (Number(b.todayNet) || 0), 0);
  const desk = items.find((i) => /^Desk today/.test(i.title));
  assert.equal(desk.title, `Desk today ${M.money(net, true)}`);
  assert.match(desk.body, /0 are live/);
  const grad = [...focus.near, ...focus.research].filter((r) => r.gate?.graduated).length;
  assert.match(desk.body, new RegExp(`${grad} of ${focus.near.length + focus.research.length} have cleared`));
  assert.ok(items.some((i) => /Pay down Visa first/.test(i.title)), 'a 24.9% card beats a 4.1% cash rate');
  assert.ok(items.some((i) => /Net worth \$1,500/.test(i.title)));
  assert.ok(items.length <= 8);
  const e = M.explain('today', ctx);
  assert.equal(e.value, M.money(net, true));
  assert.match(e.source, /data\/bets\.json/);
  const s = M.summary(ctx);
  assert.equal(s.net, 1500);
  assert.equal(s.goals[0].pct, 0.15);
});

test('Nova screens: paper label, preview before change, reduced motion, no keys', () => {
  const ctx = baseCtx();
  const p = M.plan(M.interpret('budget $400 a month for groceries', ctx), ctx);
  const pend = previewHtml('n1', p, 'pending');
  assert.match(pend, /data-nv-confirm="n1"/);
  assert.match(pend, /nothing changed yet/);
  assert.doesNotMatch(pend, /data-nv-undo/);
  const done = previewHtml('n1', p, 'done');
  assert.match(done, /data-nv-undo="n1"/);
  assert.doesNotMatch(done, /data-nv-confirm/);
  const bl = blockedHtml(M.plan({ type: 'blocked.real', args: {} }, ctx));
  assert.ok(bl.includes(LIVE_READINESS_URL));
  const shell = novaHtml({ hero: { net: 1500, now: NOW }, feed: [{ kind: 'me', text: '<b>x</b>' }] });
  assert.match(shell, /PAPER · LIVE OFF/);
  assert.match(shell, /No AI keys/);
  assert.doesNotMatch(shell, /<b>x<\/b>/, 'user text is escaped');
  assert.match(novaHeroHtml({ reduced: false }), /<video[^>]+muted[^>]+loop[^>]+playsinline/);
  assert.doesNotMatch(novaHeroHtml({ reduced: true }), /<video/, 'reduced motion gets a still image');
  assert.match(briefHtml(M.briefing({ now: NOW })), /real data/);
  assert.match(novaHomeCardHtml(M.briefing({ now: NOW })), /data-nova-open/);
  assert.equal(entryHtml({ kind: 'unknown' }), '');
});

test('wiring: assets cached and small, orb on every tab, writes only on Confirm or Undo', () => {
  const sw = fs.readFileSync('sw.js', 'utf8');
  for (const f of ['engine/manager.js', 'engine/nova-view.js', 'nova/nova.webp', 'nova/nova-96.webp', 'nova/nova-happy.webp', 'nova/nova-caution.webp', 'nova/nova-think.webp', 'nova/nova-hero.webp']) assert.ok(sw.includes(`'${f}'`), f);
  for (const f of fs.readdirSync('nova')) assert.ok(fs.statSync(`nova/${f}`).size < 120000, `${f} stays small`);
  const html = fs.readFileSync('index.html', 'utf8');
  assert.match(html, /id="novaOrb"/);
  assert.match(html, /<dialog id="nova"/);
  const app = fs.readFileSync('app.js', 'utf8');
  const writes = [...app.matchAll(/novaStore\[o\.store\]\.set\(/g)].map((m) => m.index);
  const apply = app.indexOf('function novaApply'); const undo = app.indexOf('function novaUndo');
  assert.equal(writes.length, 2);
  assert.ok(writes[0] > apply && writes[0] < undo && writes[1] > undo, 'stores change only inside novaApply and novaUndo');
  assert.doesNotMatch(app.slice(app.indexOf('// ---- R9: Nova')), /fetch\(['"`]https?:/, 'Nova calls no outside service');
  const css = fs.readFileSync('styles.css', 'utf8');
  assert.match(css.slice(css.indexOf('R9: Nova')), /prefers-reduced-motion:no-preference/);
});
