// Round 8: AI Desk office, bot ladder, Draft a bet, follow, trust and data status.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { officeRoster, officeCounts, ladderOf, botState, officeHtml, ladderHtml, officeBotSheetHtml, hueShift, STAGES } from '../engine/office.js';
import { draftBet, draftSheetHtml, recordOf } from '../engine/draft.js';
import { cleanFollows, toggleBot, toggleCoin, loadFollows, saveFollows, followEvents, FOLLOW_KEY } from '../engine/follow.js';
import { PROMISES, trustHtml, feedStatus, dataFeeds, statusHtml } from '../engine/trust-view.js';
import { kalshiTakerFee } from '../engine/kalshi.js';
import { LIVE_ENABLED, LIVE_PROOF } from '../engine/mode.js';

const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const bets = read('data/bets.json');
const focus = read('data/focus.json');
const settings = read('data/settings.json');
const NOW = Date.parse(bets.generatedAt);
const gateRows = [...focus.near, ...focus.research];
const benchIds = new Set([...focus.benched, ...focus.rolled].map((r) => (typeof r === 'string' ? r : r.id)));

test('ladder state comes from the real gate data, and live is locked for every bot', () => {
  const roster = officeRoster({ betsDoc: bets, focus, settings, now: NOW, since: '2026-11-19T04:20:29Z' });
  assert.ok(roster.length >= Object.keys(bets.bots).length, 'every bot with a record is in the office');
  assert.equal(LIVE_ENABLED, false);
  for (const r of roster) {
    const l = r.ladder;
    assert.equal(l.live.locked, true, r.id);
    assert.equal(l.live.enabled, false, r.id);
    assert.ok(l.outside.every((o) => o.met === false), 'the steps outside the app are never shown as met');
    const row = gateRows.find((x) => x.id === r.id);
    const gate = l.req.find((q) => q.id === 'gate');
    assert.equal(gate.met, !!row?.gate?.graduated, `${r.id} gate mirrors focus.json`);
    if (row) {
      assert.equal(l.forwardN, row.gate.forwardN, `${r.id} forward n is the gate's`);
      assert.equal(l.cleared, Math.min(row.gate.windows, row.gate.cleared));
      assert.equal(l.req.find((q) => q.id === 'lines').met, row.gate.forwardN >= LIVE_PROOF.minLines);
      assert.equal(l.req.find((q) => q.id === 'edge').met, row.mean > 0 && row.lo > 0, `${r.id} edge needs mean and lower bound above 0`);
    }
    assert.equal(l.benched, benchIds.has(r.id), `${r.id} bench mirrors focus.json`);
    assert.equal(r.state.id === 'benched', benchIds.has(r.id) && !settings.killSwitch && !(settings.paused || []).includes(r.id));
    assert.equal(l.stage, (bets.bots[r.id]?.n || row?.gate?.forwardN || 0) > 0 ? 'paper' : 'backtest');
    assert.ok(l.stage !== 'live');
  }
  const c = officeCounts(roster);
  assert.equal(c.live, 0);
  assert.equal(Math.round(c.todayNet * 100), Math.round(Object.values(bets.bots).reduce((s, b) => s + b.todayNet, 0) * 100), 'today P&L is the bots\' own after-fee totals');
  const html = ladderHtml({ roster });
  assert.match(html, /0<\/b> live/);
  assert.match(html, /never promotes a bot/);
  const graduated = gateRows.filter((r) => r.gate.graduated).length;
  assert.match(html, new RegExp(`<b>${graduated}</b> cleared the edge gate`));
});

test('a backtest never moves a bot up, and a graduated gate still leaves live locked', () => {
  const bt = { inSample: { n: 500, mean: 0.5 }, outSample: { n: 300, mean: 0.4 } };
  const f = { near: [{ id: 'x', addedAt: '2026-11-01T00:00:00Z', mean: 0.2, lo: 0.1, gate: { forwardN: 0, windows: 0, cleared: 0, need: 3, graduated: false }, backtest: bt }], research: [], benched: [], rolled: [] };
  const l = ladderOf({ id: 'x', n: 0 }, { focus: f, now: Date.parse('2026-12-01T00:00:00Z') });
  assert.equal(l.stage, 'backtest');
  assert.equal(l.req.find((q) => q.id === 'lines').met, false);
  assert.equal(l.req.find((q) => q.id === 'gate').met, false);
  assert.equal(l.days, 0, 'days only count once forward lines exist');
  const g = { ...f, near: [{ ...f.near[0], gate: { forwardN: 400, windows: 4, cleared: 4, need: 3, graduated: true } }] };
  const l2 = ladderOf({ id: 'x', n: 400 }, { focus: g, now: Date.parse('2026-12-01T00:00:00Z') });
  assert.equal(l2.stage, 'paper');
  assert.equal(l2.metIn, 4);
  assert.equal(l2.live.locked, true);
  assert.ok(l2.outside.every((o) => !o.met));
  assert.match(ladderHtml({ roster: [{ id: 'x', accent: '#3dff9a', icon: '•', ladder: l2 }], open: 'x' }), /Then, outside the app/);
});

test('daily loss limit and states read the real settings', () => {
  const b = { id: 'mom', n: 10, open: 0, lastAt: '2026-12-01T10:00:00Z' };
  const now = Date.parse('2026-12-01T10:30:00Z');
  assert.equal(botState(b, { now }).id, 'working');
  assert.equal(botState(b, { now: now + 3 * 3600e3 }).id, 'idle');
  assert.equal(botState(b, { settings: { killSwitch: true }, now }).id, 'paused');
  assert.equal(botState(b, { settings: { paused: ['mom'] }, now }).id, 'paused');
  assert.equal(botState(b, { focus: { rolled: [{ id: 'mom' }] }, now }).id, 'benched');
  assert.match(ladderOf(b, { settings: { dailyLossCap: 25 } }).lossLimit.text, /−\$25\.00/);
  assert.equal(ladderOf(b, { settings: { dailyLossCap: null } }).lossLimit.set, false);
  assert.equal(STAGES.map((s) => s.id).join(), 'backtest,paper,live');
});

test('office cards label every bot as a paper bot, with no people', () => {
  const roster = officeRoster({ betsDoc: bets, focus, settings, now: NOW });
  const html = officeHtml({ roster });
  assert.equal((html.match(/class="ofc /g) || []).length, roster.length);
  assert.equal((html.match(/Paper bot · /g) || []).length, roster.length);
  assert.match(html, /No people, no copied trades, no real money/);
  assert.doesNotMatch(html, /trader of the|top trader|copy trade|leverage \d/i);
  assert.match(officeBotSheetHtml(roster[0]), /rule-based, not a person/);
  assert.match(officeHtml({ roster: [] }), /empty-state/);
  assert.equal(hueShift('#3dff9a'), -6);
});

const market = (over = {}) => ({ ticker: 'KXBTC15M-26DEC011000-00', series: 'KXBTC15M', title: 'BTC price up in next 15 mins?', floorStrike: 60000, yesBid: 0.6, yesAsk: 0.62, noBid: 0.37, noAsk: 0.39, closeTime: '2026-12-01T15:00:00Z', result: '', ...over });

test('draft: the ticket uses the real Kalshi fee math and defaults to skip without a proven edge', () => {
  const now = Date.parse('2026-12-01T14:52:00Z'); // 8 minutes left: revert + mom windows
  const m = market();
  const docBefore = JSON.stringify({ bets, focus });
  const d = draftBet({ markets: [m], now, spots: { BTC: { px: 60100, source: 'Coinbase' } }, betsDoc: bets, focus });
  assert.equal(JSON.stringify({ bets, focus }), docBefore, 'drafting changes nothing');
  assert.equal(d.ok, true);
  assert.equal(d.paper, true);
  const t = d.ticket;
  assert.equal(t.contracts, Math.floor(2 / d.ask));
  assert.equal(t.fee, kalshiTakerFee(d.ask, t.contracts));
  assert.ok(Math.abs(t.fee - Math.ceil(0.07 * t.contracts * d.ask * (1 - d.ask) * 100 - 1e-7) / 100) < 1e-9);
  assert.ok(Math.abs(t.breakEven - (d.ask + t.fee / t.contracts)) < 1e-12);
  assert.ok(Math.abs(t.maxLoss + (t.contracts * d.ask + t.fee)) < 1e-9);
  const rec = recordOf(bets, focus, d.rule);
  assert.equal(d.record.n, rec.n);
  assert.equal(d.verdict, 'skip', 'no bot has cleared the gate, so the honest draft is skip');
  assert.ok(d.warnings.some((w) => /edge gate/.test(w)));
  assert.ok(d.reasons.some((r) => /break even/.test(r)));
  assert.ok(d.confidence >= 51 && d.confidence <= 99);
  const html = draftSheetHtml(d);
  assert.match(html, /data-draft-confirm=/);
  assert.match(html, /Nothing is recorded until you tap Confirm/);
  assert.match(html, /PAPER · LIVE OFF/);
  assert.doesNotMatch(draftSheetHtml(d, { confirmed: true }), /data-draft-confirm/);
});

test('draft: consider only when the bot behind the idea cleared the gate with a positive bound', () => {
  const now = Date.parse('2026-12-01T14:52:00Z');
  const fakeBets = { bots: { mom: { id: 'mom', n: 400, net: 40, wins: 220 }, revert: { id: 'revert', n: 400, net: -40 } } };
  const fakeFocus = { near: [{ id: 'mom', mean: 0.1, lo: 0.02, gate: { forwardN: 400, windows: 4, cleared: 4, need: 3, graduated: true } }], research: [], benched: [], rolled: [] };
  const d = draftBet({ markets: [market()], now, spots: { BTC: { px: 60100, source: 'Coinbase' } }, betsDoc: fakeBets, focus: fakeFocus });
  assert.equal(d.rule, 'mom', 'the best-backed idea wins');
  assert.equal(d.side, 'yes');
  assert.equal(d.verdict, 'consider');
  const blocked = draftBet({ markets: [market()], now, spots: { BTC: { px: 60100, source: 'Coinbase' } }, betsDoc: fakeBets, focus: fakeFocus, settings: { killSwitch: true } });
  assert.equal(blocked.verdict, 'skip', 'the kill switch turns a draft into skip');
  assert.equal(draftBet({ markets: [market()], now: Date.parse('2026-12-01T14:59:00Z') }).why, 'no-window');
  assert.equal(draftBet({ markets: [market({ yesAsk: 0.5, noAsk: 0.51, yesBid: 0.49, noBid: 0.48 })], now: Date.parse('2026-12-01T14:57:30Z') }).why, 'no-signal');
  const src = fs.readFileSync('engine/draft.js', 'utf8');
  assert.doesNotMatch(src, /placeTrainerCall|fetch\(|localStorage/, 'the draft module cannot record or send anything');
});

test('follows persist on the device, clean bad input, and never replay history', () => {
  const mem = new Map();
  const storage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
  assert.deepEqual(loadFollows(storage), { bots: [], coins: [] });
  let f = toggleBot(loadFollows(storage), 'mom-settle');
  f = toggleCoin(f, '3SGauSDD9jduJyAnsCHk4x3ssE1DXRn8vFePCmhSpump', 'PEGE');
  f = toggleBot(f, '<script>');
  saveFollows(storage, f);
  assert.deepEqual(JSON.parse(mem.get(FOLLOW_KEY)), { bots: ['mom-settle'], coins: [{ ca: '3SGauSDD9jduJyAnsCHk4x3ssE1DXRn8vFePCmhSpump', symbol: 'PEGE' }] });
  assert.deepEqual(loadFollows(storage), f);
  assert.deepEqual(toggleBot(f, 'mom-settle').bots, []);
  assert.deepEqual(cleanFollows({ bots: ['a', 'a', 7], coins: [{ ca: 'short' }] }), { bots: ['a'], coins: [] });
  mem.set(FOLLOW_KEY, '{broken');
  assert.deepEqual(loadFollows(storage), { bots: [], coins: [] });

  const rows = [{ bot: 'mom-settle', settledAt: '2026-12-01T10:00:00Z', pnl: 0.5, fees: 0.03, won: true }];
  const first = followEvents({ bots: ['mom-settle'] }, { betsDoc: { recent: rows } }, {}, 1);
  assert.equal(first.events.length, 0, 'the first check only records where things stand');
  const next = [...rows, { bot: 'mom-settle', settledAt: '2026-12-01T10:15:00Z', pnl: -2.05, fees: 0.05, won: false }, { bot: 'mom-settle', settledAt: '2026-12-01T10:16:00Z', pnl: 0.4, fees: 0.04, won: true }, { bot: 'flip', settledAt: '2026-12-01T10:16:00Z', pnl: 1, won: true }];
  const second = followEvents({ bots: ['mom-settle'] }, { betsDoc: { recent: next } }, first.memory, 2);
  assert.equal(second.events.length, 1, 'one summary per bot per check');
  assert.match(second.events[0].title, /2 lines settled, −\$1\.65/);
  assert.match(second.events[0].body, /Paper bot/);
  assert.equal(second.events[0].type, 'follow');
  assert.equal(followEvents({ bots: ['mom-settle'] }, { betsDoc: { recent: next } }, second.memory, 3).events.length, 0, 'no repeats');

  const cw = { log: [{ id: 'p1', ca: '3SGauSDD9jduJyAnsCHk4x3ssE1DXRn8vFePCmhSpump', symbol: 'PEGE', marks: { m15: { net: -0.12 } } }] };
  const c1 = followEvents({ coins: [{ ca: '3SGauSDD9jduJyAnsCHk4x3ssE1DXRn8vFePCmhSpump' }] }, { coinWatch: cw }, {}, 1);
  assert.equal(c1.events.length, 0);
  cw.log[0].marks.h1 = { net: 0.05 };
  const c2 = followEvents({ coins: [{ ca: '3SGauSDD9jduJyAnsCHk4x3ssE1DXRn8vFePCmhSpump' }] }, { coinWatch: cw }, c1.memory, 2);
  assert.equal(c2.events.length, 1);
  assert.match(c2.events[0].title, /\$PEGE pick, 1 hour later: 5\.0%/);
  assert.match(c2.events[0].body, /1\.25% fee each way/);
});

test('trust page states the promises in plain words; data status uses each feed\'s pace', () => {
  const ids = PROMISES.map((p) => p.id);
  for (const k of ['paper', 'custody', 'fees', 'bots', 'leverage', 'gate', 'sources', 'advice']) assert.ok(ids.includes(k), k);
  const html = trustHtml({ liveCount: 0, botCount: 32 });
  for (const re of [/No fake traders/, /No leverage/, /never hold your money/i, /0\.07 × C × P × \(1 − P\)/, /1\.25% each way/, /github\.com\/kodie4004-coder\/grok-desk-paper/, /Not financial advice/, /<b>0<\/b> bots live/]) assert.match(html, re);
  const now = Date.parse('2026-12-01T15:00:00Z');
  assert.equal(feedStatus({ id: 'k', name: 'K', at: now - 5 * 60e3, freshMs: 20 * 60e3, staleMs: 60 * 60e3 }, now).tone, 'g');
  assert.equal(feedStatus({ id: 'k', name: 'K', at: now - 30 * 60e3, freshMs: 20 * 60e3, staleMs: 60 * 60e3 }, now).tone, 'y');
  assert.equal(feedStatus({ id: 'k', name: 'K', at: null, freshMs: 1, staleMs: 2 }, now).word, 'Missing');
  const feeds = dataFeeds({ kalshi: bets.generatedAt, bets: bets.generatedAt, focus: focus.generatedAt, curated: read('data/rates-curated.json').asOf, yields: read('data/yields.json').fetchedAt }, NOW);
  assert.equal(feeds.length, 8);
  assert.equal(feeds.find((f) => f.id === 'bets').tone, 'g');
  assert.equal(feeds.find((f) => f.id === 'curve').tone, 'r', 'a feed that did not load shows as missing, not fresh');
  assert.match(statusHtml(feeds, { now: NOW }), /stale or missing/);
});

test('wiring: new pages are cached by the service worker and the app confirms before recording', () => {
  const sw = fs.readFileSync('sw.js', 'utf8');
  for (const f of ['engine/office.js', 'engine/draft.js', 'engine/follow.js', 'engine/trust-view.js', 'office/office.webp', 'office/bot-working.webp']) assert.ok(sw.includes(`'${f}'`), f);
  for (const f of ['office/office.webp', 'office/trust.webp', 'office/bot-working.webp', 'office/bot-benched.webp', 'office/bot-paused.webp']) assert.ok(fs.statSync(f).size < 60000, `${f} stays small`);
  const app = fs.readFileSync('app.js', 'utf8');
  const confirm = app.slice(app.indexOf('function paintDraft'), app.indexOf('function bindR8'));
  assert.match(confirm, /ok\.onclick = \(\) => \{[\s\S]*placeTrainerCall/, 'recording happens only inside the Confirm tap');
  assert.equal((app.match(/placeTrainerCall\(/g) || []).length, 6, 'no new silent recording paths (the sixth is the trade coach Confirm)');
  const coach = app.slice(app.indexOf('function paintCoachTrade'), app.indexOf('function bindCoach'));
  assert.match(coach, /ok\.onclick = \(\) => \{[\s\S]*ACKS\.every[\s\S]*placeTrainerCall/, 'the coach records only inside Confirm, after the checklist');
  const html = fs.readFileSync('index.html', 'utf8');
  assert.equal((html.match(/class="intro-k">Promise \d of 3/g) || []).length, 3);
});
