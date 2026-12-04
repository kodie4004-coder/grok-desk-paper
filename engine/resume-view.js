// Resume builder views. Pure HTML strings; app.js binds the data-rs-* hooks.
import { TEMPLATES, RESUME_NOTICE, GUIDED_STEPS, cleanResume, compact, resumeChecks, strengthen, hasPlaceholder, isEmpty } from './resume.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// Preview text: escape, then highlight [fill-ins].
const pv = (s) => esc(s).replace(/\[([^\]]+)\]/g, '<mark class="rs-fill">[$1]</mark>');

export const RS_MODES = Object.freeze([['guided', 'Guided'], ['form', 'Full form'], ['preview', 'Preview & export'], ['import', 'Import'], ['match', 'Career match']]);

// ---------- The resume itself (ATS-friendly: one column, real text, standard headings) ----------
export function resumeDocHtml(r, { print = false } = {}) {
  const c = compact(r);
  const t = print ? esc : pv;
  const contact = [c.contact.location, c.contact.phone, c.contact.email, c.contact.link].filter(Boolean).map((x) => `<span>${esc(x)}</span>`).join('<i aria-hidden="true"> | </i>');
  const sec = (title, body) => (body ? `<section><h2>${title}</h2>${body}</section>` : '');
  const exp = c.exp.map((e) => `<div class="rs-job"><h3><b>${t(e.title)}</b>${e.org ? `<span>, ${t(e.org)}</span>` : ''}${e.where ? `<span class="rs-where">, ${t(e.where)}</span>` : ''}<em>${esc([e.start, e.end].filter(Boolean).join(' – '))}</em></h3>${e.bullets.length ? `<ul>${e.bullets.map((b) => `<li>${t(b)}</li>`).join('')}</ul>` : ''}</div>`).join('');
  const edu = c.edu.map((e) => `<p class="rs-edu"><b>${t([e.degree, e.field].filter(Boolean).join(', '))}</b>${e.school ? `<span>, ${t(e.school)}</span>` : ''}<em>${esc(e.year)}</em></p>`).join('');
  const certs = c.certs.map((x) => `<li>${t(x.name)}${x.org ? `, ${t(x.org)}` : ''}${x.year ? ` (${esc(x.year)})` : ''}</li>`).join('');
  const empty = isEmpty(c) ? '<p class="rs-empty">Your resume will appear here as you type.</p>' : '';
  return `<article class="rs-doc t-${c.template}" aria-label="Resume preview">${c.example && !print ? '<p class="rs-ex">Example data</p>' : ''}
<header>${c.contact.name ? `<h1>${esc(c.contact.name)}</h1>` : ''}${contact ? `<p class="rs-contact">${contact}</p>` : ''}${c.headline ? `<p class="rs-head">${t(c.headline)}</p>` : ''}</header>${empty}
${sec('Summary', c.summary ? `<p>${t(c.summary)}</p>` : '')}${sec('Experience', exp)}${sec('Education', edu)}${sec('Skills', c.skills.length ? `<p>${c.skills.map(esc).join(', ')}</p>` : '')}${sec('Certifications', certs ? `<ul>${certs}</ul>` : '')}</article>`;
}

// ---------- Inputs ----------
const field = (path, label, value, { ph = '', type = 'text', wide = false, list = '', auto = '' } = {}) => `<label class="rs-in${wide ? ' wide' : ''}"><span>${esc(label)}</span><input type="${type}" data-rs-f="${path}" value="${esc(value)}" placeholder="${esc(ph)}"${list ? ` list="${list}"` : ''}${auto ? ` autocomplete="${auto}"` : ''}></label>`;
const area = (path, label, value, { ph = '', rows = 3 } = {}) => `<label class="rs-in wide"><span>${esc(label)}</span><textarea data-rs-f="${path}" rows="${rows}" placeholder="${esc(ph)}">${esc(value)}</textarea></label>`;
const careerList = (careers) => `<datalist id="rsCareers">${(careers?.rows || []).map((r) => `<option value="${esc(r.title)}"></option>`).join('')}</datalist>`;
function bulletRows(path, bullets, help) {
  return `<div class="rs-bullets">${bullets.map((b, i) => {
    const p = `${path}.${i}`;
    const open = help === p;
    const sug = open ? strengthen(b) : [];
    return `<div class="rs-b"><div class="rs-b-row"><input type="text" data-rs-f="${p}" value="${esc(b)}" placeholder="What you did, in plain words" aria-label="Bullet ${i + 1}"><button type="button" class="rs-ic" data-rs-help="${p}" aria-expanded="${open}" title="Make it stronger">✨</button><button type="button" class="rs-ic" data-rs-rm="${p}" aria-label="Remove bullet">✕</button></div>${hasPlaceholder(b) ? '<small class="rs-warn">Fill in the [brackets] with your real numbers.</small>' : ''}${open ? `<div class="rs-sug" role="group" aria-label="Stronger versions">${sug.length ? sug.map((s) => `<button type="button" data-rs-use="${p}" data-rs-val="${esc(s)}">${pv(s)}</button>`).join('') : '<small>Type a duty first, like "helped customers with returns".</small>'}<small>Rewrites use only your words. Swap the [brackets] for real numbers.</small></div>` : ''}</div>`;
  }).join('')}<button type="button" class="linkbtn" data-rs-add="${path}">+ Add bullet</button></div>`;
}
function skillsBox(r, suggest) {
  const have = new Set(r.skills.map((s) => s.toLowerCase()));
  const sug = (suggest?.items || []).filter((s) => !have.has(s.toLowerCase())).slice(0, 14);
  return `<div class="rs-skills"><div class="rs-chips">${r.skills.map((s, i) => `<button type="button" class="chip on" data-rs-rm="skills.${i}" aria-label="Remove ${esc(s)}">${esc(s)} ✕</button>`).join('') || '<small class="note">No skills yet.</small>'}</div>
<form class="rs-add" data-rs-skillform><input name="s" type="text" placeholder="Add skills, separated by commas" aria-label="Add skills"><button class="btn sm" type="submit">Add</button></form>
${sug.length ? `<p class="rs-sug-h">Common for ${esc(suggest.title)} <small><a href="https://www.onetcenter.org/database.html" target="_blank" rel="noopener">O*NET 31.0</a> (USDOL/ETA, CC BY 4.0)</small></p><div class="rs-chips">${sug.map((s) => `<button type="button" class="chip" data-rs-skill="${esc(s)}">+ ${esc(s)}</button>`).join('')}</div>` : ''}</div>`;
}
const expBlock = (e, i, help) => `<fieldset class="rs-set"><legend>Job ${i + 1}${i ? ` <button type="button" class="linkbtn" data-rs-rm="exp.${i}">Remove</button>` : ''}</legend><div class="rs-grid">
${field(`exp.${i}.title`, 'Job title', e.title, { ph: 'Shift lead' })}${field(`exp.${i}.org`, 'Employer', e.org, { ph: 'Company or organization' })}${field(`exp.${i}.where`, 'City, state', e.where, { ph: 'Optional' })}${field(`exp.${i}.start`, 'Start', e.start, { ph: 'Mar 2022' })}${field(`exp.${i}.end`, 'End', e.end, { ph: 'Present' })}</div>${bulletRows(`exp.${i}.bullets`, e.bullets, help)}</fieldset>`;
const eduBlock = (e, i) => `<fieldset class="rs-set"><legend>School ${i + 1}${i ? ` <button type="button" class="linkbtn" data-rs-rm="edu.${i}">Remove</button>` : ''}</legend><div class="rs-grid">${field(`edu.${i}.school`, 'School', e.school, { ph: 'School or program' })}${field(`edu.${i}.degree`, 'Diploma or degree', e.degree, { ph: "High school diploma, GED, Associate's..." })}${field(`edu.${i}.field`, 'Field', e.field, { ph: 'Optional' })}${field(`edu.${i}.year`, 'Year', e.year, { ph: '2024 or Expected 2027' })}</div></fieldset>`;
const certBlock = (x, i) => `<div class="rs-grid rs-cert">${field(`certs.${i}.name`, 'License or certification', x.name, { ph: 'CompTIA A+, CDL, ServSafe...' })}${field(`certs.${i}.org`, 'Issued by', x.org, { ph: 'Optional' })}${field(`certs.${i}.year`, 'Year', x.year, { ph: 'Optional' })}<button type="button" class="rs-ic" data-rs-rm="certs.${i}" aria-label="Remove">✕</button></div>`;
const contactBlock = (c) => `<div class="rs-grid">${field('contact.name', 'Full name', c.name, { auto: 'name' })}${field('contact.email', 'Email', c.email, { type: 'email', auto: 'email' })}${field('contact.phone', 'Phone', c.phone, { type: 'tel', auto: 'tel' })}${field('contact.location', 'City, state', c.location, { ph: 'Columbus, OH', auto: 'address-level2' })}${field('contact.link', 'LinkedIn or portfolio', c.link, { ph: 'Optional', type: 'url' })}</div>`;

export function formHtml(r, { help = '', suggest = null, careers = null } = {}) {
  const c = cleanResume(r);
  const exp = c.exp.length ? c.exp : [{ title: '', org: '', where: '', start: '', end: '', bullets: [] }];
  const edu = c.edu.length ? c.edu : [{ school: '', degree: '', field: '', year: '' }];
  return `<div class="rs-form">${careerList(careers)}
<section class="card"><h3>Contact</h3>${contactBlock(c.contact)}<p class="sh-note">City and state is enough. Leave off your street address, age and photo.</p></section>
<section class="card"><h3>Headline and summary</h3><div class="rs-grid">${field('headline', 'Headline', c.headline, { ph: 'Maintenance technician', wide: true })}${field('target', 'Target job', c.target, { ph: 'Pick or type', list: 'rsCareers', wide: true })}</div>${area('summary', 'Summary', c.summary, { ph: '2-4 sentences: who you are, what you are good at, what you want next.', rows: 4 })}<button type="button" class="btn sm" data-rs-redraft>✨ Draft my summary from my resume</button></section>
<section class="card"><h3>Experience</h3>${exp.map((e, i) => expBlock(e, i, help)).join('')}<button type="button" class="btn sm" data-rs-add="exp">+ Add a job</button></section>
<section class="card"><h3>Education</h3>${edu.map(eduBlock).join('')}<button type="button" class="btn sm" data-rs-add="edu">+ Add a school</button></section>
<section class="card"><h3>Skills</h3>${skillsBox(c, suggest)}</section>
<section class="card"><h3>Licenses and certifications</h3>${c.certs.map(certBlock).join('')}<button type="button" class="btn sm" data-rs-add="certs">+ Add one</button></section></div>`;
}

export function guidedHtml(r, { step = 0, help = '', suggest = null, careers = null, duties = [] } = {}) {
  const c = cleanResume(r);
  const i = Math.max(0, Math.min(GUIDED_STEPS.length - 1, step));
  const S = GUIDED_STEPS[i];
  const e0 = c.exp[0] || { title: '', org: '', where: '', start: '', end: '', bullets: [] };
  const ed0 = c.edu[0] || { school: '', degree: '', field: '', year: '' };
  let body = '';
  if (S.id === 'contact') body = contactBlock(c.contact);
  else if (S.id === 'target') body = `${careerList(careers)}<div class="rs-grid">${field('target', 'Next job', c.target, { ph: 'Electricians, Registered nurses...', list: 'rsCareers', wide: true })}${field('headline', 'How you describe yourself today', c.headline, { ph: 'Retail shift lead', wide: true })}</div>`;
  else if (S.id === 'job') body = `<div class="rs-grid">${field('exp.0.title', 'Job title', e0.title, { ph: 'Cashier' })}${field('exp.0.org', 'Employer', e0.org)}${field('exp.0.start', 'Start', e0.start, { ph: 'Jun 2023' })}${field('exp.0.end', 'End', e0.end, { ph: 'Present' })}</div>`;
  else if (S.id === 'duties') {
    const d = [0, 1, 2].map((k) => duties[k] || '');
    body = `<div class="rs-duties">${d.map((v, k) => { const sug = v.trim() ? strengthen(v) : []; return `<div class="rs-duty"><input type="text" data-rs-duty="${k}" value="${esc(v)}" placeholder="${['e.g. helped customers find products', 'e.g. counted the register at close', 'e.g. trained new hires'][k]}" aria-label="Duty ${k + 1}">${sug.length ? `<div class="rs-sug">${sug.map((s) => `<button type="button" data-rs-push="exp.0.bullets" data-rs-val="${esc(s)}">${pv(s)}</button>`).join('')}</div>` : ''}</div>`; }).join('')}</div>
${e0.bullets.length ? `<p class="rs-sug-h">On your resume</p>${bulletRows('exp.0.bullets', e0.bullets, help)}` : ''}`;
  } else if (S.id === 'win') body = `<div class="rs-duty"><input type="text" data-rs-duty="9" value="${esc(duties[9] || '')}" placeholder="e.g. cut checkout wait times from 10 to 4 minutes">${(duties[9] || '').trim() ? `<div class="rs-sug">${strengthen(duties[9]).map((s) => `<button type="button" data-rs-push="exp.0.bullets" data-rs-val="${esc(s)}">${pv(s)}</button>`).join('')}</div>` : ''}</div>`;
  else if (S.id === 'edu') body = `<div class="rs-grid">${field('edu.0.school', 'School', ed0.school)}${field('edu.0.degree', 'Diploma or degree', ed0.degree, { ph: "High school diploma, GED, Associate's..." })}${field('edu.0.field', 'Field', ed0.field, { ph: 'Optional' })}${field('edu.0.year', 'Year', ed0.year, { ph: '2024' })}</div>`;
  else if (S.id === 'skills') body = skillsBox(c, suggest);
  else if (S.id === 'certs') body = `${c.certs.map(certBlock).join('')}<button type="button" class="btn sm" data-rs-add="certs">+ Add a license or certification</button>`;
  else body = `${area('summary', 'Summary', c.summary, { rows: 4 })}<div class="rs-row"><button type="button" class="btn sm" data-rs-redraft>✨ Redraft from my answers</button><button type="button" class="btn pri sm" data-rs-mode="preview">See it and export ›</button></div>`;
  const pct = Math.round((i / (GUIDED_STEPS.length - 1)) * 100);
  return `<section class="card rs-guided"><div class="rs-prog" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div><p class="eyebrow">Question ${i + 1} of ${GUIDED_STEPS.length}</p><h3>${esc(S.q)}</h3><p class="note">${esc(S.hint)}</p>${body}
<div class="rs-nav">${i ? '<button type="button" class="btn" data-rs-step="-1">‹ Back</button>' : '<span></span>'}${i < GUIDED_STEPS.length - 1 ? `<button type="button" class="btn pri" data-rs-step="1">${['contact', 'target', 'job', 'edu'].includes(S.id) ? 'Next ›' : 'Next, or skip ›'}</button>` : ''}</div></section>`;
}

export function checksHtml(r) {
  const ch = resumeChecks(r);
  const n = ch.filter((x) => x.ok).length;
  return `<section class="card rs-checks"><h3>Resume check <small>${n}/${ch.length}</small></h3><ul>${ch.map((x) => `<li class="${x.ok ? 'ok' : ''}"><i aria-hidden="true">${x.ok ? '✓' : '○'}</i>${esc(x.text)}</li>`).join('')}</ul><p class="sh-note">Basics that help applicant tracking systems read your resume: one column, standard headings, real text, no tables or images.</p></section>`;
}
export function previewHtml(r) {
  const c = cleanResume(r);
  return `<section class="card rs-tpls"><h3>Template</h3><div class="rs-tpl-row" role="radiogroup" aria-label="Template">${TEMPLATES.map((t) => `<button type="button" role="radio" aria-checked="${c.template === t.id}" class="rs-tpl ${c.template === t.id ? 'on' : ''}" data-rs-tpl="${t.id}"><span class="rs-tpl-thumb t-${t.id}" aria-hidden="true"><i></i><i></i><i></i><i></i></span><b>${esc(t.name)}</b><small>${esc(t.note)}</small></button>`).join('')}</div>
<div class="rs-export"><button type="button" class="btn pri" data-rs-export="pdf">Save as PDF</button><button type="button" class="btn" data-rs-export="docx">Word (.docx)</button><button type="button" class="btn" data-rs-export="txt">Plain text</button><button type="button" class="btn" data-rs-export="copy">Copy text</button></div><p class="sh-note">PDF uses your browser's print dialog: choose "Save as PDF". Files are made on this device.</p></section>
${checksHtml(c)}`;
}

function heroHtml(mode) {
  const m = mode === 'import' || mode === 'match';
  const art = m ? 'match' : 'resume';
  const [eye, h, p] = m ? ['Nova career match', 'Find the career your resume points to', 'Import your resume or use the one you built. Nova reads your skills on this device and matches them to 46 real careers.'] : ['Resume builder', 'A professional resume in a few minutes', 'Answer a few questions or fill in the form. Nova turns plain duties into strong bullets, then matches you to real careers.'];
  return `<div class="rs-hero has-art"><img src="brand/${art}-sm.webp" srcset="brand/${art}-sm.webp 480w, brand/${art}.webp 1280w" sizes="(max-width: 600px) 100vw, 1100px" alt="" width="1280" height="716" decoding="async"><div><p class="eyebrow">${eye}</p><h2>${h}</h2><p>${p}</p></div></div>`;
}
export function resumeHtml({ mode = 'guided', r, step = 0, help = '', suggest = null, careers = null, duties = [], extra = '' }) {
  const c = cleanResume(r);
  const tabs = `<div class="seg rs-tabs" role="tablist" aria-label="Resume">${RS_MODES.map(([id, l]) => `<button type="button" role="tab" data-rs-mode="${id}" class="${mode === id ? 'on' : ''}" aria-selected="${mode === id}">${esc(l)}</button>`).join('')}</div>`;
  const privacy = `<div class="rs-privacy"><span>🔒 ${esc(RESUME_NOTICE)}</span><span class="rs-privacy-b">${isEmpty(c) ? '<button type="button" class="linkbtn" data-rs-example>Try an example</button>' : ''}<button type="button" class="linkbtn rs-del" data-rs-del ${isEmpty(c) ? 'disabled' : ''}>Delete my resume</button></span></div>`;
  let left = '';
  if (mode === 'form') left = formHtml(c, { help, suggest, careers });
  else if (mode === 'preview') left = previewHtml(c);
  else if (mode === 'import' || mode === 'match') left = extra;
  else left = guidedHtml(c, { step, help, suggest, careers, duties });
  const showDoc = mode !== 'match' && mode !== 'import';
  return `<section class="rs" aria-label="Resume builder">
${heroHtml(mode)}
${tabs}${privacy}
<div class="rs-cols ${showDoc ? '' : 'one'}"><div class="rs-left">${left}</div>${showDoc ? `<div class="rs-right"><div class="rs-paper" data-rs-preview>${resumeDocHtml(c)}</div></div>` : ''}</div></section>`;
}
