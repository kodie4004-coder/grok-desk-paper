import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { confidenceOf, kalshiIdeas, coinIdeas, etfIdeas, coachFeed, preTradeNudges, addJournal, noteJournal, journalRows, journalStats, cleanJournal, COACH_NOTICE } from '../engine/coach.js';
import { coachHtml, coachTicketHtml } from '../engine/coach-view.js';
import { kalshiTakerFee } from '../engine/kalshi.js';

const NOW = Date.parse('2026-12-04T02:36:40Z');
const close = '2026-12-04T02:45:00Z'; // 500 s left: the revert rule window
const mk = (o) => ({ ticker: 'KXBTC15M-26DEC032145-45', series: 'KXBTC15M', title: 'BTC up?', floorStrike: 0, yesBid: 0.31, yesAsk: 0.32, noBid: 0.67, noAsk: 0.69, closeTime: close, result: '', ...o });
const losing = { bots: { revert: { n: 1000, net: -120, wins: 280 } } };
const winning = { bots: { revert: { n: 2000, net: 90, wins: 900 } } };
const graduated = { near: [{ id: 'revert', lo: 0.01, gate: { graduated: true, windows: 3, cleared: 3 } }] };
const j = (f) => JSON.parse(readFileSync(new URL(`../data/${f}`, import.meta.url), 'utf8'));

test('confidence comes only from the record and never says high', () => {
  assert.equal(confidenceOf({ n: 5 }).level, 'unknown');
  assert.equal(confidenceOf({ n: 500, mean: -0.1 }).level, 'none');
  assert.equal(confidenceOf({ n: 500, mean: 0.05, graduated: false, lo: -0.01 }).level, 'low');
  assert.equal(confidenceOf({ n: 500, mean: 0.05, graduated: true, lo: 0.01 }).level, 'moderate');
  assert.equal(confidenceOf({ n: 500, mean: 0.05, graduated: true, lo: 0.01, benched: true }).level, 'none');
  for (const c of [{ n: 1e6, mean: 9, graduated: true, lo: 9 }]) assert.notEqual(confidenceOf(c).level, 'high');
});

test('kalshi ideas use the real taker fee and skip the coin-flip control', () => {
  const ideas = kalshiIdeas({ markets: [mk()], now: NOW, betsDoc: losing });
  assert.ok(ideas.length >= 1);
  assert.ok(ideas.every((x) => x.rule !== 'flip'));
  const x = ideas.find((i) => i.rule === 'revert');
  const c = Math.floor(2 / 0.32);
  assert.equal(x.ticket.contracts, c);
  assert.equal(x.ticket.fee, kalshiTakerFee(0.32, c));
  assert.ok(Math.abs(x.ev - ((0.31 + 0.32) / 2 * c - c * 0.32 - x.ticket.fee)) < 1e-9);
  assert.equal(x.edge, false);
  assert.match(x.recordLine, /after fees/);
  assert.ok(x.thesis && x.risk && x.wrongIf);
});

test('an edge needs a graduated gate row; a positive record alone is not enough', () => {
  const noGate = coachFeed({ markets: [mk()], now: NOW, betsDoc: winning, focus: null });
  assert.equal(noGate.edges, 0);
  assert.match(noGate.headline.title, /Nothing has an edge/);
  const gated = coachFeed({ markets: [mk()], now: NOW, betsDoc: winning, focus: graduated });
  assert.equal(gated.edges, 1);
  assert.equal(gated.trades[0].edge, true);
  assert.equal(gated.trades[0].confidence.level, 'moderate');
});

test('stale prices give no kalshi ideas and say why', () => {
  const f = coachFeed({ markets: [mk()], now: NOW, betsDoc: winning, focus: graduated, stale: true });
  assert.equal(f.trades.length, 0);
  assert.match(f.headline.text, /stale/i);
});

test('coin ideas carry the losing pick record honestly', () => {
  const cw = { paper: true, record: { h1: { n: 300, hits: 90, hitRate: 0.3, avgNet: -0.17 } }, picks: [{ ca: 'A'.repeat(40), symbol: 'TEST', name: 'Test', priceUsd: 0.01, score: 70, flags: [{ k: 'x', label: 'Dev 40%', warn: true }] }] };
  const [x] = coinIdeas(cw);
  assert.equal(x.edge, false);
  assert.equal(x.confidence.level, 'none');
  assert.ok(Math.abs(x.ev - -0.34) < 1e-9);
  assert.match(x.risk, /Dev 40%/);
  assert.deepEqual(coinIdeas({ paper: false, picks: cw.picks }), []);
});

test('ETF ideas are long-run context with no claimed edge', () => {
  const e = etfIdeas(j('portfolio-prices.json'), j('returns.json'));
  assert.ok(e.length >= 2);
  for (const x of e) { assert.equal(x.ev, null); assert.equal(x.edge, false); assert.match(x.evNote, /No measured edge/); assert.ok(x.dd <= 0); }
});

test('the checklist flags tilt after two recent losses', () => {
  const [x] = kalshiIdeas({ markets: [mk()], now: NOW, betsDoc: losing });
  const calm = preTradeNudges(x, { closed: [] }, { now: NOW });
  assert.equal(calm.find((n) => n.id === 'tilt').tone, 'ok');
  const book = { closed: [1, 2, 3].map((i) => ({ id: String(i), pnl: i < 3 ? -1 : 1, settledAt: NOW - i * 60e3, calledAt: NOW - i * 60e3 })) };
  const tilt = preTradeNudges(x, book, { now: NOW });
  assert.equal(tilt.find((n) => n.id === 'tilt').tone, 'stop');
  assert.ok(tilt.find((n) => n.id === 'tilt').breakLink);
  assert.equal(tilt.find((n) => n.id === 'edge').tone, 'warn');
});

test('journal keeps mood and reason and scores settled calls', () => {
  let list = addJournal([], { id: 'j:1', at: NOW, kind: 'kalshi', title: 'BTC up', callId: 'c1' });
  list = addJournal(list, { id: 'j:2', at: NOW + 1, kind: 'coin', title: 'TEST' });
  list = noteJournal(list, 'j:1', { mood: 'revenge', why: 'down on the day' });
  list = noteJournal(list, 'j:2', { mood: 'not-a-mood' });
  assert.equal(list[0].mood, 'revenge');
  assert.equal(list[1].mood, null);
  const rows = journalRows(list, { closed: [{ id: 'c1', pnl: -1.2 }] });
  assert.equal(rows[0].status, 'watch');
  assert.equal(rows[1].status, 'lost');
  const s = journalStats(rows);
  assert.equal(s.byMood.revenge.n, 1);
  assert.ok(Math.abs(s.net + 1.2) < 1e-9);
  assert.equal(cleanJournal([{ id: 5 }, null]).length, 0);
});

test('views show the notice, the honest verdict, and Confirm stays locked until the checklist is ticked', () => {
  const feed = coachFeed({ markets: [mk()], now: NOW, betsDoc: losing, priceDoc: j('portfolio-prices.json'), returnsDoc: j('returns.json') });
  const html = coachHtml({ feed });
  assert.match(html, /not financial advice/i);
  assert.match(html, /Nothing has an edge right now/);
  assert.match(html, /data-coach-trade="k:/);
  assert.match(html, /data-coach-trade="e:VTI"/);
  assert.doesNotMatch(html, /\b(execute|go live|real money order)\b/i);
  const x = feed.trades[0];
  assert.match(coachTicketHtml(x, { acks: {} }), /data-coach-confirm="[^"]+" disabled/);
  assert.doesNotMatch(coachTicketHtml(x, { acks: { loss: true, chase: true, paper: true } }), /data-coach-confirm="[^"]+" disabled/);
  assert.match(coachTicketHtml(x, { confirmed: true, entryId: 'j:1', mood: 'revenge' }), /win back a loss/);
  assert.match(COACH_NOTICE, /Paper only/);
});

test('the coach reads the gate and never writes it', () => {
  const src = readFileSync(new URL('../engine/coach.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /from '\.\/(core|learn|gate-prior)\.js'/);
  assert.doesNotMatch(src, /fetch\(|localStorage/);
  const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  assert.match(app, /coachTicketHtml\(/);
  assert.match(app, /placeTrainerCall\(book, market, x\.side/);
});

test('every module app.js imports is in the offline shell', () => {
  const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  const mods = [...app.matchAll(/from '\.\/(engine\/[a-z0-9-]+\.js)'/g)].map((m) => m[1]);
  for (const m of new Set(mods)) assert.ok(sw.includes(`'${m}'`), m);
});
