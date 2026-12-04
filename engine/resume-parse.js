// Resume import: turn PDF, DOCX or plain text into builder fields, on the
// device. DOCX is unzipped with the browser's own DecompressionStream; PDF
// text comes from the vendored pdf.js (vendor/pdfjs), loaded only on demand.
// The parser only copies what is in the file. It never fills gaps.
import { cleanResume } from './resume.js';

export const IMPORT_MAX_BYTES = 5 * 1024 * 1024;
export const IMPORT_TYPES = '.pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain';

export function kindOf(name = '', type = '') {
  const n = String(name).toLowerCase();
  if (n.endsWith('.pdf') || type === 'application/pdf') return 'pdf';
  if (n.endsWith('.docx') || /wordprocessingml/.test(type)) return 'docx';
  if (n.endsWith('.txt') || n.endsWith('.md') || type.startsWith('text/')) return 'txt';
  if (n.endsWith('.doc')) return 'doc';
  return null;
}

// ---------- DOCX ----------
// Read one entry out of a zip (central directory), inflating if needed.
export async function unzipEntry(bytes, wanted, inflate = inflateRaw) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  let eocd = -1;
  for (let i = u8.length - 22; i >= Math.max(0, u8.length - 66000); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error('not a zip');
  const n = dv.getUint16(eocd + 10, true);
  let p = dv.getUint32(eocd + 16, true);
  const dec = new TextDecoder();
  for (let k = 0; k < n && p + 46 <= u8.length; k++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), nlen = dv.getUint16(p + 28, true), xlen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
    const name = dec.decode(u8.subarray(p + 46, p + 46 + nlen));
    if (name === wanted) {
      const ln = dv.getUint16(off + 26, true), lx = dv.getUint16(off + 28, true);
      const data = u8.subarray(off + 30 + ln + lx, off + 30 + ln + lx + csize);
      if (method === 0) return data;
      if (method === 8) return inflate(data);
      throw new Error('unsupported zip method');
    }
    p += 46 + nlen + xlen + clen;
  }
  return null;
}
export async function inflateRaw(data) {
  if (typeof DecompressionStream !== 'function') throw new Error('This browser cannot open .docx files. Paste the text instead.');
  const ds = new DecompressionStream('deflate-raw');
  const out = new Blob([data]).stream().pipeThrough(ds);
  return new Uint8Array(await new Response(out).arrayBuffer());
}
const unxml = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&amp;/g, '&');
export function docxXmlToText(xml) {
  const body = String(xml || '');
  const paras = body.match(/<w:p[ >][\s\S]*?<\/w:p>|<w:p\/>/g) || [];
  return paras.map((p) => {
    const bullet = /<w:numPr[\s>/]/.test(p) ? '• ' : '';
    const txt = (p.match(/<w:t(?:\s[^>]*)?>[^<]*<\/w:t>|<w:tab\/>|<w:br\/>/g) || []).map((t) => (t === '<w:tab/>' ? '\t' : t === '<w:br/>' ? '\n' : unxml(t.replace(/<[^>]+>/g, '')))).join('');
    return bullet + txt;
  }).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
export async function docxToText(bytes, inflate) {
  const xml = await unzipEntry(bytes, 'word/document.xml', inflate);
  if (!xml) throw new Error('No document text found in this .docx.');
  return docxXmlToText(new TextDecoder().decode(xml));
}

// ---------- PDF (pdf.js text items -> lines) ----------
export function pdfItemsToText(pages) {
  return pages.map((items) => {
    const rows = [];
    for (const it of items) {
      const s = it.str ?? ''; if (!s.trim() && !it.hasEOL) continue;
      const y = Math.round(it.transform?.[5] ?? 0), x = it.transform?.[4] ?? 0;
      let row = rows.find((r) => Math.abs(r.y - y) <= 3);
      if (!row) { row = { y, parts: [] }; rows.push(row); }
      row.parts.push({ x, s, w: it.width || 0 });
    }
    rows.sort((a, b) => b.y - a.y);
    return rows.map((r) => { r.parts.sort((a, b) => a.x - b.x); let out = '', end = null; for (const q of r.parts) { if (end != null && q.x - end > 1.5 && !out.endsWith(' ') && !q.s.startsWith(' ')) out += q.x - end > 40 ? '   ' : ' '; out += q.s; end = q.x + q.w; } return out.trim(); }).filter(Boolean).join('\n');
  }).join('\n');
}
export async function pdfToText(bytes, pdfjs) {
  const doc = await pdfjs.getDocument({ data: bytes, isEvalSupported: false, disableFontFace: true, useSystemFonts: false }).promise;
  const pages = [];
  for (let i = 1; i <= Math.min(doc.numPages, 6); i++) { const pg = await doc.getPage(i); pages.push((await pg.getTextContent()).items); }
  return pdfItemsToText(pages);
}

// ---------- Text -> resume fields ----------
const SECTIONS = [
  ['summary', /^(professional\s+|career\s+)?(summary|profile|objective|about( me)?|overview)$/],
  ['exp', /^((work|professional|relevant|employment|career)\s+)?(experience|history|employment( history)?|work history)$|^volunteer( experience| work)?$/],
  ['edu', /^(education|education (and|&) training|academic (background|history)|training)$/],
  ['skills', /^((technical|key|core|relevant)\s+)?(skills|competencies|skills (and|&) (abilities|qualifications)|qualifications|strengths|tools)$/],
  ['certs', /^(certifications?|licen[cs]es?|licen[cs]es? (and|&) certifications?|certifications? (and|&) licen[cs]es?|credentials)$/],
  ['skip', /^(projects?|awards?|honors|references?|interests|hobbies|languages|activities|publications)$/],
];
export function headingOf(line) {
  let raw = String(line).trim();
  // Letter-spaced headings ("S U M M A R Y") come out of some PDFs.
  if (/^(?:\S{1,2}\s+){3,}\S{1,2}$/.test(raw) && raw.split(/\s+/).every((w) => w.length <= 2)) raw = raw.replace(/\s+(?=\S)/g, (m, i) => (raw[i - 1] && /\s{2,}/.test(m) ? ' ' : ''));
  const t = raw.replace(/[:|•\-–—_*#=]+/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
  if (!t || t.length > 40) return null;
  const hit = SECTIONS.find(([, re]) => re.test(t));
  return hit ? hit[0] : null;
}
const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const PHONE = /(?:\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}\b/;
const LINK = /\b(?:https?:\/\/)?(?:www\.)?(?:linkedin\.com\/in\/[^\s|,]+|github\.com\/[^\s|,]+|[a-z0-9-]+\.(?:dev|io|me|com)\/[^\s|,]*)/i;
const CITY = /\b([A-Z][a-zA-Z.' -]{1,30},\s*(?:A[KLRZ]|C[AOT]|D[CE]|FL|GA|HI|I[ADLN]|K[SY]|LA|M[ADEINOST]|N[CDEHJMVY]|O[HKR]|PA|RI|S[CD]|T[NX]|UT|V[AT]|W[AIVY]))\b/;
const MON = '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?';
const DATE = `(?:${MON}\\s*(?:19|20)\\d{2}|\\d{1,2}\\/(?:19|20)\\d{2}|(?:19|20)\\d{2})`;
export const RANGE = new RegExp(`(${DATE})\\s*(?:-|–|—|to|until)\\s*(${DATE}|present|current|now|today)`, 'i');
const BULLET = /^\s*(?:[•●▪◦‣∙·*\-–—]|o\s|\d+[.)]\s)\s*/;
const DEGREE = /\b(bachelor|master|associate|doctor|ph\.?\s?d|mba|b\.?\s?s\.?|b\.?\s?a\.?|m\.?\s?s\.?|m\.?\s?a\.?|a\.?\s?a\.?\s?s?\.?|diploma|ged|certificate|high school|degree)\b/i;
const SCHOOL = /\b(university|college|school|institute|academy|polytechnic|community college)\b/i;

function splitHeader(lines) {
  const out = { title: '', org: '', where: '' };
  const bits = [];
  for (const raw of lines) {
    let l = raw;
    const c = l.match(CITY); if (c && !out.where) { out.where = c[1].trim(); l = l.replace(c[0], ''); }
    l.split(/\s+(?:\||@|at|–|—|-)\s+|,\s+|\t+|\s{3,}/).map((x) => x.trim()).filter((x) => x && !/^[,|–—-]+$/.test(x)).forEach((x) => bits.push(x));
  }
  out.title = bits[0] || ''; out.org = bits[1] || '';
  return out;
}
function parseExp(lines) {
  const jobs = []; let cur = null; let header = [];
  const flush = () => { if (cur) jobs.push(cur); cur = null; };
  for (const line of lines) {
    const isB = BULLET.test(line);
    const text = line.replace(BULLET, '').trim();
    if (!text) continue;
    const r = !isB && text.match(RANGE);
    if (r) {
      const rest = text.replace(r[0], '').replace(/[|,–—-]\s*$/, '').trim();
      // Lines waiting since the last job: with no bullet glyphs (common in PDFs)
      // they are the previous job's bullets, except a short title line or two.
      let keep = header;
      if (cur) {
        let k = header.length;
        if (!rest) { while (k > 0 && header.length - k < 2 && header[k - 1].length <= 60 && !/[.;]$/.test(header[k - 1])) k--; }
        cur.bullets.push(...header.slice(0, k)); keep = header.slice(k);
      }
      const hdr = [...keep, ...(rest ? [rest] : [])];
      if (cur && !cur.bullets.length && !cur.start && !hdr.length) { cur.start = r[1]; cur.end = r[2]; header = []; continue; }
      flush();
      cur = { ...splitHeader(hdr), start: r[1], end: r[2], bullets: [] }; header = [];
      continue;
    }
    if (isB) { if (!cur) { cur = { ...splitHeader(header), start: '', end: '', bullets: [] }; header = []; } cur.bullets.push(text); continue; }
    if (cur && cur.bullets.length && /^[a-z(]/.test(text)) { cur.bullets[cur.bullets.length - 1] += ` ${text}`; continue; }
    if (cur && !cur.bullets.length && header.length === 0 && cur.title && !cur.org) { cur.org = text; continue; }
    if (cur && !cur.bullets.length && header.length === 0 && cur.title && cur.org && text.length > 60) { cur.bullets.push(text); continue; }
    header.push(text);
    if (header.length > 2) { // a paragraph of duties with no bullets
      if (cur) { cur.bullets.push(...header.slice(0, -1)); header = header.slice(-1); } else header = header.slice(-2);
    }
  }
  if (header.length && cur && !cur.bullets.length) cur.bullets.push(...header);
  else if (header.length) { flush(); cur = { ...splitHeader(header), start: '', end: '', bullets: [] }; }
  flush();
  return jobs.slice(0, 8).map((j) => ({ ...j, bullets: j.bullets.slice(0, 8) }));
}
function parseEdu(lines) {
  const out = []; let cur = null;
  for (const raw of lines) {
    const l = raw.replace(BULLET, '').trim(); if (!l) continue;
    const year = (l.match(/(?:expected\s+)?(?:19|20)\d{2}(?!.*(?:19|20)\d{2})/i) || [''])[0];
    const clean = l.replace(RANGE, '').replace(/(?:expected\s+)?(?:19|20)\d{2}/ig, '').replace(/[|,–—-]\s*$/, '').trim();
    const deg = DEGREE.test(clean), sch = SCHOOL.test(clean);
    if (!deg && !sch && cur) { if (year && !cur.year) cur.year = year; if (!cur.field && clean.length < 60) cur.field = clean; continue; }
    if (!cur || (deg && cur.degree) || (sch && cur.school)) { if (cur) out.push(cur); cur = { school: '', degree: '', field: '', year: '' }; }
    const parts = clean.split(/\s*[|,–—]\s*|\s+-\s+|\t+|\s{3,}/).filter(Boolean);
    for (const p of parts) {
      // "High school diploma" is a credential; "Example High School" is a place.
      const credential = DEGREE.test(p) && (!SCHOOL.test(p) || (/\b(diploma|degree|certificate|ged)\b/i.test(p) && !/\b(university|college|institute|academy)\b/i.test(p)));
      if (SCHOOL.test(p) && !credential && !cur.school) cur.school = p;
      else if (credential && !cur.degree) { const m = p.match(/^(.*)\s+in\s+(.+)$/i) || p.match(/^(.*?)\s+of\s+(.+)$/i); if (m && /bachelor|master|associate|doctor/i.test(m[1])) { cur.degree = m[1]; cur.field = m[2]; } else cur.degree = p; }
      else if (!cur.field && p.length < 60 && !/gpa/i.test(p)) cur.field = p;
    }
    if (year) cur.year = year;
  }
  if (cur) out.push(cur);
  return out.filter((e) => e.school || e.degree).slice(0, 5);
}
function parseSkills(lines) {
  return [...new Set(lines.flatMap((l) => l.replace(BULLET, '').replace(/^[^:]{2,30}:\s*/, '').split(/\s*[,;|•·]\s*|\s{3,}|\t/)).map((s) => s.trim().replace(/\.$/, '')).filter((s) => s.length >= 2 && s.length <= 40 && !/^(and|or)$/i.test(s)))].slice(0, 40);
}
function parseCerts(lines) {
  return lines.map((l) => l.replace(BULLET, '').trim()).filter(Boolean).slice(0, 10).map((l) => { const y = (l.match(/(?:19|20)\d{2}/) || [''])[0]; const parts = l.replace(/\(?(?:19|20)\d{2}\)?/, '').split(/\s*[|,–—]\s*|\s+-\s+/).filter(Boolean); return { name: parts[0] || l, org: parts[1] || '', year: y }; });
}

export function parseResumeText(text) {
  const lines = String(text || '').replace(/\r/g, '').split('\n').map((l) => l.replace(/\u00a0/g, ' ').replace(/[ \t]+$/g, '')).filter((l) => l.trim());
  const buckets = { head: [], summary: [], exp: [], edu: [], skills: [], certs: [], skip: [] };
  let sec = 'head';
  for (const l of lines) { const h = headingOf(l); if (h) { sec = h; continue; } buckets[sec].push(l.trim()); }
  const contact = { name: '', email: '', phone: '', location: '', link: '' };
  const all = lines.join('\n');
  contact.email = (all.match(EMAIL) || [''])[0];
  contact.phone = (all.match(PHONE) || [''])[0];
  const lk = buckets.head.join(' ').match(LINK); contact.link = lk ? lk[0] : '';
  const city = buckets.head.join(' | ').match(CITY); contact.location = city ? city[1].trim() : '';
  let headline = '';
  for (const l of buckets.head) {
    const stripped = l.replace(EMAIL, '').replace(PHONE, '').replace(LINK, '').replace(CITY, '').replace(/[|•·,]/g, ' ').trim();
    if (!stripped) continue;
    if (!contact.name && /^[A-Za-z][A-Za-z.' -]{1,60}$/.test(stripped) && stripped.split(/\s+/).length <= 5) { contact.name = stripped.replace(/\s+/g, ' '); continue; }
    if (contact.name && !headline && stripped.length <= 80) headline = stripped;
    else if (contact.name && !buckets.summary.length && stripped.length > 80) buckets.summary.push(stripped);
  }
  const anySection = ['summary', 'exp', 'edu', 'skills', 'certs'].some((k) => buckets[k].length);
  const r = cleanResume({
    contact,
    headline,
    summary: buckets.summary.join(' '),
    exp: parseExp(buckets.exp),
    edu: parseEdu(buckets.edu),
    skills: parseSkills(buckets.skills),
    certs: parseCerts(buckets.certs),
  });
  return { resume: r, found: { sections: anySection, jobs: r.exp.length, schools: r.edu.length, skills: r.skills.length, certs: r.certs.length, contact: !!(contact.email || contact.phone) }, text: lines.join('\n') };
}
