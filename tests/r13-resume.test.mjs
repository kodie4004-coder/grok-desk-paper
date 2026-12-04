import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as R from '../engine/resume.js';
import { resumeHtml, resumeDocHtml, previewHtml, RS_MODES } from '../engine/resume-view.js';
import { EARN_SEGS } from '../engine/careers-view.js';

test('cleanResume caps fields, defaults the template, keeps blank rows for editing', () => {
  const c = R.cleanResume({ template: 'evil', contact: { name: 'x'.repeat(500) }, exp: [{}, { title: 'A' }], skills: ['a', 'a', 'b'] });
  assert.equal(c.template, 'classic');
  assert.equal(c.contact.name.length, 80);
  assert.equal(c.exp.length, 2);
  assert.deepEqual(c.skills, ['a', 'b']);
  assert.equal(R.compact(c).exp.length, 1);
  assert.ok(R.isEmpty(null));
});

test('example data is labeled as example data', () => {
  assert.equal(R.EXAMPLE_RESUME.example, true);
  assert.match(R.EXAMPLE_RESUME.summary, /^Example data/);
  assert.match(R.EXAMPLE_RESUME.contact.email, /@example\.com$/);
  assert.match(resumeDocHtml(R.EXAMPLE_RESUME), /Example data/);
  assert.doesNotMatch(resumeDocHtml(R.EXAMPLE_RESUME, { print: true }), /rs-ex/);
});

test('bullet helper reuses only the person\'s words and never invents numbers', () => {
  const cases = ['answered phones and helped customers with returns', 'Responsible for cleaning the kitchen', 'I was in charge of scheduling 12 staff', 'helped customers find products', 'customer service', 'worked the register'];
  for (const d of cases) {
    const out = R.strengthen(d);
    assert.ok(out.length >= 2, d);
    const inDigits = (d.match(/\d+/g) || []).join(',');
    for (const b of out) {
      assert.match(b, /^[A-Z]/);
      const outDigits = (b.replace(/\[[^\]]*\]/g, '').match(/\d+/g) || []).join(',');
      assert.equal(outDigits, inDigits, `${d} -> ${b}`);
    }
  }
  assert.match(R.strengthen('answered phones')[0], /^Answered phones/);
  assert.match(R.strengthen('Responsible for cleaning the kitchen')[0], /^Cleaned the kitchen/);
  assert.match(R.strengthen('helped customers find products')[0], /^Helped customers find products/);
  assert.match(R.strengthen('worked the register')[0], /^Operated the register/);
  assert.deepEqual(R.strengthen(''), []);
  assert.ok(R.hasPlaceholder(R.strengthen('sold phones')[0]));
});

test('experience months merge overlapping jobs', () => {
  const now = new Date(2026, 11, 15);
  assert.equal(R.monthsOfExperience([{ start: 'Jan 2020', end: 'Dec 2020' }, { start: 'Jun 2020', end: 'Jun 2021' }], now), 18);
  assert.equal(R.parseMonth('03/2021'), 2021 * 12 + 2);
  assert.equal(R.parseMonth('Present', now), 2026 * 12 + 11);
  assert.equal(R.yearsOfExperience([{ start: '2019', end: '2021' }], now), 3);
});

test('summary draft uses only the resume\'s own facts', () => {
  const s = R.summaryDraft({ headline: 'Line cook', skills: ['Food prep', 'Food safety'], exp: [{ title: 'Line cook', start: 'Jan 2022', end: 'Jan 2024', bullets: ['Prepared 200 meals per shift'] }] }, new Date(2026, 11, 15));
  assert.match(s, /^Line cook with 2\+ years of experience in food prep and food safety\. Prepared 200 meals per shift\./);
  assert.equal(R.summaryDraft({}), '');
});

test('checks flag brackets and missing pieces', () => {
  const ids = (r) => Object.fromEntries(R.resumeChecks(r).map((c) => [c.id, c.ok]));
  const ex = ids(R.EXAMPLE_RESUME);
  assert.equal(ex.contact, true); assert.equal(ex.brackets, false); assert.equal(ex.skills, true);
  const empty = ids({});
  assert.equal(empty.contact, false); assert.equal(empty.length, false);
});

test('plain text and DOCX exports', () => {
  const t = R.resumeText(R.EXAMPLE_RESUME);
  assert.match(t, /^JORDAN EXAMPLE\n/);
  for (const h of ['SUMMARY', 'EXPERIENCE', 'EDUCATION', 'SKILLS', 'CERTIFICATIONS']) assert.match(t, new RegExp(`\\n${h}\\n`));
  assert.equal(R.crc32(new TextEncoder().encode('123456789')), 0xcbf43926);
  const z = R.buildDocx(R.EXAMPLE_RESUME);
  const dv = new DataView(z.buffer);
  assert.equal(dv.getUint32(0, true), 0x04034b50);
  const eocd = z.length - 22;
  assert.equal(dv.getUint32(eocd, true), 0x06054b50);
  assert.equal(dv.getUint16(eocd + 10, true), 3);
  const xml = R.docxDocumentXml({ contact: { name: 'A <b>&' } });
  assert.match(xml, /A &lt;b&gt;&amp;/);
  assert.equal(R.fileBase(R.EXAMPLE_RESUME), 'jordan-example-resume');
});

test('views escape input, show templates, privacy note and delete button', () => {
  const evil = { contact: { name: '<img src=x onerror=alert(1)>' }, exp: [{ title: '<script>', bullets: ['a [#] b'] }] };
  const html = resumeDocHtml(evil);
  assert.doesNotMatch(html, /<img src=x|<script>/);
  assert.match(html, /<mark class="rs-fill">\[#\]<\/mark>/);
  const p = previewHtml(R.EXAMPLE_RESUME);
  for (const t of R.TEMPLATES) assert.match(p, new RegExp(`data-rs-tpl="${t.id}"`));
  assert.ok(R.TEMPLATES.length >= 3);
  assert.match(p, /data-rs-export="pdf"/); assert.match(p, /data-rs-export="docx"/); assert.match(p, /data-rs-export="txt"/);
  const full = resumeHtml({ mode: 'guided', r: R.EXAMPLE_RESUME });
  assert.match(full, /stays on this device/); assert.match(full, /data-rs-del/);
  assert.ok(RS_MODES.length >= 3);
  assert.ok(EARN_SEGS.some(([id]) => id === 'resume'));
  for (let i = 0; i < R.GUIDED_STEPS.length; i++) assert.match(resumeHtml({ mode: 'guided', r: {}, step: i }), /Question \d+ of/);
});

test('resume module stays local: no network calls in the engine', () => {
  for (const f of ['resume.js', 'resume-view.js']) {
    const src = readFileSync(new URL(`../engine/${f}`, import.meta.url), 'utf8');
    assert.doesNotMatch(src, /fetch\(|XMLHttpRequest|sendBeacon|WebSocket/);
  }
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(sw, /engine\/resume\.js/); assert.match(sw, /engine\/resume-view\.js/);
});

test('O*NET skills file covers all 46 careers with attribution', () => {
  const d = JSON.parse(readFileSync(new URL('../data/career-skills.json', import.meta.url)));
  const c = JSON.parse(readFileSync(new URL('../data/careers.json', import.meta.url)));
  assert.match(d.source.name, /O\*NET 31\.0/); assert.match(d.source.license, /CC BY 4\.0/);
  for (const r of c.rows) { assert.ok(d.occ[r.soc], r.soc); assert.ok(d.occ[r.soc].titles.length > 3, r.soc); }
});
