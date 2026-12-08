import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cleanLifePath, cleanLocation, hasAnswers, toResume, rankPaths, pickPaths, searchTitle, jobLinks, nextSteps, mergeIntoResume, lifeIntent } from '../engine/lifepath.js';
import { lifePathHtml, intakeHtml } from '../engine/lifepath-view.js';
import { interpret, sanitizeArgs, plan } from '../engine/manager.js';
import { EXAMPLE_RESUME } from '../engine/resume.js';

const careers = JSON.parse(readFileSync(new URL('../data/careers.json', import.meta.url)));
const skills = JSON.parse(readFileSync(new URL('../data/career-skills.json', import.meta.url)));
const warehouse = { work: [{ title: 'Warehouse associate', years: 3, did: 'Forklift; inventory counts; shipping and receiving; trained new hires' }], school: 'hs', goals: ['pay', 'hands'], location: 'Tampa, FL' };
const helpdesk = { work: [{ title: 'Help desk technician', years: 2, did: 'troubleshooting windows, active directory, tickets, python scripts' }], school: 'assoc', field: 'IT', goals: ['tech', 'pay'] };

test('answers are cleaned; location keeps only plain place text', () => {
  const c = cleanLifePath({ work: [{ title: ' Cashier ', years: '2.3' }, {}], goals: ['pay', 'nope', 'pay'], school: 'x', location: 'Tampa, FL <script>' });
  assert.equal(c.work.length, 1); assert.equal(c.work[0].years, 2.5); assert.deepEqual(c.goals, ['pay']); assert.equal(c.school, 'hs');
  assert.equal(c.location, 'Tampa, FL script');
  assert.equal(cleanLocation('33602'), '33602');
  assert.equal(hasAnswers({}), false); assert.equal(hasAnswers({ enjoy: 'fixing things' }), true);
});

test('three distinct paths from real BLS rows; start-now needs no extra degree', () => {
  for (const lp of [warehouse, helpdesk]) {
    const ps = pickPaths(rankPaths(lp, careers, skills));
    assert.equal(ps.length, 3);
    assert.equal(new Set(ps.map((p) => p.m.soc)).size, 3);
    assert.deepEqual(ps.map((p) => p.kind), ['now', 'up', 'leap']);
    assert.equal(ps[0].m.eduGap, 0);
    for (const p of ps) assert.ok(careers.rows.some((r) => r.soc === p.m.soc && r.pay === p.m.row.pay), 'pay comes from the BLS row');
  }
  const it = pickPaths(rankPaths(helpdesk, careers, skills));
  assert.equal(it[0].m.row.cat, 'tech');
  assert.ok(it[1].m.row.pay > it[0].m.row.pay);
});

test('job links are search URLs on Indeed, LinkedIn and USAJobs, never listings', () => {
  const l = jobLinks('electrician', 'Tampa, FL');
  assert.deepEqual(l.map((x) => x.site), ['Indeed', 'LinkedIn', 'USAJobs']);
  assert.equal(l[0].url, 'https://www.indeed.com/jobs?q=electrician&l=Tampa%2C%20FL');
  assert.equal(l[1].url, 'https://www.linkedin.com/jobs/search/?keywords=electrician&location=Tampa%2C%20FL');
  assert.equal(l[2].url, 'https://www.usajobs.gov/Search/Results?k=electrician&l=Tampa%2C%20FL');
  assert.equal(jobLinks('nurse', '', { remote: true }).length, 4);
  assert.deepEqual(jobLinks('', 'Tampa'), []);
  assert.equal(searchTitle({ soc: '47-2111', title: 'Electricians' }), 'electrician');
  assert.equal(searchTitle({ soc: '53-3032', title: 'Heavy and tractor-trailer truck drivers' }), 'CDL truck driver');
  for (const r of careers.rows) { const t = searchTitle(r); assert.ok(t.length >= 3 && !/s$/.test(t) || /ss$|analysis$/.test(t), `${r.title} -> ${t}`); }
});

test('resume draft: duties become bullets, school maps, an existing resume is never wiped', () => {
  const r = toResume({ ...warehouse, work: [{ title: 'Cashier', org: 'Target', did: 'customer service; cash handling. Opened and closed the store.' }] }, { target: 'Pharmacy technicians' });
  assert.equal(r.target, 'Pharmacy technicians'); assert.equal(r.contact.location, 'Tampa, FL');
  assert.deepEqual(r.exp[0].bullets, ['Customer service', 'Cash handling', 'Opened and closed the store']);
  assert.equal(r.edu[0].degree, 'High school diploma');
  const m = mergeIntoResume(EXAMPLE_RESUME, warehouse, 'Electricians');
  assert.equal(m.target, 'Electricians'); assert.equal(m.contact.name, EXAMPLE_RESUME.contact.name);
  assert.equal(m.exp.length, EXAMPLE_RESUME.exp.length + 1); assert.deepEqual(m.edu, EXAMPLE_RESUME.edu);
  for (const s of EXAMPLE_RESUME.skills) assert.ok(m.skills.includes(s));
});

test('next steps link to Department of Labor training when school is short', () => {
  const ps = pickPaths(rankPaths(warehouse, careers, skills));
  const leap = ps.find((p) => p.m.eduGap > 0) || ps[2];
  const st = nextSteps(leap, warehouse);
  assert.ok(st.some((x) => x.link && /careeronestop|apprenticeship\.gov/.test(x.link.url)));
});

test('views: intake form, results with links, honest notices, no "Grok"', () => {
  const f = intakeHtml({});
  for (const k of ['w0title', 'w0years', 'w0did', 'school', 'goal', 'location']) assert.match(f, new RegExp(`name="${k}"`));
  const h = lifePathHtml({ lp: warehouse, ranked: rankPaths(warehouse, careers, skills), ready: true });
  assert.equal((h.match(/class="card lf-path/g) || []).length, 3);
  assert.match(h, /indeed\.com\/jobs\?q=/); assert.match(h, /near Tampa, FL/); assert.match(h, /data-lf-resume=/);
  assert.match(h, /rel="noopener noreferrer"/); assert.match(h, /doesn't list, rank or vet jobs/);
  assert.match(lifePathHtml({ lp: warehouse, ready: false }), /Loading/);
  assert.match(lifePathHtml({ lp: {} }), /data-lf-form/);
  assert.doesNotMatch(h + f, /grok/i);
});

test('Nova understands life path, local jobs, games and challenges', () => {
  const a = interpret('find a job in Tampa, FL');
  assert.equal(a.type, 'lifepath.open'); assert.equal(a.args.location, 'Tampa, FL');
  const p = plan({ ...a, args: sanitizeArgs(a.type, a.args) });
  assert.equal(p.nav.open, 'lifepath'); assert.equal(p.nav.location, 'Tampa, FL'); assert.equal(p.ops.length, 0);
  assert.equal(lifeIntent('find me nursing jobs near 33602').title, 'nursing');
  assert.equal(lifeIntent('find me a job').title, '');
  assert.equal(interpret('what career should I pick').type, 'lifepath.open');
  assert.deepEqual(interpret('open the games').args, { tab: 'games' });
  assert.deepEqual(interpret('how do I start saving').args, { tab: 'challenges' });
  assert.deepEqual(interpret('show savings challenges').args, { tab: 'challenges' });
  assert.equal(interpret('buy real bitcoin').type, 'blocked.real');
});
