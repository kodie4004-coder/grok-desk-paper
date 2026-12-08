// Nova life path: intake form, three paths, resume start and job-search links.
import { SCHOOL, GOALS, LP_NOTICE, cleanLifePath, hasAnswers, pickPaths, searchTitle, jobLinks, nextSteps } from './lifepath.js';
import { band } from './match-view.js';
import { growthLabel, onetUrl } from './careers.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (x) => `$${Math.round(x).toLocaleString('en-US')}`;
const ext = (l, cls = 'lf-link') => `<a class="${cls}" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.site || l.name)} <span aria-hidden="true">↗</span></a>`;

function heroHtml() {
  return `<section class="lf-hero island"><img src="brand/lifepath.webp" srcset="brand/lifepath-sm.webp 480w, brand/lifepath.webp 1280w" sizes="(max-width: 600px) 100vw, 720px" alt="" width="1280" height="716" decoding="async">
    <div class="lf-hero-t"><p class="eyebrow">Nova life path</p><h2>Find your next move.</h2><p>Tell Nova about your work, school and goals. Get three paths with real pay data, a resume started for you, and job searches near you.</p></div></section>`;
}

function workRow(w, i) {
  return `<div class="lf-job" data-lf-job="${i}">
    <div class="lf-row"><label class="lf-f"><span>Job title</span><input name="w${i}title" value="${esc(w.title)}" placeholder="e.g. Cashier, caregiver, forklift driver" autocomplete="organization-title" maxlength="80"></label>
    <label class="lf-f lf-yrs"><span>Years</span><input name="w${i}years" value="${w.years ?? ''}" inputmode="decimal" placeholder="2" maxlength="4"></label></div>
    <label class="lf-f"><span>Where (optional)</span><input name="w${i}org" value="${esc(w.org)}" placeholder="Company or place" maxlength="80"></label>
    <label class="lf-f"><span>What you did</span><textarea name="w${i}did" rows="2" maxlength="400" placeholder="e.g. customer service; cash handling; trained new hires">${esc(w.did)}</textarea></label>
  </div>`;
}

export function intakeHtml(lp, { jobs = 1 } = {}) {
  const c = cleanLifePath(lp);
  const rows = Math.max(1, Math.min(4, Math.max(jobs, c.work.length)));
  const work = Array.from({ length: rows }, (_, i) => workRow(c.work[i] || { title: '', org: '', years: null, did: '' }, i)).join('');
  return `<form class="card lf-form" data-lf-form novalidate>
    <div class="lf-nova"><img src="nova/nova-96.webp" alt="" width="40" height="40"><p><b>Hi, I'm Nova.</b> Answer what you can. Two minutes, and nothing leaves this phone.</p></div>
    <fieldset><legend><i>1</i> Work you've done</legend>${work}
      ${rows < 4 ? '<button type="button" class="btn ghost sm" data-lf-addjob>+ Add another job</button>' : ''}</fieldset>
    <fieldset><legend><i>2</i> School</legend>
      <label class="lf-f"><span>Highest so far</span><select name="school">${SCHOOL.map(([k, l]) => `<option value="${k}"${c.school === k ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
      <label class="lf-f"><span>Field or major (optional)</span><input name="field" value="${esc(c.field)}" placeholder="e.g. Nursing, IT, business" maxlength="80"></label></fieldset>
    <fieldset><legend><i>3</i> What matters to you</legend>
      <div class="lf-chips" role="group" aria-label="Goals">${GOALS.map(([k, l]) => `<label class="lf-chip"><input type="checkbox" name="goal" value="${k}"${c.goals.includes(k) ? ' checked' : ''}><span>${esc(l)}</span></label>`).join('')}</div>
      <label class="lf-f"><span>What do you enjoy? (optional)</span><textarea name="enjoy" rows="2" maxlength="300" placeholder="e.g. fixing things, helping people, computers, being outside">${esc(c.enjoy)}</textarea></label></fieldset>
    <fieldset><legend><i>4</i> Where you want to work</legend>
      <label class="lf-f"><span>City, state or ZIP</span><input name="location" value="${esc(c.location)}" placeholder="e.g. Tampa, FL" autocomplete="address-level2" maxlength="60"></label>
      <p class="lf-note">Used only to build job-search links. Stays on this device.</p></fieldset>
    <div class="lf-actions"><button type="submit" class="btn pri">Show my paths</button>${hasAnswers(c) ? '<button type="button" class="btn ghost" data-lf-cancel>Back to my paths</button>' : ''}</div>
  </form>`;
}

function pathCard(p, lp, i, cur) {
  const m = p.m; const r = m.row; const g = growthLabel(r.growth); const b = band(m.score);
  const title = searchTitle(r);
  const links = jobLinks(title, lp.location, { remote: lp.goals.includes('remote') });
  const steps = nextSteps(p, lp);
  const why = [...(m.matched || []).slice(0, 3), ...(m.why || [])].slice(0, 4);
  const raise = cur && r.pay > cur ? ` · ${money(r.pay - cur)} more than your closest current job` : '';
  return `<article class="card lf-path is-${p.kind}" style="--d:${i * 80}ms">
    <header><span class="lf-tag">${esc(p.label)}</span><span class="lf-fit is-${b.k}">${esc(b.t)}</span></header>
    <h3>${esc(r.title)}</h3>
    <p class="lf-pay"><b>${money(r.pay)}</b> <span>national median a year${esc(raise)}</span></p>
    <ul class="lf-facts"><li>${esc(g.t)} (${r.growth >= 0 ? '+' : ''}${r.growth}% by 2035)</li><li>Usually needs ${esc(r.edu.toLowerCase())}</li></ul>
    ${why.length ? `<p class="lf-why">${why.map((w) => `<span>${esc(w)}</span>`).join('')}</p>` : ''}
    <ol class="lf-steps">${steps.map((s) => `<li>${esc(s.text)}${s.link ? ` ${ext(s.link, 'lf-inl')}` : ''}</li>`).join('')}</ol>
    <div class="lf-jobs"><p><b>Openings for “${esc(title)}”</b>${lp.location ? ` near ${esc(lp.location)}` : ' (add your city above to search near you)'}</p><div>${links.map((l) => ext(l)).join('')}</div></div>
    <div class="lf-actions"><button type="button" class="btn pri sm" data-lf-resume="${esc(r.soc)}">Start my resume for this</button><a class="btn ghost sm" href="${esc(onetUrl(r.soc))}" target="_blank" rel="noopener noreferrer">What the job is like ↗</a></div>
  </article>`;
}

export function lifePathHtml({ lp, ranked = null, ready = false, editing = false, jobs = 1, resumeHas = false } = {}) {
  const c = cleanLifePath(lp);
  if (editing || !hasAnswers(c)) return `${heroHtml()}${intakeHtml(c, { jobs })}<p class="mh-notice">${esc(LP_NOTICE)}</p>`;
  if (!ready || !ranked) return `${heroHtml()}<div class="card lf-wait" role="status">Loading BLS careers and O*NET skills…</div>`;
  const paths = pickPaths(ranked);
  const yrs = c.work.reduce((a, w) => a + (w.years || 0), 0);
  const cur = ranked.current?.row.pay || null;
  const me = c.work[0]?.title;
  const intro = `${me ? `${yrs ? `${yrs} year${yrs === 1 ? '' : 's'} as ` : 'Your work as '}${esc(me.toLowerCase())}` : 'What you told me'}${c.goals.length ? ` and your goals (${c.goals.map((g) => esc(GOALS.find(([k]) => k === g)[1].toLowerCase())).join(', ')})` : ''} point to these three paths.`;
  const nowLinks = me ? jobLinks(me, c.location) : [];
  return `${heroHtml()}
    <div class="lf-nova lf-said" role="status"><img src="nova/nova-happy.webp" alt="" width="40" height="40"><p>${intro} Fit is how much of each job's skills your answers already show.</p></div>
    ${paths.map((p, i) => pathCard(p, c, i, cur)).join('')}
    ${nowLinks.length ? `<div class="card lf-jobs lf-now"><p><b>Or keep doing what you know:</b> “${esc(me)}”${c.location ? ` near ${esc(c.location)}` : ''}</p><div>${nowLinks.map((l) => ext(l)).join('')}</div></div>` : ''}
    <div class="lf-actions lf-foot"><button type="button" class="btn ghost" data-lf-edit>Edit my answers</button><button type="button" class="btn ghost" data-lf-clear>Clear</button></div>
    ${resumeHas ? '<p class="lf-note">You already have a resume. Starting one for a path updates only its target job and adds any missing work, school and skills. Nothing is deleted.</p>' : ''}
    <p class="mh-notice">${esc(LP_NOTICE)} Job links open Indeed, LinkedIn or USAJobs search results; Questpenny doesn't list, rank or vet jobs.</p>`;
}
