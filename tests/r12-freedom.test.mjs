import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { cleanProfile, freedomPlan, moneyMoves, yearsToTarget, EXAMPLE_PROFILE, FI_MULTIPLE } from '../engine/freedom.js';
import { freedomHeroHtml, nextMoveHtml, ladderHtml, pathCardHtml } from '../engine/freedom-view.js';
import { budgetSplit, emergencyPlan, hysaCompare, payoff, payoffCompare, CHALLENGES, cleanSavings, toggleStep, challengeProgress, FDIC_SAVINGS } from '../engine/savings.js';
import { saveHtml } from '../engine/savings-view.js';

test('freedom plan: FI number is 25x yearly spending, savings rate and years add up', () => {
  const p = freedomPlan({ takeHome: 5000, spend: 4000 }, []);
  assert.equal(p.fi, 4000 * 12 * FI_MULTIPLE);
  assert.equal(Math.round(p.savingsRate * 100), 20);
  assert.ok(p.years > 30 && p.years < 45, String(p.years));
  assert.ok(p.spread[0].years > p.spread[2].years, 'a lower return takes longer');
  assert.equal(freedomPlan({}, []).ready, false);
  assert.equal(yearsToTarget(100, 0, 50), 0);
  assert.equal(yearsToTarget(0, 0, 50), null);
  assert.equal(cleanProfile({ takeHome: 'x', match: 'maybe' }).takeHome, null);
  assert.equal(cleanProfile({ match: 'maybe' }).match, 'unsure');
});

test('money moves: budget first, then cushion, match, costly debt; skips a match that is not offered', () => {
  const none = moneyMoves({}, []);
  assert.equal(none.next.id, 'budget');
  const prof = { takeHome: 4000, spend: 3000, match: 'yes', matchPct: 4, retirePct: 0 };
  assert.equal(moneyMoves(prof, []).next.id, 'starter');
  const cash = [{ kind: 'cash', balance: 2000 }];
  assert.equal(moneyMoves(prof, cash).next.id, 'match');
  const debt = [...cash, { kind: 'debt', balance: 3000, rate: 22.4, name: 'Card' }];
  assert.equal(moneyMoves({ ...prof, match: 'no' }, debt).next.id, 'debt');
  assert.equal(moneyMoves({ ...prof, match: 'no' }, [...cash, { kind: 'debt', balance: 3000, rate: 4 }]).next.id, 'emergency');
  for (const m of none.moves) assert.match(m.src.url, /^https:\/\/(www\.)?(consumerfinance|investor|irs)\.gov\//, m.id);
});

test('freedom views: example numbers are labeled, notice says not advice, no setup without numbers', () => {
  const plan = freedomPlan(EXAMPLE_PROFILE, []);
  assert.match(freedomHeroHtml(plan), /Example numbers/);
  assert.match(freedomHeroHtml(freedomPlan({}, [])), /Build my roadmap/);
  assert.match(pathCardHtml(plan), /not personal financial advice/i);
  assert.match(pathCardHtml(plan), /4% rule of thumb/);
  const m = moneyMoves(EXAMPLE_PROFILE, []);
  assert.match(nextMoveHtml(m), /data-fr-go="starter"/);
  assert.equal((ladderHtml(m).match(/class="fr-step/g) || []).length, 8);
});

test('savings planners: 50/30/20, emergency months, HYSA vs FDIC national rate', () => {
  const b = budgetSplit(4000, 3500);
  assert.deepEqual([b.needs, b.wants, b.save], [2000, 1200, 800]);
  assert.equal(b.gap, 300);
  const e = emergencyPlan({ spend: 3000, cash: 3000, monthly: 500, months: 3 });
  assert.equal(e.target, 9000); assert.equal(e.months, 12);
  const h = hysaCompare(10000, { hysa: 4.4 });
  assert.ok(Math.abs(h.hysa.interest - 440) < 1);
  assert.ok(Math.abs(h.national.interest - 39) < 1);
  assert.equal(FDIC_SAVINGS.rate, 0.39);
  assert.match(FDIC_SAVINGS.url, /fdic\.gov/);
});

test('debt payoff: avalanche never costs more interest than snowball; zero debts is done', () => {
  const debts = [{ name: 'Card', balance: 5000, apr: 24, min: 150 }, { name: 'Car', balance: 2000, apr: 7, min: 100 }, { name: 'Store', balance: 600, apr: 29.9, min: 30 }];
  const c = payoffCompare(debts, 200);
  assert.ok(c.avalanche.interest <= c.snowball.interest + 0.01);
  assert.equal(c.avalanche.order[0], 'Store');
  assert.equal(c.snowball.order[0], 'Store');
  assert.equal(payoff([], 100).months, 0);
  const never = payoff([{ name: 'X', balance: 10000, apr: 30, min: 10 }], 0);
  assert.equal(never.ok, false, 'a minimum below the interest never pays off');
});

test('savings challenges: toggling a step saves progress; the 52-week sums to $1,378', () => {
  const c = CHALLENGES.find((x) => x.id === 'week52');
  const total = Array.from({ length: 52 }, (_, i) => c.amount(i)).reduce((a, b) => a + b, 0);
  assert.equal(total, 1378);
  let st = toggleStep({}, 'week52', 0); st = toggleStep(st, 'week52', 4);
  assert.deepEqual(st.challenges.week52.done, [0, 4]);
  assert.equal(challengeProgress(c, st.challenges.week52).saved, 6);
  st = toggleStep(st, 'week52', 4);
  assert.deepEqual(st.challenges.week52.done, [0]);
  assert.deepEqual(cleanSavings({ challenges: { week52: { done: [99, -1, 'x'] } } }).challenges.week52.done, []);
});

test('save tab renders every planner with its source', () => {
  const base = { profile: { takeHome: 4000, spend: 3000 }, cash: 1000, store: cleanSavings({}), rates: { hysa: { rate: 4.4 }, rows: [{ label: 'Top high-yield savings', rate: 4.4, source: 'Bankrate, Dec 1, 2026' }] } };
  assert.match(saveHtml({ ...base, seg: 'budget' }), /consumerfinance\.gov/);
  assert.match(saveHtml({ ...base, seg: 'emergency' }), /emergency-fund/);
  assert.match(saveHtml({ ...base, seg: 'hysa' }), /fdic\.gov/);
  assert.match(saveHtml({ ...base, seg: 'debt', acctDebts: [{ name: 'Card', balance: 900, apr: 22, min: 0 }] }), /Avalanche/);
  assert.match(saveHtml({ ...base, seg: 'challenges' }), /data-sv-step="week52:51"/);
});

test('Home leads with the roadmap, not the bot desk; the bets snapshot is not loaded on Home', () => {
  const app = fs.readFileSync('app.js', 'utf8');
  const hub = app.slice(app.indexOf('function hubView() {'), app.indexOf('function homeQuick()'));
  assert.doesNotMatch(hub, /loadBets\(/);
  assert.match(hub, /freedomHeroHtml\(/);
  assert.match(app, /if \(ui\.bets \|\| groupOf\(ui\.tab\) === 'desk'\) loadBets\(true\)/);
  for (const f of ['engine/freedom.js', 'engine/savings.js', 'engine/freedom-view.js', 'engine/savings-view.js']) {
    const src = fs.readFileSync(f, 'utf8');
    assert.doesNotMatch(src, /fetch\(|placeOrder|liveExecution|localStorage/, f);
  }
  const html = fs.readFileSync('index.html', 'utf8');
  assert.match(html, /class="hdr-go" data-go="desk"/);
});
