import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { futureValue, feeDrag, behaviorGap, geoMean, assetStats, lumpVsDca, lumpWinShare, monthlyRate, historyPath } from '../engine/timemachine.js';
import { fitResult, FIT_QUESTIONS } from '../engine/fit-quiz.js';
import { LESSONS, LESSON_XP, answerLesson, learnProgress } from '../engine/lessons.js';
import { callStreak, emptyTrainer } from '../engine/trainer.js';
import { NAV_TABS, groupOf, knownTab, tabFor, shortcutFor, DESK_SEGS } from '../engine/layout.js';
import { parseCurveXml, parseIbond, parseAuctions, parseCpi, trimYields, boardRows, realRate, LLAMA_FEATURED } from '../engine/rates.js';
import { netWorth, cleanAccount, goalProgress, cleanGoal, priciestDebt } from '../engine/money.js';
import { AVENUES } from '../engine/avenues.js';
import { hubHtml, rateBoardHtml, avenuesHtml, fitSheetHtml, learnHtml, timeMachineHtml, meTopHtml, COMPLIANCE, NOTICE, dateBadge } from '../engine/money-views.js';

const returns = JSON.parse(fs.readFileSync('data/returns.json', 'utf8'));
const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b} (±${tol})`);

test('compounding matches the study: $200/month for 30 years', () => {
  near(futureValue({ monthly: 200, years: 30, rate: 0.1002 }).value, 414169, 5);
  near(futureValue({ monthly: 200, years: 30, rate: 0.0663 }).value, 218532, 5);
  near(futureValue({ monthly: 200, years: 30, rate: 0.0337 }).value, 123139, 5);
  assert.equal(futureValue({ monthly: 200, years: 30, rate: 0.1 }).paidIn, 72000);
  // zero rate is just the deposits; a lump sum compounds annually-equivalent
  assert.equal(futureValue({ start: 100, monthly: 10, years: 2, rate: 0 }).value, 340);
  near(futureValue({ start: 1000, years: 10, rate: 0.07 }).value, 1000 * 1.07 ** 10, 1e-6);
  near((1 + monthlyRate(0.1)) ** 12, 1.1, 1e-12);
});

test('fee drag and the behavior gap match the study', () => {
  const [a, b, c] = feeDrag({ amount: 10000, years: 30, gross: 0.07, fees: [0.0003, 0.0025, 0.01] }).map((r) => r.value);
  near(a, 75485, 1); near(b, 70964, 1); near(c, 57435, 1);
  const g = behaviorGap({ amount: 10000, years: 30 });
  near(g.fundValue, 106370, 1); near(g.investorValue, 76123, 1);
});

test('returns.json is the Damodaran 1928-2025 file and its averages match the study', () => {
  assert.equal(returns.start, 1928); assert.equal(returns.end, 2025);
  assert.match(returns.source, /Damodaran/); assert.match(returns.url, /stern\.nyu\.edu/);
  for (const k of ['sp500', 'tbill', 'tbond', 'baa', 'realestate', 'gold', 'cpi']) assert.equal(returns.series[k].length, 98, k);
  near(geoMean(returns, 'sp500') * 100, 10.02, 0.005);
  near(geoMean(returns, 'baa') * 100, 6.63, 0.005);
  near(geoMean(returns, 'tbill') * 100, 3.37, 0.005);
  near(geoMean(returns, 'tbond') * 100, 4.53, 0.006);
  near(geoMean(returns, 'gold') * 100, 5.61, 0.005);
  near(geoMean(returns, 'sp500', 1976, 2025) * 100, 11.92, 0.005);
  near(geoMean(returns, 'sp500', 2016, 2025) * 100, 14.68, 0.005);
  const s = assetStats(returns, 'sp500');
  assert.equal(s.worstYear, 1931); near(s.worst * 100, -43.8, 0.05); near(s.sd * 100, 19.4, 0.05); assert.equal(Math.round(s.negShare * 100), 27);
});

test('lump sum vs DCA on known data', () => {
  // A tiny made-up file: +10%, -10%, +10%, bills 0%.
  const doc = { start: 2000, end: 2002, series: { x: [0.1, -0.1, 0.1], tbill: [0, 0, 0] } };
  const r = lumpVsDca(doc, 'x', 2000, 3, 300, 3);
  near(r.lump, 300 * 1.1 * 0.9 * 1.1, 1e-9);
  near(r.dca, ((100 * 1.1 + 100) * 0.9 + 100) * 1.1, 1e-9);
  assert.equal(r.lumpWins, r.lump > r.dca);
  assert.equal(lumpVsDca(doc, 'x', 2001, 3, 1, 3), null, 'window past the data');
  const share = lumpWinShare(returns, 'sp500', 10, 3);
  assert.equal(share.n, 89);
  assert.ok(share.share > 0.6 && share.share < 0.85, `lump wins most of the time (${share.share})`);
  const path = historyPath(returns, 'sp500', 2008, 1, 100);
  near(path[1].value, 100 * (1 + returns.series.sp500[2008 - 1928]), 1e-9);
});

test('the fit quiz maps answers to investment types and lessons only', () => {
  const ids = new Set(AVENUES.map((a) => a.id));
  const debt = fitResult({ debt: 'yes', buffer: 'no', match: 'no', horizon: 'long', drop: 'hold', time: 'none', fun: 'yes' });
  assert.equal(debt.steps[0].avenues[0], 'debt', 'debt goes first');
  assert.equal(debt.lottery, null, 'no lottery money while carrying debt');
  const short = fitResult({ debt: 'no', buffer: 'yes', match: 'no', horizon: 'short', drop: 'buy', time: 'lots', fun: 'no' });
  assert.ok(short.steps.every((s) => s.avenues.every((a) => AVENUES.find((x) => x.id === a).type === 'cash')), 'under 3 years is cash only');
  const long = fitResult({ debt: 'no', buffer: 'yes', match: 'yes', horizon: 'long', drop: 'hold', time: 'none', fun: 'yes' });
  assert.deepEqual(long.steps.map((s) => s.avenues[0]), ['match', 'index', 'retire']);
  assert.ok(long.lottery.avenues.includes('memes') && /lottery/i.test(long.lottery.why));
  assert.ok(long.complete);
  const cautious = fitResult({ debt: 'no', buffer: 'some', horizon: 'mid', drop: 'sell' });
  assert.deepEqual(cautious.steps.map((s) => s.avenues[0]), ['hysa', 'bonds']);
  for (const r of [debt, short, long, cautious]) for (const s of r.steps) {
    for (const a of s.avenues) assert.ok(ids.has(a), a);
    assert.ok(LESSONS.some((l) => l.id === s.lesson), s.lesson);
    const caps = (s.why.match(/\b[A-Z]{2,5}\b/g) || []).filter((w) => !['APR', 'G', 'ETF', 'FDIC'].includes(w));
    assert.deepEqual(caps, [], 'no tickers');
    assert.doesNotMatch(s.why, /\bbuy\b/i, 'no buy calls');
  }
  // memecoins and prediction markets never appear as a main step
  for (const r of [debt, short, long, cautious]) assert.ok(r.steps.every((s) => !s.avenues.some((a) => AVENUES.find((x) => x.id === a).lottery)));
  assert.equal(FIT_QUESTIONS.length, 7);
});

test('lessons award XP once and count as a streak day', () => {
  assert.equal(LESSONS.length, 10);
  for (const l of LESSONS) { assert.ok(l.source.url.startsWith('https://'), l.id); assert.ok(l.answer < l.options.length); }
  const book = emptyTrainer();
  const t = Date.parse('2026-11-26T15:00:00Z');
  assert.deepEqual(answerLesson(book, 'debt', 0, t), { ok: true, right: false, xp: 0 });
  assert.equal(book.xp, 0);
  const first = answerLesson(book, 'debt', 1, t);
  assert.equal(first.xp, LESSON_XP); assert.equal(book.xp, LESSON_XP);
  assert.equal(answerLesson(book, 'debt', 1, t + 86400e3).xp, 0, 'no XP on a retake');
  assert.equal(book.xp, LESSON_XP);
  const s = callStreak(book, t + 86400e3, 0);
  assert.equal(s.days, 2); assert.equal(s.learnedToday, true); assert.equal(s.calledToday, false);
  const p = learnProgress(book);
  assert.equal(p.done, 1); assert.equal(p.next.id, 'emergency');
  assert.equal(answerLesson(book, 'nope', 0, t).ok, false);
});

test('nav: freedom tabs first, old ids keep their group, the Trading lab returns to the last page', () => {
  assert.deepEqual([...NAV_TABS], ['hub', 'save', 'earn', 'grow', 'learn', 'desk', 'me']);
  assert.equal(groupOf('save'), 'save');
  for (const t of ['home', 'bets', 'coins', 'brain', 'train', 'arena', 'calendar', 'predict', 'score', 'agents', 'activity', 'more']) { assert.equal(groupOf(t), 'desk', t); assert.ok(knownTab(t)); }
  assert.equal(groupOf('settings'), 'me');
  assert.equal(groupOf('nope'), 'hub'); assert.equal(knownTab('nope'), false);
  assert.equal(tabFor('desk', 'bets'), 'bets'); assert.equal(tabFor('desk', 'hub'), 'home'); assert.equal(tabFor('grow'), 'grow');
  assert.deepEqual([...DESK_SEGS], ['home', 'office', 'bets', 'coins', 'brain']);
  for (const t of ['office', 'ladder']) assert.equal(groupOf(t), 'desk', t);
  for (const t of ['trust', 'status']) assert.equal(groupOf(t), 'me', t);
  assert.deepEqual(shortcutFor({ key: '6' }), { type: 'tab', tab: 'desk' });
  assert.deepEqual(shortcutFor({ key: 'b' }), { type: 'tab', tab: 'bets' });
  const app = fs.readFileSync('app.js', 'utf8');
  assert.match(app, /const ui = \{ tab: 'hub'/);
  assert.match(app, /ui\.tab = tabFor\(b\.dataset\.tab, ui\.deskLast\)/);
  assert.match(app, /knownTab\(want\) \? want : 'hub'/, 'old ?tab= links still land');
  const html = fs.readFileSync('index.html', 'utf8');
  for (const [t, l] of [['hub', 'Home'], ['save', 'Save'], ['earn', 'Earn'], ['grow', 'Invest'], ['learn', 'Learn'], ['desk', 'Trading lab'], ['me', 'Me']]) assert.match(html, new RegExp(`data-tab="${t}"[^>]*>.*${l}<kbd>`));
});

const XML = `<feed><entry><content><m:properties><d:NEW_DATE m:type="Edm.DateTime">2026-11-24T00:00:00</d:NEW_DATE><d:BC_1MONTH m:type="Edm.Double">4.30</d:BC_1MONTH><d:BC_3MONTH m:type="Edm.Double">4.33</d:BC_3MONTH><d:BC_10YEAR m:type="Edm.Double">4.80</d:BC_10YEAR></m:properties></content></entry><entry><content><m:properties><d:NEW_DATE m:type="Edm.DateTime">2026-11-25T00:00:00</d:NEW_DATE><d:BC_1MONTH m:type="Edm.Double">4.31</d:BC_1MONTH><d:BC_3MONTH m:type="Edm.Double">4.34</d:BC_3MONTH><d:BC_1YEAR m:type="Edm.Double">4.56</d:BC_1YEAR><d:BC_10YEAR m:type="Edm.Double">4.85</d:BC_10YEAR><d:BC_30YEAR m:type="Edm.Double">5.24</d:BC_30YEAR></m:properties></content></entry></feed>`;

test('rate parsers: Treasury curve, I bond, auctions, CPI', () => {
  const c = parseCurveXml(XML);
  assert.equal(c.date, '2026-11-25');
  assert.deepEqual(c.points.map((p) => p.term), ['1M', '3M', '1Y', '10Y', '30Y']);
  assert.equal(c.points[1].rate, 4.34);
  assert.equal(parseCurveXml('<feed></feed>'), null);
  const ib = parseIbond({ data: [{ earning_period_start: '2026-11-01', earning_period_end: '2027-04-30', fixed_rate: '1.40', semi_annual_inflation_rate: '2.03', combined_rate: '5.51' }] });
  assert.deepEqual([ib.composite, ib.fixed, ib.from], [5.51, 1.4, '2026-11-01']);
  assert.equal(parseIbond({ data: [] }), null);
  const au = parseAuctions({ data: [{ security_term: '4-Week', auction_date: '2026-11-24', high_investment_rate: 'null' }, { security_term: '17-Week', auction_date: '2026-10-15', high_investment_rate: '4.313' }, { security_term: '4-Week', auction_date: '2026-10-14', high_investment_rate: '4.29' }, { security_term: '4-Week', auction_date: '2026-10-07', high_investment_rate: '4.30' }] });
  assert.deepEqual(au.map((a) => [a.term, a.rate]), [['4-Week', 4.29], ['17-Week', 4.313]], 'null rates skipped, newest per term, shortest first');
  const cpi = parseCpi({ Results: { series: [{ data: [{ year: '2026', period: 'M10', periodName: 'October', value: '337.511' }, { year: '2026', period: 'M09', value: '336.9' }, { year: '2025', period: 'M10', periodName: 'October', value: '327.0' }, { year: '2025', period: 'M13', value: '1' }] }] } });
  near(cpi.yoy, (337.511 / 327 - 1) * 100, 1e-9);
  assert.equal(cpi.label, 'October 2026');
  assert.equal(parseCpi({}), null);
  // BLS prints "-" for a month it never published (October 2025): fall back to
  // the newest month with a year-ago value instead of returning NaN or nothing.
  const gap = parseCpi({ Results: { series: [{ data: [{ year: '2026', period: 'M10', periodName: 'October', value: '337.511' }, { year: '2026', period: 'M09', periodName: 'September', value: '336.940' }, { year: '2025', period: 'M10', value: '-' }, { year: '2025', period: 'M09', value: '324.800' }] }] } });
  assert.equal(gap.label, 'September 2026');
  near(gap.yoy, (336.94 / 324.8 - 1) * 100, 1e-9);
  near(realRate(4.4, 3), (1.044 / 1.03 - 1) * 100, 1e-9);
});

test('the runner trims DefiLlama pools to the cited pools and big single-asset stables', () => {
  const pools = [
    ...LLAMA_FEATURED.map((f, i) => ({ pool: f.pool, project: 'p', chain: 'Ethereum', symbol: 'S' + i, tvlUsd: 1e9, apy: 3 + i, stablecoin: false, exposure: 'single' })),
    { pool: 'big', project: 'sky', chain: 'Ethereum', symbol: 'SUSDS', tvlUsd: 5e9, apy: 3.8, stablecoin: true, exposure: 'single' },
    { pool: 'lp', project: 'curve', chain: 'Ethereum', symbol: 'USDC-USDT', tvlUsd: 6e9, apy: 2, stablecoin: true, exposure: 'multi' },
    { pool: 'tiny', project: 'x', chain: 'Base', symbol: 'USDC', tvlUsd: 1e6, apy: 40, stablecoin: true, exposure: 'single' },
  ];
  const doc = trimYields({ data: pools }, { now: '2026-11-26T19:00:00Z' });
  assert.equal(doc.featured.length, 4);
  assert.deepEqual(doc.stables.map((s) => s.pool), ['big']);
  assert.ok(JSON.stringify(doc).length < 5000);
  const committed = JSON.parse(fs.readFileSync('data/yields.json', 'utf8'));
  assert.equal(committed.schema, 'grokdesk.yields.v1');
  assert.ok(committed.featured.length >= 1);
  const rows = boardRows({ curve: parseCurveXml(XML), ibond: { composite: 5.51, fixed: 1.4, from: '2026-11-01' }, curated: JSON.parse(fs.readFileSync('data/rates-curated.json', 'utf8')), yields: doc });
  assert.ok(rows.every((r) => r.source && r.url && r.asOf), 'every row is sourced and dated');
  assert.ok(rows.find((r) => r.id === 't3m').live);
  assert.equal(rows.find((r) => r.id === 'hysa').live, false);
  const push = fs.readFileSync('runner/push-snapshot.sh', 'utf8');
  assert.match(push, /data\/yields\.json/);
  assert.match(fs.readFileSync('runner/daily-jobs.mjs', 'utf8'), /yields-snapshot\.mjs/);
});

test('money: net worth, goals and the debt-first nudge stay on the device', () => {
  const accts = [cleanAccount({ kind: 'cash', balance: 4000 }), cleanAccount({ kind: 'investments', balance: 10000 }), cleanAccount({ kind: 'crypto', balance: 500 }), cleanAccount({ kind: 'debt', balance: 2500, rate: 24 }), cleanAccount({ kind: 'debt', balance: 9000, rate: 6 })];
  const nw = netWorth(accts);
  assert.equal(nw.assets, 14500); assert.equal(nw.debts, 11500); assert.equal(nw.net, 3000);
  assert.equal(priciestDebt(accts).rate, 24);
  assert.equal(goalProgress(cleanGoal({ source: 'cash', target: 8000 }), accts).pct, 0.5);
  const df = goalProgress(cleanGoal({ source: 'debtfree', target: 1, startDebt: 23000 }), accts);
  assert.equal(df.pct, 0.5);
  assert.equal(cleanAccount({ kind: 'debt', balance: -50 }).balance, 50);
  const app = fs.readFileSync('app.js', 'utf8');
  assert.match(app, /localStorage\.setItem\('gd\.accounts'/);
  assert.doesNotMatch(app.slice(app.indexOf('Money hub 2.0: Home, Grow')), /fetch\([^)]*accounts/, 'accounts never leave the browser');
});

test('views: sourced, dated, with the notice; avenues carry loss odds', () => {
  const hub = hubHtml({ nw: netWorth([]), accounts: [], goals: [], brief: { chips: [{ k: '3-mo T-bill', v: '4.34%' }] } });
  assert.match(hub, /Net worth/); assert.match(hub, /on this device/); assert.match(hub, new RegExp(NOTICE));
  const board = rateBoardHtml({ rows: boardRows({ curve: parseCurveXml(XML), curated: JSON.parse(fs.readFileSync('data/rates-curated.json', 'utf8')) }), curve: parseCurveXml(XML), now: Date.parse('2026-11-26T12:00:00Z') });
  assert.match(board, /class="fresh is-live"/); assert.match(board, /hand-kept/); assert.match(board, /Best safe cash rate/);
  assert.match(board, /4\.40%/);
  assert.match(dateBadge('2026-10-01', { now: Date.parse('2026-11-26T12:00:00Z') }), /is-stale/);
  for (const a of AVENUES) {
    assert.ok(a.sources.length && a.sources.every((s) => /^https:\/\//.test(s.url) && s.asOf), a.id);
    assert.ok(a.odds && a.lose && a.how && a.ret && a.min && a.liquidity && a.effort, a.id);
    assert.ok(a.risk >= 1 && a.risk <= 5);
  }
  assert.ok(AVENUES.filter((a) => a.lottery).map((a) => a.id).includes('memes'));
  assert.match(avenuesHtml({ open: 'av:memes' }), /98\.6%/);
  assert.match(fitSheetHtml({}), /Any credit card/);
  assert.match(fitSheetHtml(Object.fromEntries(FIT_QUESTIONS.map((q) => [q.id, q.a[0][0]])), fitResult({ debt: 'yes' })), /never a specific security/);
  assert.match(learnHtml({ progress: learnProgress(emptyTrainer()), streak: { days: 0 } }), /0<small>\/10/);
  const tm = timeMachineHtml({ mode: 'grow', asset: 'sp500', start: 0, monthly: 200, years: 30 }, returns);
  assert.match(tm, /\$413,986/); assert.match(tm, /history, not a forecast/);
  assert.match(timeMachineHtml({ mode: 'fees', fee: 1, amount: 10000, years: 30 }, returns), /\$57,435/);
  assert.match(timeMachineHtml({ mode: 'gap', gap: 1.2, amount: 10000, years: 30 }, returns), /\$106,370/);
  const me = meTopHtml({});
  assert.match(me, /Not financial advice · educational · paper only/); assert.match(me, /ia-6050\.pdf/);
  assert.match(COMPLIANCE, /never to specific securities/);
});
