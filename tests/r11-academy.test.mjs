import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NEW_LESSONS, COURSES, ACADEMY_SOURCES } from '../engine/academy-content.js';
import { ALL_LESSONS, LESSONS, lessonById } from '../engine/lessons.js';
import { academySummary, playerStart, playerNext, playerPick, playerAdvance, quizOf, academyBadges } from '../engine/academy.js';
import { academyHtml, lessonPlayerHtml } from '../engine/academy-view.js';

const OFFICIAL = /^https:\/\/(www\.)?(consumerfinance\.gov|investor\.gov|irs\.gov|finra\.org|sec\.gov|annualcreditreport\.com|kalshi\.com|help\.kalshi\.com|ftc\.gov|consumer\.ftc\.gov)\//;

test('lesson ids are unique and legacy track is untouched', () => {
  const ids = ALL_LESSONS.map((l) => l.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(LESSONS.length, 10);
  assert.ok(NEW_LESSONS.length >= 15);
});

test('every new lesson has 3 cards, valid quiz answers and an official source', () => {
  for (const l of NEW_LESSONS) {
    assert.equal(l.points.length, 3, l.id);
    const quiz = quizOf(l);
    assert.ok(quiz.length >= 2, l.id);
    for (const q of quiz) {
      assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length, `${l.id}: ${q.q}`);
      assert.ok(q.why && q.why.length > 10, `${l.id} why`);
    }
    assert.match(l.source.url, OFFICIAL, l.id);
  }
  for (const s of Object.values(ACADEMY_SOURCES)) assert.match(s.url, OFFICIAL, s.name);
});

test('courses resolve to real lessons and each has at least 2', () => {
  assert.equal(COURSES.length, 11);
  for (const c of COURSES) {
    assert.ok(c.lessons.length >= 2, c.id);
    for (const id of c.lessons) assert.ok(lessonById(id), `${c.id} -> ${id}`);
  }
  const topics = COURSES.map((c) => c.title.toLowerCase()).join(' ');
  for (const t of ['budget', 'credit', 'debt', 'emergency', 'invest', 'retire', 'tax', 'scam', 'predict', 'fee']) assert.ok(topics.includes(t), t);
});

test('key numbers match the 2026 IRS and Investor.gov figures', () => {
  const txt = JSON.stringify(NEW_LESSONS);
  assert.ok(txt.includes('24,500'));
  assert.ok(txt.includes('7,500'));
  assert.ok(txt.includes('16,100'));
  assert.ok(txt.includes('3,000'));
});

test('player walks cards, retries wrong answers, awards XP only once', () => {
  const book = {};
  const run = () => {
    let st = playerStart('budget-basics');
    const l = lessonById('budget-basics');
    for (let i = 0; i < st.cards; i++) st = playerNext(st);
    const quiz = quizOf(l);
    quiz.forEach((q, i) => {
      const wrong = (q.answer + 1) % q.options.length;
      st = playerPick(st, wrong, book);
      assert.equal(st.right, false);
      assert.equal(st.done, false);
      st = playerPick(st, q.answer, book);
      assert.equal(st.right, true);
      if (i < quiz.length - 1) st = playerAdvance(st);
    });
    return st;
  };
  const a = run();
  assert.equal(a.done, true);
  assert.ok(a.xp > 0);
  assert.equal(a.misses, 2);
  const b = run();
  assert.equal(b.done, true);
  assert.equal(b.xp, 0);
  const s = academySummary(book);
  assert.equal(s.finished, 1);
  assert.ok(s.doneIds.has('budget-basics'));
  assert.notEqual(s.next.id, 'budget-basics');
});

test('academy view renders courses, CTA, notice and a reduced-motion still', () => {
  const summary = academySummary({});
  const html = academyHtml({ summary, streak: { days: 0 }, badges: academyBadges(summary, { days: 0 }), reduced: true });
  assert.equal((html.match(/class="ac-card /g) || []).length, 11);
  assert.match(html, /data-lesson="budget-basics"/);
  assert.match(html, /not financial advice/i);
  assert.doesNotMatch(html, /<video/);
  assert.match(academyHtml({ summary, reduced: false }), /<video[^>]+muted[^>]+autoplay/);
  const p = lessonPlayerHtml(playerStart('scam-flags'));
  assert.match(p, /data-lp-next/);
  assert.match(p, /Source: <a href="https:/);
});

test('app wires the academy and styles respect reduced motion', () => {
  const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  assert.match(app, /academyHtml\(/);
  assert.match(app, /lessonPlayerHtml\(/);
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  assert.match(css, /prefers-reduced-motion: reduce\)\{\.ac-card/);
});
