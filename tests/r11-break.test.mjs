import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as B from '../engine/break.js';
import { breakHtml, breatheHtml, sortHtml, scamHtml, hiloHtml, runnerHtml } from '../engine/break-view.js';

const returns = JSON.parse(readFileSync(new URL('../data/returns.json', import.meta.url), 'utf8'));
const OFFICIAL = /^https:\/\/(www\.)?(consumerfinance\.gov|investor\.gov|irs\.gov|finra\.org|pages\.stern\.nyu\.edu)\//;

test('breathing runs 4-4-6 for five cycles', () => {
  assert.equal(B.breathTotal(), 70);
  assert.equal(B.breathAt(0).phase.id, 'in');
  assert.equal(B.breathAt(5).phase.id, 'hold');
  assert.equal(B.breathAt(9).phase.id, 'out');
  assert.equal(B.breathAt(14).cycle, 2);
  assert.equal(B.breathAt(70).done, true);
});

test('step-away nudges after a losing run or a long session, and rate-limits', () => {
  const now = Date.parse('2026-12-03T22:00:00Z');
  const closed = [-1, -1, 1].map((pnl, i) => ({ pnl, settledAt: now - (i + 1) * 60e3 }));
  assert.equal(B.stepAwayNudge({ closed, now }).kind, 'losses');
  assert.equal(B.stepAwayNudge({ closed, now, lastNudgeAt: now - 60e3 }), null);
  assert.equal(B.stepAwayNudge({ closed: [], sessionStart: now - 50 * 60e3, now }).kind, 'long');
  assert.equal(B.stepAwayNudge({ closed: [], sessionStart: now - 10 * 60e3, now }), null);
});

test('runner math: contributions, 7% growth and 1% fees add up', () => {
  let s = B.runnerStart();
  s = B.runnerCoin(s); s = B.runnerYear(s); s = B.runnerFee(s);
  assert.equal(s.saved, B.RUNNER_COIN);
  assert.ok(Math.abs(s.growth - B.RUNNER_COIN * B.RUNNER_RATE) < 1e-9);
  assert.ok(Math.abs(s.balance - (s.saved + s.growth - s.fees)) < 1e-9);
  assert.match(B.runnerSummary(s).text, /Fees took/);
});

test('budget sort deals 10 items across all three buckets', () => {
  const d = B.sortDeal(B.rng(7));
  assert.equal(d.length, B.SORT_ROUND);
  for (const c of ['need', 'want', 'save']) assert.ok(d.some((x) => x.c === c), c);
  assert.equal(B.sortPick(d[0], d[0].c).right, true);
});

test('scam cards cite official sources and the deal mixes scams with legit ones', () => {
  for (const c of B.SCAM_CARDS) { assert.match(c.src.url, OFFICIAL, c.from); assert.ok(c.why.length > 20); }
  const d = B.scamDeal(B.rng(3));
  assert.equal(d.length, B.SCAM_ROUND);
  assert.ok(d.some((c) => c.scam) && d.some((c) => !c.scam));
  assert.equal(B.scamPick(d[0], d[0].scam).right, true);
});

test('higher or lower uses real consecutive S&P 500 years', () => {
  const d = B.hiloDeal(returns, B.rng(5));
  assert.equal(d.length, B.HILO_ROUNDS);
  for (const r of d) {
    assert.equal(r.nextYear, r.year + 1);
    assert.equal(r.ret, returns.series.sp500[r.year - returns.start]);
    assert.equal(r.next, returns.series.sp500[r.nextYear - returns.start]);
  }
  assert.deepEqual(B.hiloDeal(null), []);
  assert.match(B.hiloLesson(5), /coin flip/);
});

test('XP and badges are local, capped and never tied to money', () => {
  let s = B.cleanBreak(null);
  ({ store: s } = B.recordPlay(s, 'breathe'));
  ({ store: s } = B.recordPlay(s, 'breathe'));
  ({ store: s } = B.recordPlay(s, 'breathe'));
  assert.ok(B.breakBadges(s).find((b) => b.id === 'calm').earned);
  const r = B.recordPlay(s, 'scam', { score: 8, max: 8 });
  assert.equal(r.xp, B.GAME_XP_MAX);
  assert.equal(r.isBest, true);
  assert.ok(B.breakBadges(r.store).find((b) => b.id === 'scam').earned);
  const src = readFileSync(new URL('../engine/break.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /^import /m, 'break logic imports nothing: no tickets, bots, sizes or gates');
});

test('views render, and reduced motion swaps the video for a still', () => {
  const st = B.cleanBreak(null);
  const html = breakHtml({ store: st, badges: B.breakBadges(st), reduced: true });
  assert.doesNotMatch(html, /<video/);
  assert.match(breakHtml({ store: st, badges: [], reduced: false }), /<video[^>]+muted/);
  for (const g of ['breathe', 'runner', 'sort', 'scam', 'hilo']) assert.match(html, new RegExp(`data-brk="${g}"`));
  assert.match(html, /never touch money/);
  assert.match(breatheHtml({ cycles: 5, ...B.breathAt(0) }), /Breathe in/);
  assert.match(runnerHtml(B.runnerStart()), /data-rn-canvas/);
  assert.match(sortHtml({ deck: B.sortDeal(), i: 0, score: 0 }), /data-so-pick="need"/);
  assert.match(scamHtml({ deck: B.scamDeal(), i: 0, score: 0 }), /data-sc-pick="1"/);
  assert.match(hiloHtml({ deck: B.hiloDeal(returns), i: 0, score: 0 }), /S&amp;P 500 in \d{4}/);
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  assert.match(css, /prefers-reduced-motion: reduce\)\{\.bk-orb-mini/);
});
