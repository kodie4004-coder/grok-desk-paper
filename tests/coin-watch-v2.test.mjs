import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  CH_MIN_FORWARD, CH_VERSION, CH2_BAR, CH2_CUTOFF, CH2_VERSION, CH2_WEIGHTS, CW_HORIZONS, ch2Misses, ch2Scan, ch2Tally,
  logChallenger2, pickRecord, rankChallenger2, scoreChallenger2,
} from '../engine/coin-watch.js';
import { CH2_SCORE_PARTS, coinWatchHtml, pickSheetHtml, recBarsSvg, versusHtml } from '../engine/coin-watch-view.js';
import { updateCoinWatch } from '../runner/coin-watch.mjs';

const NOW = Date.parse('2026-12-02T12:00:00Z');
const H = 3600000;
const okReasons = () => [
  { name: 'liquidity', ok: true, detail: '$30,000' },
  { name: 'top 10 holders', ok: false, detail: 'lookup failed: HTTP 429' },
  { name: 'mint authority', ok: true, detail: 'no' },
  { name: 'freeze authority', ok: true, detail: 'no' },
];
const coin = (ca) => ({ ca, symbol: ca.toUpperCase(), name: ca, reasons: okReasons() });
// Clears every v2 bar: turnover 0.8x, 30h old, $80k deep, 1h +5%.
const pair = (over = {}) => ({
  priceUsd: '0.001', pairCreatedAt: NOW - 30 * H, liquidity: { usd: 80000 }, volume: { h1: 64000, h24: 500000 },
  priceChange: { m5: 1, h1: 5, h6: -10, h24: 40 }, txns: { h1: { buys: 60, sells: 40 } }, url: 'https://dexscreener.com/solana/x', ...over,
});
const rug = (over = {}) => ({ mint: 'no', freeze: 'no', top10: 0.18, lpPct: 100, creatorShare: 0, insiders: 0, holders: 900, rugged: false, danger: [], warn: [], ...over });
const iso = (t) => new Date(t).toISOString();
const row = (ca, t, nets, extra = {}) => ({
  id: `${iso(t)}#${ca}`, ca, symbol: ca, pickedAt: iso(t), price: 1, slip: 0.01, ...extra,
  marks: Object.fromEntries(CW_HORIZONS.map((h, i) => [h.key, { net: nets[i] }])),
});
const many = (n, t0, n1, n4, tag) => Array.from({ length: n }, (_, i) => row(`${tag}${i}`, t0 + i * 60000, [n1, n1, n4]));

test('v2 is a new version with a fixed, written-down cutoff and weights that add to 100', () => {
  assert.equal(CH2_VERSION, 'calm-depth-v2');
  assert.notEqual(CH2_VERSION, CH_VERSION);
  assert.equal(CH_VERSION, 'calm-depth-v1', 'the live challenger keeps its version, so its record is not reset');
  assert.equal(CH2_CUTOFF, '2026-11-29T00:00:00Z');
  assert.equal(CH_MIN_FORWARD, 30, 'promotion rule is not loosened');
  assert.equal(Object.values(CH2_WEIGHTS).reduce((a, b) => a + b, 0), 100);
  assert.deepEqual(CH2_SCORE_PARTS.map(([k, , max]) => [k, max]), Object.entries(CH2_WEIGHTS));
});

test('the v2 bar: each miss is named, and an unknown value misses', () => {
  assert.deepEqual(ch2Misses(pair(), NOW), []);
  assert.deepEqual(ch2Misses(pair({ volume: { h1: 80000 * (CH2_BAR.maxTurnover + 0.5) } }), NOW), ['turnover']);
  assert.deepEqual(ch2Misses(pair({ pairCreatedAt: NOW - 2 * H }), NOW), ['age']);
  assert.deepEqual(ch2Misses(pair({ liquidity: { usd: 40000 }, volume: { h1: 30000 } }), NOW), ['liquidity']);
  assert.deepEqual(ch2Misses(pair({ priceChange: { h1: 45 } }), NOW), ['1h move']);
  assert.deepEqual(ch2Misses({}, NOW), ['turnover', 'age', 'liquidity', '1h move']);
});

test('v2 score stays in 0-100, skips anything off the bar, and prefers calm, cooled, low-turnover coins', () => {
  const good = scoreChallenger2(pair(), NOW);
  const hotter = scoreChallenger2(pair({ priceChange: { h1: 25, h6: 80 }, volume: { h1: 240000 } }), NOW);
  assert.equal(good.skip, false);
  assert.equal(hotter.skip, false);
  assert.ok(good.score > hotter.score);
  assert.equal(good.parts.cooled, CH2_WEIGHTS.cooled);
  assert.equal(good.parts.turnover, CH2_WEIGHTS.turnover);
  assert.equal(scoreChallenger2(pair({ priceChange: { h1: 60 } }), NOW).skip, true);
  for (const s of [good, hotter, scoreChallenger2({}, NOW)]) assert.ok(s.score >= 0 && s.score <= 100);
  assert.equal(good.model, 'challenger2');
});

test('no pick is an outcome: v2 returns nothing when no safe coin clears the bar', () => {
  const offBar = [
    { coin: coin('young'), pair: pair({ pairCreatedAt: NOW - H }), rug: rug() },
    { coin: coin('thin'), pair: pair({ liquidity: { usd: 20000 }, volume: { h1: 10000 } }), rug: rug() },
  ];
  assert.deepEqual(rankChallenger2(offBar, NOW), []);
  const scan = ch2Scan(offBar, NOW);
  assert.equal(scan.safe, 2);
  assert.equal(scan.cleared, 0);
  assert.equal(scan.missed.age, 1);
  assert.equal(scan.missed.liquidity, 1);
  assert.deepEqual(ch2Tally({ scans: 4, noPick: 1 }, scan), { scans: 5, noPick: 2 });
  assert.deepEqual(ch2Tally(null, { cleared: 1 }), { scans: 1, noPick: 0 });
});

test('v2 keeps every safety block', () => {
  const cands = [
    { coin: coin('safe'), pair: pair(), rug: rug() },
    { coin: coin('norug'), pair: pair(), rug: null },
    { coin: coin('whale'), pair: pair(), rug: rug({ top10: 0.6 }) },
    { coin: coin('mint'), pair: pair(), rug: rug({ mint: 'yes' }) },
    { coin: coin('unlocked'), pair: pair(), rug: rug({ lpPct: 0 }) },
  ];
  assert.deepEqual(rankChallenger2(cands, NOW).map((p) => p.ca), ['safe']);
  assert.equal(ch2Scan(cands, NOW).safe, 1);
});

test('v2 log tags its rows and never counts rows from before its start', () => {
  const start = iso(NOW - H);
  const old = row('old', NOW - 5 * H, [0.5, 0.5, 0.5]);
  const top = rankChallenger2([{ coin: coin('safe'), pair: pair(), rug: rug() }], NOW);
  const res = logChallenger2([old], top, NOW, start);
  assert.deepEqual(res.log.map((r) => r.ca), ['safe']);
  assert.equal(res.added[0].model, 'challenger2');
  assert.equal(res.added[0].ageMin, 30 * 60);
});

test('runner: v2 runs as a shadow, starts its own record, and leaves v1 and the champion alone', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'cw2-'));
  const path = join(dir, 'coin-watch.json');
  const v1Start = iso(NOW - 100 * H);
  const champLog = [row('hist', NOW - 50 * H, [0.1, -0.2, -0.3])];
  const v1Log = [row('v1old', NOW - 50 * H, [0.1, -0.1, -0.1], { model: 'challenger' })];
  const promotion = { status: 'promoted', need: 30, n: 30, startedAt: v1Start, promotedAt: iso(NOW - 90 * H), atPromotion: null, why: 'higher 1h mean, 4h not worse' };
  const cas = ['calm', 'young'];
  const rugCache = Object.fromEntries(cas.map((ca) => [ca, { at: iso(NOW - 60000), rug: rug() }]));
  writeFileSync(path, JSON.stringify({ log: champLog, challenger: { version: CH_VERSION, startedAt: v1Start, log: v1Log }, promotion, rugCache }));
  const pairs = { calm: pair(), young: pair({ pairCreatedAt: NOW - H }) };
  const meta = new Map(cas.map((ca) => [ca, { pair: pairs[ca] }]));
  const fetchImpl = async () => ({ ok: true, json: async () => ({ pairs: [] }) });
  const doc = await updateCoinWatch({ coins: cas.map(coin), meta, now: NOW, fetchImpl, path });
  assert.equal(doc.paper, true);
  assert.equal(doc.liveExecution, false);
  assert.equal(doc.active, 'challenger', 'v1 stays live; v2 is a shadow');
  assert.equal(doc.promotion.promotedAt, promotion.promotedAt);
  assert.equal(doc.challenger.startedAt, v1Start);
  assert.deepEqual(doc.log[0], champLog[0]);
  assert.deepEqual(doc.challenger.log[0], v1Log[0]);
  assert.equal(doc.challenger2.version, CH2_VERSION);
  assert.equal(doc.challenger2.startedAt, iso(NOW));
  assert.deepEqual(doc.challenger2.log.map((r) => r.ca), ['calm']);
  assert.equal(doc.challenger2.noPick, false);
  assert.equal(doc.challenger2.scan.cleared, 1);
  assert.deepEqual(doc.challenger2.tally, { scans: 1, noPick: 0 });
  assert.equal(doc.challenger2.record.picks, 1);
  assert.equal(doc.promotion2.status, 'tracking');
  assert.equal(doc.promotion2.against, CH_VERSION);
  assert.equal(doc.promotion2.need, CH_MIN_FORWARD);
  assert.equal(doc.promotion2.champion.picks, doc.challenger.log.filter((r) => r.pickedAt === iso(NOW)).length, 'only v1 rows from v2\'s window count in the compare');
  assert.ok(doc.challenger.log.some((r) => r.ca === 'v1old'));
  // Next scan: nothing clears the bar, so v2 records a no pick; same start.
  const meta2 = new Map(cas.map((ca) => [ca, { pair: pair({ pairCreatedAt: NOW - H }) }]));
  const later = await updateCoinWatch({ coins: cas.map(coin), meta: meta2, now: NOW + 20 * 60000, fetchImpl, path });
  assert.equal(later.challenger2.startedAt, iso(NOW));
  assert.equal(later.challenger2.noPick, true);
  assert.deepEqual(later.challenger2.picks, []);
  assert.deepEqual(later.challenger2.tally, { scans: 2, noPick: 1 });
  assert.ok(later.challenger2.log[0].marks.m15, 'v2 picks are marked at 15m');
  assert.ok(typeof later.challenger2.log[0].marks.m15.net === 'number');
  const disk = JSON.parse(readFileSync(path, 'utf8'));
  assert.equal(disk.challenger2.version, CH2_VERSION);
  assert.equal(disk.challenger.version, CH_VERSION);
});

test('runner: v2 is promoted only by the existing rule against the live model', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'cw2p-'));
  const path = join(dir, 'coin-watch.json');
  const v1Start = iso(NOW - 100 * H);
  const v2Start = iso(NOW - 10 * H);
  const t0 = NOW - 9 * H;
  const promotion = { status: 'promoted', need: 30, n: 30, startedAt: v1Start, promotedAt: iso(NOW - 90 * H), atPromotion: null, why: 'x' };
  const base = { log: [], challenger: { version: CH_VERSION, startedAt: v1Start, log: many(30, t0, -0.1, -0.1, 'a') }, promotion };
  const fetchImpl = async () => ({ ok: true, json: async () => ({ pairs: [] }) });
  // 29 better v2 picks: not enough.
  writeFileSync(path, JSON.stringify({ ...base, challenger2: { version: CH2_VERSION, startedAt: v2Start, log: many(29, t0, 0.1, 0.1, 'b') } }));
  let doc = await updateCoinWatch({ now: NOW, fetchImpl, path });
  assert.equal(doc.promotion2.status, 'tracking');
  assert.equal(doc.active, 'challenger');
  // 30 picks but a worse 4h mean: stays.
  writeFileSync(path, JSON.stringify({ ...base, challenger2: { version: CH2_VERSION, startedAt: v2Start, log: many(30, t0, 0.1, -0.2, 'b') } }));
  doc = await updateCoinWatch({ now: NOW, fetchImpl, path });
  assert.equal(doc.promotion2.status, 'tracking');
  // 30 picks, better 1h and 4h than v1 in the same window: promoted.
  writeFileSync(path, JSON.stringify({ ...base, challenger2: { version: CH2_VERSION, startedAt: v2Start, log: many(30, t0, 0.1, 0.1, 'b') } }));
  doc = await updateCoinWatch({ now: NOW, fetchImpl, path });
  assert.equal(doc.promotion2.status, 'promoted');
  assert.equal(doc.active, 'challenger2');
  assert.deepEqual(doc.picks, [], 'no candidates this scan, so the live list says no pick rather than forcing one');
  assert.equal(doc.liveExecution, false);
});

const recs = () => {
  const t = NOW - 5 * H;
  return { champion: pickRecord(many(4, t, -0.2, -0.3, 'c')), challenger: pickRecord(many(3, t, 0.1, -0.05, 'x')) };
};

test('compare card: big numbers, pill and bars come only from the runner data', () => {
  assert.equal(versusHtml({}), '');
  assert.equal(versusHtml({ promotion2: { n: 1 } }), '');
  const { champion, challenger } = recs();
  const doc = { challenger2: { version: CH2_VERSION, startedAt: iso(NOW - 6 * H), noPick: true, scan: { safe: 3, cleared: 0, missed: { age: 2, liquidity: 1 } }, tally: { scans: 9, noPick: 4 } }, promotion2: { status: 'tracking', need: 30, n: 3, startedAt: iso(NOW - 6 * H), against: CH_VERSION, champion, challenger } };
  const html = versusHtml(doc);
  assert.match(html, /Challenger · 3\/30 picks/);
  assert.match(html, /vs-big is-dn">-20\.0%/);
  assert.match(html, /vs-big is-up">\+10\.0%/);
  assert.match(html, /0\/4 up · 1h/);
  assert.match(html, /3\/3 up · 1h/);
  assert.match(html, /No pick now/);
  assert.match(html, /No pick in 4 of 9 scans/);
  assert.match(html, /age 2, liquidity 1/);
  assert.match(html, /calm-depth-v1/);
  assert.match(html, /data-fold="cw-challenger2"/);
  // Waiting state shows dashes, not made-up numbers.
  const empty = versusHtml({ challenger2: { version: CH2_VERSION, startedAt: iso(NOW) }, promotion2: { status: 'tracking', need: 30, n: 0, startedAt: iso(NOW), against: CH_VERSION, champion: pickRecord([]), challenger: pickRecord([]) } });
  assert.match(empty, /vs-big ">—/);
  assert.match(empty, /waiting/);
  assert.doesNotMatch(empty, /\d+\.\d%/);
  assert.match(recBarsSvg(challenger), /vs-bar is-up/);
  assert.match(recBarsSvg(pickRecord([])), /is-none/);
});

test('coins card: says no pick when the live v2 has nothing, and keeps copy and app links on picks', () => {
  const { champion, challenger } = recs();
  const base = { updatedAt: iso(NOW), scanned: 5, blocked: 1, record: champion, challenger2: { version: CH2_VERSION, startedAt: iso(NOW - 6 * H), scan: { safe: 4, cleared: 0, missed: { turnover: 4 } }, noPick: true }, promotion2: { status: 'promoted', need: 30, n: 30, startedAt: iso(NOW - 6 * H), against: CH_VERSION, champion, challenger } };
  const none = coinWatchHtml({ ...base, active: 'challenger2', picks: [] }, NOW);
  assert.match(none, /No pick\.<\/b> Nothing cleared the bar: 4 safe coins checked, 0 passed/);
  assert.match(none, /Challenger · promoted/);
  const p = { ca: 'So1anaMint1111111111111111111111pump', symbol: 'AB', name: 'Ab', score: 70, reason: 'r', model: 'challenger2', parts: { calm: 30, cooled: 20, depth: 10, age: 15, turnover: 15 } };
  const some = coinWatchHtml({ ...base, active: 'challenger2', picks: [p] }, NOW);
  assert.match(some, /data-copy="So1anaMint1111111111111111111111pump"/);
  assert.match(some, /pump\.fun\/coin\/So1anaMint/);
  assert.match(some, /fomo\.family\/tokens\/solana\/So1anaMint/);
  assert.match(pickSheetHtml(p, 1), /Cooled 6h/);
  // Without a v2 block the old card and message stay as they were.
  assert.match(coinWatchHtml({ updatedAt: iso(NOW), scanned: 2, picks: [] }, NOW), /Nothing safe right now/);
});
