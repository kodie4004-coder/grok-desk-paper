// Resume builder engine. Pure functions, no DOM, no network. Everything a
// person types stays on their device (localStorage key gd.resume).
// Nothing here invents facts: helpers only rephrase the person's own words,
// and anything they still need to fill in is shown in [square brackets].

export const RESUME_KEY = 'gd.resume';
export const TEMPLATES = Object.freeze([
  { id: 'classic', name: 'Classic', note: 'Centered name, serif headings. Safe for any industry.' },
  { id: 'modern', name: 'Modern', note: 'Left-aligned, one accent color. Good for tech and business.' },
  { id: 'compact', name: 'Compact', note: 'Tighter spacing to fit more on one page.' },
]);
export const RESUME_NOTICE = 'Your resume stays on this device. Nothing is uploaded. Delete it anytime.';
const LIM = { s: 120, title: 100, sum: 900, bullet: 280, skill: 60 };

const str = (x, n = LIM.s) => (typeof x === 'string' ? x.replace(/\s+/g, ' ').trim().slice(0, n) : '');
const arr = (x, n, f) => (Array.isArray(x) ? x.slice(0, n).map(f).filter(Boolean) : []);
function cleanExp(e) {
  if (!e || typeof e !== 'object') return null;
  const o = { title: str(e.title, LIM.title), org: str(e.org), where: str(e.where), start: str(e.start, 20), end: str(e.end, 20), bullets: Array.isArray(e.bullets) ? e.bullets.slice(0, 8).map((b) => str(b, LIM.bullet)) : [] };
  return o;
}
function cleanEdu(e) {
  if (!e || typeof e !== 'object') return null;
  return { school: str(e.school), degree: str(e.degree), field: str(e.field), year: str(e.year, 20) };
}
function cleanCert(c) {
  if (typeof c === 'string') c = { name: c };
  if (!c || typeof c !== 'object') return null;
  return { name: str(c.name), org: str(c.org), year: str(c.year, 20) };
}
export function cleanResume(x) {
  const r = x && typeof x === 'object' ? x : {};
  const c = r.contact && typeof r.contact === 'object' ? r.contact : {};
  return {
    v: 1,
    template: TEMPLATES.some((t) => t.id === r.template) ? r.template : 'classic',
    example: !!r.example,
    updated: Number.isFinite(r.updated) ? r.updated : 0,
    contact: { name: str(c.name, 80), email: str(c.email, 120), phone: str(c.phone, 40), location: str(c.location, 80), link: str(c.link, 160) },
    target: str(r.target, LIM.title),
    headline: str(r.headline, LIM.title),
    summary: str(r.summary, LIM.sum),
    exp: arr(r.exp, 8, cleanExp),
    edu: arr(r.edu, 5, cleanEdu),
    skills: [...new Set(arr(r.skills, 40, (s) => str(s, LIM.skill) || null))],
    certs: arr(r.certs, 10, cleanCert),
    pay: Number.isFinite(r.pay) && r.pay > 0 && r.pay < 1e7 ? Math.round(r.pay) : null,
  };
}
// Blank rows are kept while editing; every output uses compact() instead.
export function compact(r) {
  const c = cleanResume(r);
  return { ...c, exp: c.exp.map((e) => ({ ...e, bullets: e.bullets.filter(Boolean) })).filter((e) => e.title || e.org || e.bullets.length), edu: c.edu.filter((e) => e.school || e.degree), certs: c.certs.filter((x) => x.name) };
}
export const isEmpty = (r) => { const c = compact(r); return !c.contact.name && !c.summary && !c.exp.length && !c.edu.length && !c.skills.length; };

// Example data, clearly labeled. Used only when someone taps "Try an example".
export const EXAMPLE_RESUME = Object.freeze(cleanResume({
  example: true,
  template: 'modern',
  contact: { name: 'Jordan Example', email: 'jordan@example.com', phone: '(555) 010-0000', location: 'Columbus, OH' },
  target: 'Electricians',
  headline: 'Maintenance technician',
  summary: 'Example data. Maintenance technician with 5+ years of experience in troubleshooting, preventive maintenance and customer service.',
  exp: [
    { title: 'Maintenance Technician', org: 'Example Apartments', where: 'Columbus, OH', start: 'Mar 2021', end: 'Present', bullets: ['Repaired plumbing, electrical and HVAC issues across [#] units', 'Cut open work orders by [#%] by setting up a weekly preventive maintenance schedule'] },
    { title: 'Retail Associate', org: 'Example Hardware', where: 'Columbus, OH', start: 'Jun 2019', end: 'Feb 2021', bullets: ['Advised [#] customers per shift on tools and repair supplies', 'Trained 3 new hires on the register and stock system'] },
  ],
  edu: [{ school: 'Example High School', degree: 'High school diploma', field: '', year: '2019' }],
  skills: ['Troubleshooting', 'Preventive maintenance', 'Basic electrical', 'Customer service', 'Microsoft Excel'],
  certs: [{ name: 'OSHA 10 (example)', org: 'OSHA Outreach', year: '2022' }],
}));

// ---------- Dates and experience ----------
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
export function parseMonth(s, now = new Date(), { end = false } = {}) {
  const t = String(s || '').toLowerCase().trim();
  if (!t) return null;
  if (/present|current|now|today/.test(t)) return now.getFullYear() * 12 + now.getMonth();
  let m = t.match(/(\d{1,2})\s*[/.-]\s*((?:19|20)\d{2})/);
  if (m && +m[1] >= 1 && +m[1] <= 12) return +m[2] * 12 + (+m[1] - 1);
  m = t.match(/([a-z]{3,})\.?\s*((?:19|20)\d{2})/);
  if (m) { const i = MONTHS.indexOf(m[1].slice(0, 3)); if (i >= 0) return +m[2] * 12 + i; }
  m = t.match(/\b((?:19|20)\d{2})\b/);
  return m ? +m[1] * 12 + (end ? 11 : 0) : null;
}
// Total months worked, overlapping jobs counted once.
export function monthsOfExperience(exp, now = new Date()) {
  const spans = (exp || []).map((e) => { const a = parseMonth(e.start, now); const b = parseMonth(e.end || 'present', now, { end: true }); return a != null && b != null && b >= a ? [a, b + 1] : null; }).filter(Boolean).sort((x, y) => x[0] - y[0]);
  let total = 0, cur = null;
  for (const s of spans) { if (!cur || s[0] > cur[1]) { if (cur) total += cur[1] - cur[0]; cur = [...s]; } else cur[1] = Math.max(cur[1], s[1]); }
  if (cur) total += cur[1] - cur[0];
  return total;
}
export const yearsOfExperience = (exp, now) => Math.floor(monthsOfExperience(exp, now) / 12);

// ---------- Bullet helper ----------
// Turns "helped customers with returns" into action + result bullets. It
// only reuses the person's words; [brackets] mark what they should fill in.
// Noun-phrase duties ("inventory", "customer service") get a verb by topic.
export const VERB_SETS = Object.freeze([
  [/custom|client|guest|patient|caller|member|resident|service/, 'Provided'],
  [/sale|revenue|quota|deal/, 'Drove'],
  [/team|staff|crew|shift/, 'Led'],
  [/training|onboard|mentor/, 'Delivered'],
  [/software|app\b|website|code|feature/, 'Built'],
  [/repair|maintenance|troubleshoot|install|hvac|plumb|electrical/, 'Performed'],
  [/stock|inventor|warehouse|shelf|shelv/, 'Managed'],
  [/schedul|plan|event|calendar|logistic/, 'Coordinated'],
  [/data|report|analy|spreadsheet|excel|metric|audit/, 'Produced'],
  [/content|social|newsletter|blog/, 'Produced'],
  [/food|kitchen|meal|menu/, 'Prepared'],
  [/clean|sanit|safety|compliance|inspect/, 'Maintained'],
  [/cash|register|payment|bill|invoice|order|ship|deliver/, 'Processed'],
]);
// Base verb -> how it should read on a resume (past tense, weak ones upgraded).
const VERBS = {
  answer: 'Answered', help: 'Supported', assist: 'Supported', do: 'Completed', make: 'Created', take: 'Handled', get: 'Secured', give: 'Provided', use: 'Used', work: 'Operated',
  handle: 'Handled', clean: 'Cleaned', fix: 'Fixed', greet: 'Greeted', serve: 'Served', cook: 'Cooked', prepare: 'Prepared', prep: 'Prepared', stock: 'Stocked', restock: 'Restocked', sell: 'Sold',
  build: 'Built', write: 'Wrote', lead: 'Led', run: 'Ran', teach: 'Taught', drive: 'Drove', keep: 'Maintained', set: 'Set up', manage: 'Managed', train: 'Trained', schedule: 'Scheduled',
  plan: 'Planned', organize: 'Organized', organise: 'Organized', track: 'Tracked', process: 'Processed', deliver: 'Delivered', ship: 'Shipped', pack: 'Packed', load: 'Loaded', unload: 'Unloaded',
  operate: 'Operated', repair: 'Repaired', install: 'Installed', maintain: 'Maintained', inspect: 'Inspected', test: 'Tested', design: 'Designed', develop: 'Developed', code: 'Coded', program: 'Programmed',
  create: 'Created', edit: 'Edited', post: 'Posted', call: 'Called', resolve: 'Resolved', support: 'Supported', coordinate: 'Coordinated', supervise: 'Supervised', oversee: 'Oversaw', mentor: 'Mentored',
  tutor: 'Tutored', coach: 'Coached', count: 'Counted', balance: 'Balanced', file: 'Filed', sort: 'Sorted', order: 'Ordered', research: 'Researched', analyze: 'Analyzed', analyse: 'Analyzed',
  report: 'Reported', present: 'Presented', monitor: 'Monitored', review: 'Reviewed', update: 'Updated', launch: 'Launched', open: 'Opened', close: 'Closed', ring: 'Rang up', care: 'Cared',
  wash: 'Washed', move: 'Moved', lift: 'Lifted', assemble: 'Assembled', measure: 'Measured', cut: 'Cut', paint: 'Painted', weld: 'Welded', wire: 'Wired', diagnose: 'Diagnosed', troubleshoot: 'Troubleshot',
  recruit: 'Recruited', hire: 'Hired', negotiate: 'Negotiated', reduce: 'Reduced', improve: 'Improved', increase: 'Increased', grow: 'Grew', save: 'Saved', automate: 'Automated', streamline: 'Streamlined',
  direct: 'Directed', guide: 'Guided', advise: 'Advised', explain: 'Explained', respond: 'Responded to', reply: 'Replied to', check: 'Checked', enter: 'Entered',
  find: 'Found', solve: 'Solved', choose: 'Chose', pick: 'Picked', learn: 'Learned', understand: 'Explained', navigate: 'Navigated', apply: 'Applied', complete: 'Completed', fill: 'Filled', reach: 'Reached', meet: 'Met', start: 'Started', finish: 'Finished', buy: 'Bought', return: 'Returned', sign: 'Signed up', enroll: 'Enrolled', pass: 'Passed', earn: 'Earned', win: 'Won', fit: 'Fitted', select: 'Selected', locate: 'Located',
  type: 'Typed', input: 'Entered', collect: 'Collected', record: 'Recorded', document: 'Documented', photograph: 'Photographed', film: 'Filmed', host: 'Hosted', book: 'Booked', bake: 'Baked',
};
const IRREG_PAST = { found: 'find', chose: 'choose', bought: 'buy', won: 'win', did: 'do', made: 'make', took: 'take', got: 'get', gave: 'give', ran: 'run', sold: 'sell', wrote: 'write', built: 'build', led: 'lead', taught: 'teach', drove: 'drive', kept: 'keep', grew: 'grow', oversaw: 'oversee', rang: 'ring' };
export function baseVerb(word) {
  const w = String(word || '').toLowerCase().replace(/[^a-z]/g, '');
  if (!w) return null;
  if (VERBS[w]) return w;
  if (IRREG_PAST[w]) return IRREG_PAST[w];
  const tries = [];
  if (w.endsWith('ing')) { const st = w.slice(0, -3); tries.push(st, `${st}e`, st.slice(0, -1)); }
  if (w.endsWith('ed')) { tries.push(w.slice(0, -2), w.slice(0, -1), w.slice(0, -3)); if (w.endsWith('ied')) tries.push(`${w.slice(0, -3)}y`); }
  if (w.endsWith('es')) tries.push(w.slice(0, -2));
  if (w.endsWith('s')) tries.push(w.slice(0, -1));
  return tries.find((t) => VERBS[t]) || null;
}
const DEFAULT_VERB = 'Handled';
const WEAK_LEAD = /^(?:i\s+)?(?:was\s+|am\s+|were\s+)?(?:responsible\s+for|in\s+charge\s+of|tasked\s+with|duties\s+included|my\s+job\s+was\s+(?:to\s+)?|worked\s+on|helped\s+(?:with\s+|to\s+)|assisted\s+(?:with\s+|in\s+)|i\s+)/i;
// Split a plain duty into a resume verb and the rest of the phrase.
export function parseDuty(s) {
  let t = String(s || '').replace(/^[\s•*·▪‣\-–—]+/, '').replace(/[.;\s]+$/, '').trim();
  for (let i = 0; i < 3; i++) { const n = t.replace(WEAK_LEAD, ''); if (n === t) break; t = n.trim(); }
  const words = t.split(/\s+/).filter(Boolean);
  if (words.length > 2 && /^(help|assist)/i.test(words[0]) && baseVerb(words[1])) words.shift();
  const b = words.length > 1 ? baseVerb(words[0]) : null;
  if ((b === 'help' || b === 'assist') && words.length > 2 && baseVerb(words[2])) return { verb: 'Helped', rest: words.slice(1).join(' '), own: true };
  if (b && VERBS[b]) return { verb: VERBS[b], rest: words.slice(1).join(' '), own: true };
  const rest = t.charAt(0).toLowerCase() + t.slice(1);
  const hit = VERB_SETS.find(([re]) => re.test(rest.toLowerCase()));
  return { verb: hit ? hit[1] : DEFAULT_VERB, rest, own: false };
}
export function cleanDuty(s) { return parseDuty(s).rest; }
export function strengthen(duty) {
  const { verb, rest } = parseDuty(duty);
  if (rest.length < 3) return [];
  const hasNum = /\d/.test(rest);
  const out = [
    `${verb} ${rest}${hasNum ? '' : ' for [#] [people or items] per [day or week]'}`,
    `${verb} ${rest}, [result: what got better, by how much]`,
    `${verb} ${rest}, helping the team [save time, cut costs or grow sales] by [#]`,
  ];
  return [...new Set(out.map((x) => x.slice(0, LIM.bullet)))];
}
export const hasPlaceholder = (s) => /\[[^\]]+\]/.test(String(s || ''));
const STRONG = new Set(Object.values(VERBS).filter(Boolean).map((v) => v.split(' ')[0]).concat(VERB_SETS.map(([, v]) => v), ['Launched', 'Increased', 'Won', 'Created', 'Achieved', 'Earned', 'Opened', 'Negotiated', 'Saved', 'Cut', 'Raised', 'Implemented', 'Owned', 'Ran', 'Drove', 'Taught', 'Advised', 'Installed', 'Diagnosed', 'Helped', 'Prepared', 'Answered', 'Assembled', 'Operated', 'Monitored', 'Reviewed', 'Managed']));

// ---------- Summary draft (from the person's own data only) ----------
export function summaryDraft(r, now = new Date()) {
  const c = compact(r);
  const role = c.headline || c.exp[0]?.title || '';
  const yrs = yearsOfExperience(c.exp, now);
  const sk = c.skills.slice(0, 3);
  if (!role && !sk.length) return '';
  const skills = sk.length ? ` in ${sk.length > 1 ? `${sk.slice(0, -1).join(', ')} and ${sk[sk.length - 1]}` : sk[0]}`.toLowerCase() : '';
  const parts = [`${role ? `${role}` : 'Professional'}${yrs >= 1 ? ` with ${yrs}+ year${yrs === 1 ? '' : 's'} of experience` : ''}${skills}.`];
  const proof = c.exp.flatMap((e) => e.bullets).find((b) => /\d/.test(b) && !hasPlaceholder(b));
  if (proof) parts.push(`${proof.replace(/[.\s]+$/, '')}.`);
  if (c.target) parts.push(`Looking to grow into a role in ${c.target.toLowerCase()}.`);
  return parts.join(' ').replace(/^./, (m) => m.toUpperCase()).slice(0, LIM.sum);
}

// ---------- Checks (ATS-friendly basics) ----------
export function resumeChecks(r) {
  const c = compact(r);
  const bullets = c.exp.flatMap((e) => e.bullets);
  const words = resumeText(c).split(/\s+/).filter(Boolean).length;
  const sumWords = c.summary.split(/\s+/).filter(Boolean).length;
  const strong = bullets.filter((b) => STRONG.has(b.split(/\s+/)[0])).length;
  return [
    { id: 'contact', ok: !!c.contact.name && !!(c.contact.email || c.contact.phone), text: 'Name plus an email or phone number' },
    { id: 'summary', ok: sumWords >= 15 && sumWords <= 90, text: 'A 2-4 sentence summary (15-90 words)' },
    { id: 'bullets', ok: c.exp.length > 0 && c.exp.every((e) => e.bullets.length >= 2), text: 'At least 2 bullets for each job' },
    { id: 'verbs', ok: bullets.length > 0 && strong / bullets.length >= 0.6, text: 'Bullets start with a strong action verb' },
    { id: 'numbers', ok: bullets.some((b) => /\d/.test(b.replace(/\[[^\]]*\]/g, ''))), text: 'At least one result with a real number' },
    { id: 'brackets', ok: !hasPlaceholder(resumeText(c)), text: 'No [brackets] left to fill in' },
    { id: 'skills', ok: c.skills.length >= 5, text: 'Five or more skills' },
    { id: 'length', ok: words > 0 && words <= 700, text: 'Fits about one page (under 700 words)' },
  ];
}

// ---------- Plain text ----------
export function resumeText(r) {
  const c = compact(r);
  const L = [];
  if (c.contact.name) L.push(c.contact.name.toUpperCase());
  const line = [c.contact.location, c.contact.phone, c.contact.email, c.contact.link].filter(Boolean).join(' | ');
  if (line) L.push(line);
  if (c.headline) L.push(c.headline);
  const sec = (t) => { L.push('', t.toUpperCase()); };
  if (c.summary) { sec('Summary'); L.push(c.summary); }
  if (c.exp.length) { sec('Experience'); c.exp.forEach((e, i) => { if (i) L.push(''); L.push([e.title, e.org].filter(Boolean).join(', ') + (e.where ? ` (${e.where})` : '')); const d = [e.start, e.end].filter(Boolean).join(' - '); if (d) L.push(d); e.bullets.forEach((b) => L.push(`- ${b}`)); }); }
  if (c.edu.length) { sec('Education'); c.edu.forEach((e) => L.push([[e.degree, e.field].filter(Boolean).join(', '), e.school, e.year].filter(Boolean).join(' | '))); }
  if (c.skills.length) { sec('Skills'); L.push(c.skills.join(', ')); }
  if (c.certs.length) { sec('Certifications'); c.certs.forEach((x) => L.push([x.name, x.org, x.year].filter(Boolean).join(' | '))); }
  return L.join('\n').trim() + '\n';
}

// ---------- DOCX (Office Open XML, stored zip, no library) ----------
const xmlEsc = (s) => String(s ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
const run = (t, { b = false, sz = 21, color = '' } = {}) => `<w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/>${b ? '<w:b/>' : ''}${color ? `<w:color w:val="${color}"/>` : ''}<w:sz w:val="${sz}"/></w:rPr><w:t xml:space="preserve">${xmlEsc(t)}</w:t></w:r>`;
const para = (runs, { center = false, after = 60, before = 0, bullet = false, rule = false } = {}) => `<w:p><w:pPr>${rule ? '<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="888888"/></w:pBdr>' : ''}<w:spacing w:before="${before}" w:after="${after}"/>${bullet ? '<w:ind w:left="360" w:hanging="220"/>' : ''}${center ? '<w:jc w:val="center"/>' : ''}</w:pPr>${runs}</w:p>`;
export function docxDocumentXml(r) {
  const c = compact(r);
  const accent = c.template === 'modern' ? '1F6F5C' : '';
  const center = c.template === 'classic';
  const P = [];
  if (c.contact.name) P.push(para(run(c.contact.name, { b: true, sz: c.template === 'compact' ? 30 : 36, color: accent }), { center, after: 40 }));
  const line = [c.contact.location, c.contact.phone, c.contact.email, c.contact.link].filter(Boolean).join('  |  ');
  if (line) P.push(para(run(line, { sz: 19 }), { center, after: 40 }));
  if (c.headline) P.push(para(run(c.headline, { sz: 21, b: true }), { center, after: 120 }));
  const head = (t) => P.push(para(run(t.toUpperCase(), { b: true, sz: 22, color: accent }), { before: 160, after: 60, rule: true }));
  if (c.summary) { head('Summary'); P.push(para(run(c.summary))); }
  if (c.exp.length) {
    head('Experience');
    c.exp.forEach((e) => {
      P.push(para(run([e.title, e.org].filter(Boolean).join(', '), { b: true }) + (e.where ? run(`, ${e.where}`) : '') + ([e.start, e.end].some(Boolean) ? run(`   ${[e.start, e.end].filter(Boolean).join(' - ')}`, { sz: 19 }) : ''), { before: 80, after: 40 }));
      e.bullets.forEach((b) => P.push(para(run(`•  ${b}`), { bullet: true, after: 30 })));
    });
  }
  if (c.edu.length) { head('Education'); c.edu.forEach((e) => P.push(para(run([e.degree, e.field].filter(Boolean).join(', '), { b: true }) + run([e.school, e.year].filter(Boolean).map((x) => `  |  ${x}`).join(''))))); }
  if (c.skills.length) { head('Skills'); P.push(para(run(c.skills.join(', ')))); }
  if (c.certs.length) { head('Certifications'); c.certs.forEach((x) => P.push(para(run([x.name, x.org, x.year].filter(Boolean).join('  |  '))))); }
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${P.join('')}<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="900" w:right="1000" w:bottom="900" w:left="1000" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr></w:body></w:document>`;
}
let CRC;
export function crc32(bytes) {
  if (!CRC) { CRC = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; CRC[n] = c >>> 0; } }
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
// A zip with STORE entries (no compression). Enough for a valid .docx.
export function zipStore(files) {
  const enc = new TextEncoder();
  const parts = []; const central = []; let off = 0;
  for (const [name, content] of files) {
    const nb = enc.encode(name); const data = typeof content === 'string' ? enc.encode(content) : content;
    const crc = crc32(data);
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true); h.setUint16(10, 0, true); h.setUint16(12, 0x21, true);
    h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, nb.length, true); h.setUint16(28, 0, true);
    parts.push(new Uint8Array(h.buffer), nb, data);
    const cd = new DataView(new ArrayBuffer(46));
    cd.setUint32(0, 0x02014b50, true); cd.setUint16(4, 20, true); cd.setUint16(6, 20, true); cd.setUint16(8, 0x0800, true); cd.setUint16(10, 0, true); cd.setUint16(12, 0, true); cd.setUint16(14, 0x21, true);
    cd.setUint32(16, crc, true); cd.setUint32(20, data.length, true); cd.setUint32(24, data.length, true); cd.setUint16(28, nb.length, true); cd.setUint32(42, off, true);
    central.push(new Uint8Array(cd.buffer), nb);
    off += 30 + nb.length + data.length;
  }
  const cdSize = central.reduce((a, b) => a + b.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, cdSize, true); end.setUint32(16, off, true);
  const all = [...parts, ...central, new Uint8Array(end.buffer)];
  const out = new Uint8Array(all.reduce((a, b) => a + b.length, 0)); let p = 0;
  for (const a of all) { out.set(a, p); p += a.length; }
  return out;
}
export function buildDocx(r) {
  return zipStore([
    ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'],
    ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'],
    ['word/document.xml', docxDocumentXml(r)],
  ]);
}
export const fileBase = (r) => (cleanResume(r).contact.name || 'resume').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-resume';

// ---------- Guided mode ----------
export const GUIDED_STEPS = Object.freeze([
  { id: 'contact', q: 'Who are you?', hint: 'How employers reach you. City and state is enough, no street address.' },
  { id: 'target', q: 'What job do you want next?', hint: 'Pick from the careers list or type your own.' },
  { id: 'job', q: 'What is your most recent job?', hint: 'School, volunteer or gig work counts too.' },
  { id: 'duties', q: 'In plain words, what did you do there?', hint: 'One thing per line. Tap a stronger version to use it.' },
  { id: 'win', q: 'What are you proudest of there?', hint: 'A real number makes it land: how many, how fast, how much.' },
  { id: 'edu', q: 'What is your education?', hint: 'Diploma, GED, trade school, degree, or in progress.' },
  { id: 'skills', q: 'What are you good at?', hint: 'Tools, software and strengths. Tap suggestions to add.' },
  { id: 'certs', q: 'Any licenses or certifications?', hint: 'Optional. Skip if none.' },
  { id: 'done', q: 'Your resume is ready', hint: 'We drafted a summary from your answers. Edit anything.' },
]);

// Set a dotted path like "exp.0.bullets.2" (returns a new object).
export function setPath(obj, path, value) {
  const keys = String(path).split('.');
  const root = structuredClone(obj);
  let cur = root;
  for (let i = 0; i < keys.length - 1; i++) {
    const k = /^\d+$/.test(keys[i]) ? +keys[i] : keys[i];
    if (cur[k] == null || typeof cur[k] !== 'object') cur[k] = /^\d+$/.test(keys[i + 1]) ? [] : {};
    cur = cur[k];
  }
  const last = /^\d+$/.test(keys[keys.length - 1]) ? +keys[keys.length - 1] : keys[keys.length - 1];
  cur[last] = value;
  return root;
}
export function getPath(obj, path) { return String(path).split('.').reduce((o, k) => (o == null ? o : o[/^\d+$/.test(k) ? +k : k]), obj); }
