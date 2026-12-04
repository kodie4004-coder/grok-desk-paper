// Academy views: course map and the lesson player. Pure HTML; app.js binds.
import { lessonById } from './lessons.js';
import { quizOf, LESSON_XP } from './academy.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const srcLink = (s) => (s ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)}</a>` : '');
export const ACADEMY_NOTICE = 'Facts from the CFPB, Investor.gov (SEC), FINRA and the IRS, each linked. Educational, not financial advice.';

function ring(done, total, color) {
  const p = total ? done / total : 0, r = 17, c = 2 * Math.PI * r;
  return `<svg class="ac-ring" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="${r}" fill="none" stroke="#ffffff14" stroke-width="4"/><circle cx="20" cy="20" r="${r}" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round" stroke-dasharray="${(p * c).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 20 20)"/></svg>`;
}

export function academyHtml({ summary, streak = {}, xp = 0, level = 1, badges = [], open = '', reduced = false } = {}) {
  const s = summary;
  const next = s.next;
  const pctDone = s.lessons ? Math.round((s.finished / s.lessons) * 100) : 0;
  const media = reduced ? '<img class="ac-art" src="brand/academy.webp" alt="" width="1280" height="714" decoding="async">'
    : '<video class="ac-art" poster="brand/academy.webp" muted autoplay loop playsinline preload="none" aria-hidden="true"><source src="brand/academy.webm" type="video/webm"><source src="brand/academy.mp4" type="video/mp4"></video>';
  const hero = `<section class="ac-hero">${media}<div class="ac-hero-t"><p class="eyebrow">Questpenny Academy</p><h2>Money skills in 2-minute bites</h2><p class="ac-sub">${s.lessons} lessons · ${s.courses.length} courses · quizzes with real sources</p><div class="ac-stats"><span class="ac-stat"><b>${s.finished}<small>/${s.lessons}</small></b>lessons</span><span class="ac-stat is-fire"><b>${streak.days || 0}</b>day streak${streak.learnedToday ? ' ✓' : ''}</span><span class="ac-stat"><b>${xp}</b>XP · lvl ${level}</span></div><div class="ac-bar" role="progressbar" aria-valuenow="${pctDone}" aria-valuemin="0" aria-valuemax="100" aria-label="Academy progress"><i style="width:${pctDone}%"></i></div>${next ? `<button type="button" class="ac-cta" data-lesson="${next.id}"><span class="ac-cta-ic" aria-hidden="true">${next.icon}</span><span><b>${s.finished ? 'Continue' : 'Start'}: ${esc(next.title)}</b><small>${esc(s.nextCourse?.title || '')} · ${next.mins || 2} min · +${LESSON_XP} XP</small></span><span aria-hidden="true">›</span></button>` : '<p class="ac-done">Every course finished. Retake any lesson to keep your streak alive.</p>'}</div></section>`;
  const grid = `<section class="ac-grid" aria-label="Courses">${s.courses.map((c, i) => {
    const isOpen = open === c.id;
    const list = isOpen ? `<ol class="ac-ls">${c.lessons.map((id) => { const l = lessonById(id); const d = (s.doneIds || new Set()).has?.(id); return `<li><button type="button" class="ac-l ${d ? 'is-done' : ''}" data-lesson="${id}"><span aria-hidden="true">${d ? '✓' : esc(l.icon)}</span><b>${esc(l.title)}</b><small>${d ? 'done' : `${l.mins || 1} min · +${LESSON_XP} XP`}</small></button></li>`; }).join('')}</ol>` : '';
    return `<article class="ac-card ${c.complete ? 'is-complete' : ''} ${isOpen ? 'is-open' : ''}" style="--ac:${c.color};--i:${i}"><button type="button" class="ac-card-b" data-ac-course="${c.id}" aria-expanded="${isOpen}"><span class="ac-ic" aria-hidden="true">${c.icon}</span><span class="ac-n"><b>${esc(c.title)}</b><small>${esc(c.blurb)}</small></span><span class="ac-p">${ring(c.done, c.total, c.color)}<em>${c.done}/${c.total}</em></span></button>${list}</article>`;
  }).join('')}</section>`;
  const shelf = badges.length ? `<section class="ac-badges" aria-label="Badges"><h3>Badges</h3><ul>${badges.map((b) => `<li class="${b.earned ? 'is-earned' : ''}"><img src="brand/badges/${b.art}.webp" alt="" width="64" height="64" loading="lazy" decoding="async"><span>${esc(b.title)}</span>${b.earned ? '' : '<small>locked</small>'}</li>`).join('')}</ul></section>` : '';
  return `${hero}${grid}${shelf}<p class="mh-notice">${esc(ACADEMY_NOTICE)} Lessons count toward the same streak as Call it.</p>`;
}

export function lessonPlayerHtml(st, { reduced = false } = {}) {
  const l = lessonById(st.id);
  const quiz = quizOf(l);
  const total = st.cards + quiz.length;
  const at = st.done ? total : st.step < st.cards ? st.step : st.cards + st.qi;
  const segs = `<div class="lp-segs" aria-hidden="true">${Array.from({ length: total }, (_, i) => `<i class="${i < at ? 'is-on' : i === at ? 'is-now' : ''}"></i>`).join('')}</div>`;
  const head = `<header class="lp-h"><h2 id="sheetTitle" class="ctl-h"><span aria-hidden="true">${esc(l.icon)}</span> ${esc(l.title)}</h2>${segs}</header>`;
  let body;
  if (st.done) {
    body = `<div class="lp-done" role="status">${reduced ? '<img src="nova/nova-celebrate.webp" alt="" width="160" height="160" class="lp-cele">' : '<video class="lp-cele is-pop" width="160" height="160" poster="nova/nova-celebrate.webp" muted autoplay loop playsinline aria-hidden="true"><source src="nova/nova-celebrate.webm" type="video/webm"><source src="nova/nova-celebrate.mp4" type="video/mp4"></video>'}<b>${st.xp ? `+${st.xp} XP` : 'Lesson passed'}</b><p>${st.xp ? 'New lesson finished, and today counts toward your streak.' : 'Retake done. Today counts toward your streak.'}${st.misses ? ` ${st.misses} miss${st.misses > 1 ? 'es' : ''} on the way. That is how it sticks.` : ' Perfect run.'}</p><div class="lp-act"><button type="button" class="btn ok" data-lp-nextlesson>Next lesson</button><button type="button" class="btn" data-lp-close>Back to Academy</button></div></div>`;
  } else if (st.step < st.cards) {
    body = `<div class="lp-card" data-lp-card="${st.step}"><span class="lp-n">${st.step + 1} / ${st.cards}</span><p>${esc(l.points[st.step])}</p></div><div class="lp-act"><button type="button" class="btn ok" data-lp-next autofocus>${st.step + 1 < st.cards ? 'Next' : 'Quiz time'}</button></div>`;
  } else {
    const q = quiz[st.qi];
    const answered = st.picked != null;
    body = `<div class="lp-q"><span class="lp-n">Question ${st.qi + 1} of ${quiz.length}</span><p class="fit-q">${esc(q.q)}</p><div class="fit-a">${q.options.map((o, i) => `<button type="button" class="btn lp-opt ${answered && st.right && i === q.answer ? 'is-right' : ''} ${answered && !st.right && i === st.picked ? 'is-wrong' : ''}" data-lp-pick="${i}" ${answered && st.right ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>${answered ? `<p class="ls-res ${st.right ? 'is-up' : 'is-dn'}" role="status">${st.right ? 'Right.' : 'Not quite. Try another answer.'}${st.right && q.why ? ` ${esc(q.why)}` : ''}</p>` : ''}${st.advance ? '<div class="lp-act"><button type="button" class="btn ok" data-lp-advance>Next question</button></div>' : ''}</div>`;
  }
  return `<div class="mhs lp">${head}${body}<p class="mh-src">Source: ${srcLink(l.source)}</p></div>`;
}
