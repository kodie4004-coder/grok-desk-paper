import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';
import * as P from '../engine/resume-parse.js';
import * as M from '../engine/resume-match.js';
import { zipStore, EXAMPLE_RESUME } from '../engine/resume.js';
import { matchHtml, importHtml, novaRead, band } from '../engine/match-view.js';
import { lessonById } from '../engine/lessons.js';
import { careerChatHtml } from '../engine/nova-view.js';

const careers = JSON.parse(readFileSync(new URL('../data/careers.json', import.meta.url)));
const db = JSON.parse(readFileSync(new URL('../data/career-skills.json', import.meta.url)));
const sample = readFileSync(new URL('./fixtures/resume-example.txt', import.meta.url), 'utf8');

test('text import finds contact, jobs, schools, skills and certs without inventing any', () => {
  const { resume: r, found } = P.parseResumeText(sample);
  assert.equal(r.contact.email, 'jordan@example.com');
  assert.equal(r.contact.phone, '(555) 010-0000');
  assert.equal(r.contact.location, 'Columbus, OH');
  assert.equal(found.jobs, 2);
  assert.equal(r.exp[0].title, 'Maintenance Technician'); assert.equal(r.exp[0].org, 'Example Apartments');
  assert.equal(r.exp[0].start, 'Mar 2021'); assert.equal(r.exp[0].end, 'Present');
  assert.equal(r.exp[0].bullets.length, 2); assert.equal(r.exp[1].bullets.length, 2);
  assert.equal(r.edu[0].degree, 'Associate of Applied Science'); assert.equal(r.edu[0].field, 'Electrical Technology');
  assert.ok(r.skills.includes('AutoCAD'));
  assert.equal(r.certs.length, 2);
  // Every bullet comes from the source text.
  for (const b of r.exp.flatMap((e) => e.bullets)) assert.ok(sample.includes(b), b);
  const none = P.parseResumeText('just some words with no structure at all, nothing more here to read');
  assert.equal(none.found.sections, false);
});

test('PDF-style text (no bullet glyphs, letter-spaced headings) still splits jobs', () => {
  const t = 'Sam Example\nsam@example.com\nE X P E R I E N C E\nCook, Example Diner   Jan 2020 – Present\nPrepared 150 meals per shift\nTrained 4 new cooks\nDishwasher, Example Cafe   2018 - 2019\nKept the kitchen clean\nS K I L L S\nFood safety, Knife skills';
  const { resume: r } = P.parseResumeText(t);
  assert.equal(r.exp.length, 2);
  assert.deepEqual(r.exp[0].bullets, ['Prepared 150 meals per shift', 'Trained 4 new cooks']);
  assert.deepEqual(r.skills, ['Food safety', 'Knife skills']);
  assert.equal(P.headingOf('S U M M A R Y'), 'summary');
  assert.equal(P.headingOf('Work Experience:'), 'exp');
});

test('pdf.js text items become ordered lines', () => {
  const items = [{ str: 'World', transform: [1, 0, 0, 1, 60, 700], width: 30 }, { str: 'Hello', transform: [1, 0, 0, 1, 10, 700], width: 30 }, { str: 'Next line', transform: [1, 0, 0, 1, 10, 680], width: 50 }];
  assert.equal(P.pdfItemsToText([items]), 'Hello World\nNext line');
  assert.ok(existsSync(new URL('../vendor/pdfjs/pdf.min.mjs', import.meta.url)));
  assert.ok(existsSync(new URL('../vendor/pdfjs/pdf.worker.min.mjs', import.meta.url)));
  assert.match(readFileSync(new URL('../vendor/pdfjs/LICENSE', import.meta.url), 'utf8'), /Apache License/);
});

test('DOCX import reads stored and deflated zips', async () => {
  const xml = '<w:document><w:body><w:p><w:r><w:t>Jordan Example</w:t></w:r></w:p><w:p><w:pPr><w:numPr/></w:pPr><w:r><w:t xml:space="preserve">Fixed &amp; installed</w:t></w:r></w:p></w:body></w:document>';
  const stored = zipStore([['word/document.xml', xml]]);
  assert.equal(await P.docxToText(stored), 'Jordan Example\n• Fixed & installed');
  // Same zip but deflated (method 8), the way Word writes it.
  const data = new TextEncoder().encode(xml); const comp = deflateRawSync(data);
  const z = zipStore([['word/document.xml', comp]]);
  const dv = new DataView(z.buffer); dv.setUint16(8, 8, true); dv.setUint32(22, data.length, true);
  const cd = dv.getUint32(z.length - 22 + 16, true); dv.setUint16(cd + 10, 8, true);
  assert.equal(await P.docxToText(z, async (d) => new Uint8Array(await import('node:zlib').then((zl) => zl.inflateRawSync(d)))), 'Jordan Example\n• Fixed & installed');
  assert.equal(P.kindOf('cv.PDF'), 'pdf'); assert.equal(P.kindOf('cv.docx'), 'docx'); assert.equal(P.kindOf('cv.doc'), 'doc'); assert.equal(P.kindOf('cv.exe'), null);
});

test('career match ranks real BLS careers with O*NET evidence and education fit', () => {
  const { resume } = P.parseResumeText(sample);
  const prof = M.extractProfile(resume, sample);
  const res = M.matchCareers(prof, careers, db);
  assert.equal(res.count, 46);
  assert.equal(res.top[0].row.title, 'Electricians');
  const titles = res.top.map((m) => m.row.title);
  assert.ok(titles.some((t) => /Heating|Plumbers|Wind/.test(t)));
  for (const m of res.top) {
    const row = careers.rows.find((r) => r.soc === m.soc);
    assert.equal(m.row.pay, row.pay); assert.equal(m.row.growth, row.growth);
    assert.ok(m.score >= 0 && m.score <= 99);
    for (const g of m.gaps) assert.ok(g.kind === 'skill' ? db.occ[m.soc].skills.some(([n]) => n === g.name) : db.occ[m.soc].demand.includes(g.name), g.name);
  }
  const dev = M.extractProfile({ headline: 'Software developer', exp: [{ title: 'Software Developer', bullets: ['Built React and Python apps'] }], skills: ['JavaScript', 'Python', 'Git'], edu: [{ degree: 'Bachelor of Science', school: 'Example University' }] });
  assert.equal(M.matchCareers(dev, careers, db).top[0].row.title, 'Software developers');
  const hs = M.extractProfile({ exp: [{ title: 'Software Developer' }], edu: [{ degree: 'High school diploma', school: 'Example HS' }] });
  assert.ok(M.matchCareers(hs, careers, db).top.find((m) => m.row.title === 'Software developers').eduGap > 0);
});

test('raise move uses only the given pay or a BLS median', () => {
  const m = { row: careers.rows.find((r) => r.title === 'Electricians') };
  const mv = M.raiseMove(m, { currentPay: 48000 });
  assert.equal(mv.kind, 'raise'); assert.equal(mv.raise, m.row.pay - 48000);
  assert.equal(mv.monthly, Math.round(mv.raise * M.TAKE_HOME / 12)); assert.equal(mv.save, Math.round(mv.monthly * 0.5));
  assert.equal(M.raiseMove(m, {}).kind, 'unknown');
  assert.equal(M.raiseMove(m, { currentPay: 1e6 }).kind, 'none');
  for (const id of M.lessonsFor({ eduGap: 1 }, mv)) assert.ok(lessonById(id), id);
});

test('anonymized summary has no name, contact, links or employers and fits 2 KB', () => {
  const r = { ...EXAMPLE_RESUME, contact: { name: 'Jordan Example', email: 'jordan@example.com', phone: '(555) 010-0000', location: 'Columbus, OH', link: 'linkedin.com/in/jordan' }, skills: [...EXAMPLE_RESUME.skills, 'call 555-010-0000', 'mail me a@b.co', ...Array.from({ length: 30 }, (_, i) => `Skill number ${i} with a long name`)] };
  const s = M.anonSummary(M.extractProfile(r));
  assert.ok(s.length <= 2048);
  for (const bad of ['Jordan', 'example.com', '555', 'Columbus', 'linkedin', 'Example Apartments', 'Example Hardware', '@']) assert.ok(!s.includes(bad), bad);
  assert.deepEqual(Object.keys(JSON.parse(s)), ['titles', 'skills', 'years', 'edu']);
});

test('chat intents are recognized locally', () => {
  assert.equal(M.resumeIntent('build my resume'), 'build');
  assert.equal(M.resumeIntent('Can you help me make a CV?'), 'build');
  assert.equal(M.resumeIntent('what career fits me'), 'match');
  assert.equal(M.resumeIntent('Which jobs are good for me?'), 'match');
  assert.equal(M.resumeIntent('import my resume'), 'import');
  assert.equal(M.resumeIntent('review my resume'), 'match');
  assert.equal(M.resumeIntent('save $3,000 for an emergency fund'), null);
  assert.equal(M.resumeIntent('build a three-fund portfolio'), null);
});

test('views cite BLS and O*NET, label the fit and show empty states', () => {
  const { resume } = P.parseResumeText(sample);
  const prof = M.extractProfile(resume, sample);
  const res = M.matchCareers(prof, careers, db);
  const mv = { ...M.raiseMove(res.top[0], { currentPay: 48000 }), match: res.top[0], lessons: ['tax-brackets'] };
  const html = matchHtml({ empty: false, ready: true, profile: prof, res, move: mv });
  assert.match(html, /O\*NET 31\.0 Database/); assert.match(html, /CC BY 4\.0/); assert.match(html, /bls\.gov/);
  assert.match(html, /not a prediction/); assert.match(html, /onetonline\.org\/link\/summary\//);
  assert.match(html, /apprenticeship\.gov/); assert.match(html, /an assumption/);
  assert.match(matchHtml({ empty: true }), /data-rs-mode="import"/);
  assert.match(importHtml(), /never uploaded/);
  assert.match(novaRead(prof, res), /electricians \(fit \d+\)/);
  assert.equal(band(70).k, 'strong'); assert.equal(band(10).k, 'stretch');
  assert.match(careerChatHtml({ title: 'x', text: '<b>', top: [{ title: 'A', pay: 1000, growth: 2, score: 50 }], actions: [['match', 'Go']] }), /&lt;b&gt;.*data-nv-rs="match"/s);
});

test('nothing in the match or import engines talks to the network', () => {
  for (const f of ['resume-parse.js', 'resume-match.js', 'match-view.js']) assert.doesNotMatch(readFileSync(new URL(`../engine/${f}`, import.meta.url), 'utf8'), /fetch\(|XMLHttpRequest|sendBeacon|WebSocket/);
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  for (const f of ['resume-parse', 'resume-match', 'match-view']) assert.match(sw, new RegExp(`engine/${f}\\.js`));
  const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const i = app.indexOf('const ri = resumeIntent(q);'); const j = app.indexOf('understand(q, ctx');
  assert.ok(i > 0 && j > i, 'resume intents are handled before the model is asked');
});

test('PDF-style text: kerned letter-spaced headings and a high school diploma', async () => {
  const P = await import('../engine/resume-parse.js');
  const t = ['Jordan Example', 'Columbus, OH | (555) 010-0000 | jordan@example.com', 'E D U C AT I O N', 'High school diploma, Example High School   2019',
    'C E R T I F I C AT I O N S', 'OSHA 10 (example), OSHA Outreach (2022)'].join('\n');
  assert.equal(P.headingOf('E D U C AT I O N'), 'edu');
  assert.equal(P.headingOf('S U M M A RY'), 'summary');
  const r = P.parseResumeText(t).resume;
  assert.deepEqual([r.edu[0].school, r.edu[0].degree, r.edu[0].year], ['Example High School', 'High school diploma', '2019']);
  assert.equal(r.certs.length, 1);
});
