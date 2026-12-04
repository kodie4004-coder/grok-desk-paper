// Import and Nova career match views. Pure HTML; app.js binds data-rs-*.
// Every pay and outlook number comes from data/careers.json (BLS); skills,
// tech and titles from data/career-skills.json (O*NET 31.0).
import { resumeDocHtml } from './resume-view.js';
import { growthLabel, onetUrl } from './careers.js';
import { MATCH_NOTICE, TAKE_HOME, SAVE_SHARE } from './resume-match.js';
import { IMPORT_TYPES } from './resume-parse.js';
import { lessonById } from './lessons.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const usd = (n) => '$' + Math.round(n).toLocaleString('en-US');
const k = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}K` : String(n));
const EDU_WORD = ['no diploma listed', 'a high school diploma', 'a certificate or some college', "an associate's degree", "a bachelor's degree", "a master's degree", 'a doctoral or professional degree'];
export const TRAINING_LINKS = Object.freeze({
  training: { name: 'CareerOneStop: find training (U.S. Department of Labor)', url: 'https://www.careeronestop.org/FindTraining/find-training.aspx' },
  apprentice: { name: 'Apprenticeship.gov job finder (U.S. Department of Labor)', url: 'https://www.apprenticeship.gov/apprenticeship-job-finder' },
});
export function band(score) {
  if (score >= 60) return { k: 'strong', t: 'Strong fit' };
  if (score >= 40) return { k: 'good', t: 'Good fit' };
  if (score >= 25) return { k: 'some', t: 'Some overlap' };
  return { k: 'stretch', t: 'A fresh start' };
}

export function importHtml({ parsed = null, busy = false, error = '' } = {}) {
  const found = parsed?.found;
  const r = parsed?.resume;
  const stat = (ok, t) => `<li class="${ok ? 'ok' : ''}"><i aria-hidden="true">${ok ? '✓' : '○'}</i>${esc(t)}</li>`;
  const result = parsed ? `<section class="card rs-imp-res" aria-live="polite"><h3>What Nova found <small>read on this device</small></h3>
<ul class="rs-found">${stat(!!r.contact.name, r.contact.name ? `Name: ${r.contact.name}` : 'No name found')}${stat(found.contact, found.contact ? 'Email or phone' : 'No email or phone found')}${stat(found.jobs > 0, `${found.jobs} job${found.jobs === 1 ? '' : 's'}`)}${stat(found.schools > 0, `${found.schools} school${found.schools === 1 ? '' : 's'}`)}${stat(found.skills > 0, `${found.skills} skill${found.skills === 1 ? '' : 's'}`)}${stat(found.certs > 0, `${found.certs} certification${found.certs === 1 ? '' : 's'}`)}</ul>
${found.sections ? '' : '<p class="rs-warn">No standard headings (Experience, Education, Skills) found, so fields may be incomplete. Check them in the builder.</p>'}
<div class="rs-row"><button type="button" class="btn pri" data-rs-imp="edit">Edit in builder ›</button><button type="button" class="btn" data-rs-imp="match">Match my careers</button><button type="button" class="linkbtn" data-rs-imp="discard">Discard</button></div>
<p class="sh-note">Nothing is filled in that was not in your file. Check dates and titles before you send it anywhere.</p></section>
<div class="rs-paper rs-imp-paper">${resumeDocHtml(r)}</div>` : '';
  return `<section class="card rs-imp"><h3>Import a resume</h3><p class="note">PDF, Word (.docx) or plain text, up to 5 MB. It is read on this device and never uploaded.</p>
<label class="rs-drop" data-rs-drop><input type="file" accept="${IMPORT_TYPES}" data-rs-file><span class="rs-drop-i" aria-hidden="true">⬆</span><b>${busy ? 'Reading…' : 'Choose a file or drop it here'}</b><small>.pdf · .docx · .txt</small></label>
${error ? `<p class="rs-warn" role="alert">${esc(error)}</p>` : ''}
<details class="rs-paste"><summary>Or paste the text</summary><textarea data-rs-paste rows="8" placeholder="Paste your resume text here"></textarea><button type="button" class="btn sm" data-rs-imp="paste">Read pasted text</button></details></section>${result}`;
}

function careerCard(m, i, { cur = null } = {}) {
  const r = m.row; const g = growthLabel(r.growth); const b = band(m.score);
  const isCur = cur && cur.soc === m.soc;
  const skills = m.gaps.filter((x) => x.kind === 'skill'); const tech = m.gaps.filter((x) => x.kind === 'tech');
  return `<article class="mt-card is-${b.k}" style="--i:${i}"><header><span class="mt-rank">${i + 1}</span><div><h4>${esc(r.title)}${isCur ? ' <small class="mt-now">closest to your current work</small>' : ''}</h4><p class="mt-fit"><span class="mt-bar" aria-hidden="true"><i style="width:${m.score}%"></i></span><b>${m.score}</b> ${esc(b.t)}</p></div></header>
<div class="mt-stats"><div><small>Median pay</small><b>${usd(r.pay)}</b></div><div><small>Outlook to 2035</small><b class="g-${g.k}">${r.growth > 0 ? '+' : ''}${r.growth}%</b><em>${esc(g.t)}</em></div><div><small>Openings / yr</small><b>${k(r.openings)}</b></div></div>
${m.matched.length ? `<p class="mt-k">Your resume shows</p><div class="rs-chips">${m.matched.slice(0, 6).map((x) => `<span class="chip on">${esc(x)}</span>`).join('')}</div>` : ''}
${skills.length || tech.length ? `<p class="mt-k">Skills to build</p><div class="rs-chips">${[...skills, ...tech].map((x) => `<span class="chip ${x.kind === 'tech' ? 'is-tech' : ''}">${esc(x.name)}</span>`).join('')}</div>` : ''}
<p class="mt-edu">Typical entry: ${esc(m.eduNeed)}${m.eduGap ? ' <b class="dn">· more schooling than your resume lists</b>' : ' <b class="up">· your education fits</b>'}</p>
<div class="mt-links"><button type="button" class="linkbtn" data-career="${esc(r.soc)}">Pay and outlook ›</button><a href="${onetUrl(r.soc)}" target="_blank" rel="noopener">Skills on O*NET ↗</a><a href="${r.cat === 'trades' ? TRAINING_LINKS.apprentice.url : TRAINING_LINKS.training.url}" target="_blank" rel="noopener">${r.cat === 'trades' ? 'Find an apprenticeship ↗' : 'Find training ↗'}</a></div></article>`;
}

// Nova's read, written on the device from the match data only.
export function novaRead(profile, res) {
  const top = res.top[0]; if (!top) return '';
  const g = growthLabel(top.row.growth).t.toLowerCase();
  const parts = [];
  parts.push(`Your resume shows ${profile.years ? `about ${profile.years} year${profile.years === 1 ? '' : 's'} of work` : 'early work experience'}${profile.edu.rank ? ` and ${EDU_WORD[profile.edu.rank]}` : ''}.`);
  if (res.current && res.current.soc !== top.soc) parts.push(`It reads most like ${res.current.row.title.toLowerCase()}.`);
  parts.push(`Your strongest keyword match is ${top.row.title.toLowerCase()} (fit ${top.score}): a national median of ${usd(top.row.pay)} a year, growing ${g} through 2035.`);
  const gaps = top.gaps.slice(0, 3).map((x) => x.name);
  if (gaps.length) parts.push(`To get closer, show evidence of ${gaps.length > 1 ? `${gaps.slice(0, -1).join(', ')} and ${gaps[gaps.length - 1]}` : gaps[0]}.`);
  if (top.eduGap) parts.push(`Most people start with ${top.eduNeed.toLowerCase()}, so plan for training first.`);
  if (top.score < 25) parts.push('None of the 46 careers is a close fit yet. That is normal for a first career move: pick one that interests you and start with the skills list.');
  return parts.join(' ');
}

export function moveHtml(move, m, { plan = null, raise = null, payInput = null } = {}) {
  if (!m) return '';
  const lessons = (move?.lessons || []).map((id) => lessonById(id)).filter(Boolean);
  let body = '';
  if (move?.kind === 'raise') {
    body = `<p class="mv-big"><b>+${usd(move.raise)}</b> a year</p><p>Going from ${esc(move.base.from)} (${usd(move.base.pay)}) to the ${esc(m.row.title.toLowerCase())} median (${usd(move.target)}) is about <b>${usd(move.monthly)}/month</b> more after taxes.</p>
<p><b>The move:</b> when the raise comes, save at least half of it, ${usd(move.save)}/month, before your spending grows to match. Put it toward high-interest debt first, then your emergency fund, then retirement.</p>
${raise?.saved != null && raise.saved > 0 ? `<p class="mv-fi">On your roadmap, that would reach financial freedom about <b>${raise.saved} year${raise.saved === 1 ? '' : 's'} sooner</b> (${raise.now} → ${raise.next} years).</p>` : plan ? '' : '<p class="mv-fi"><button type="button" class="linkbtn" data-fr="setup">Set up your roadmap</button> to see how many years it saves.</p>'}
<p class="sh-note">After-tax uses a rough ${Math.round(TAKE_HOME * 100)}% take-home, an assumption; yours depends on your state and filing status. "Save half" (${Math.round(SAVE_SHARE * 100)}%) is a rule of thumb, not advice.</p>`;
  } else if (move?.kind === 'none') {
    body = `<p>You are already at or above the national median for this path (${usd(move.target)}). The money move is to keep your costs flat and invest the difference as your pay grows.</p>`;
  } else {
    body = `<p>Add your current yearly pay to see the raise this path could mean. It stays on this device.</p>`;
  }
  return `<section class="card mt-move"><p class="eyebrow">Next best money move</p><h3>${move?.kind === 'raise' ? `What a move to ${esc(m.row.title.toLowerCase())} could mean` : 'Make the raise count'}</h3>${body}
<form class="rs-add mt-pay" data-rs-payform><input name="pay" type="number" inputmode="numeric" min="0" step="1000" placeholder="Your yearly pay before taxes" aria-label="Your yearly pay" value="${payInput ?? ''}"><button class="btn sm" type="submit">Update</button></form>
${lessons.length ? `<p class="mt-k">Lessons to take</p><div class="mt-lessons">${lessons.map((l) => `<button type="button" class="mt-lesson" data-rs-lesson="${esc(l.id)}"><span aria-hidden="true">${esc(l.icon || '📘')}</span><b>${esc(l.title)}</b><small>${l.mins || 1} min</small></button>`).join('')}</div>` : ''}</section>`;
}

export function matchHtml({ ready = false, empty = true, profile = null, res = null, move = null, plan = null, raise = null, sources = null, payInput = null } = {}) {
  if (empty) return `<section class="card mt-empty"><h3>Nova needs a resume to read</h3><p>Build one in a few minutes or import the one you have. Nova reads it on this device.</p><div class="rs-row"><button type="button" class="btn pri" data-rs-mode="guided">Build my resume</button><button type="button" class="btn" data-rs-mode="import">Import a resume</button><button type="button" class="linkbtn" data-rs-example-match>Try with example data</button></div></section>`;
  if (!ready || !res) return '<section class="card"><p class="note">Loading BLS careers and O*NET skills…</p></section>';
  const top = res.top[0];
  const chips = [...profile.titles.slice(0, 3), profile.years ? `${profile.years} yrs experience` : '', ...profile.skills.slice(0, 6)].filter(Boolean);
  return `<section class="card mt-read"><p class="eyebrow">Nova's read <small>made on this device</small></p><p class="mt-read-t">${esc(novaRead(profile, res))}</p><div class="rs-chips">${chips.map((c) => `<span class="chip">${esc(c)}</span>`).join('')}</div></section>
<div class="mt-cols"><section class="mt-list" aria-label="Top career paths"><h3>Your top career paths</h3>${res.top.map((m, i) => careerCard(m, i, { cur: res.current })).join('')}</section>
<div class="mt-side">${moveHtml(move, move?.match || top, { plan, raise, payInput })}</div></div>
<p class="sh-note">${esc(MATCH_NOTICE)} Sources: <a href="${esc(sources?.bls?.url || 'https://www.bls.gov/emp/tables/occupational-projections-and-characteristics.htm')}" target="_blank" rel="noopener">BLS Employment Projections 2025–35</a>; <a href="https://www.onetcenter.org/database.html" target="_blank" rel="noopener">O*NET 31.0 Database</a> by USDOL/ETA, used under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>.</p>`;
}
