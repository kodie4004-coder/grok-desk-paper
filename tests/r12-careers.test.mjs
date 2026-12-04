import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { filterCareers, eduRank, growthLabel, validCareers, raiseEffect, onetUrl } from '../engine/careers.js';
import { earnHtml, careerSheetHtml } from '../engine/careers-view.js';
import { freedomPlan, yearsToTarget } from '../engine/freedom.js';

const doc = JSON.parse(fs.readFileSync('data/careers.json', 'utf8'));

test('careers data: real BLS rows with sources, May 2025 pay and the all-jobs median', () => {
  assert.ok(validCareers(doc));
  assert.equal(doc.allMedian, 50980);
  assert.match(doc.sources.table.url, /^https:\/\/www\.bls\.gov\/emp\//);
  const sd = doc.rows.find((r) => r.soc === '15-1252');
  assert.equal(sd.pay, 135980); assert.equal(sd.growth, 10.2);
  const np = doc.rows.find((r) => r.soc === '29-1171');
  assert.equal(np.pay, 132300); assert.equal(np.growth, 41);
  const el = doc.rows.find((r) => r.soc === '47-2111');
  assert.equal(el.pay, 63190); assert.match(el.url, /^https:\/\/www\.bls\.gov\/ooh\//);
  for (const r of doc.rows) { assert.ok(r.pay > 20000 && r.pay < 300000, r.title); assert.ok(r.cat, r.title); if (r.src === 'ooh') assert.ok(r.url, r.title); }
  assert.equal(doc.eduPays.length, 8);
  assert.deepEqual(doc.eduPays[3], ["Bachelor's degree", 1578, 2.8]);
});

test('career filters: category, education ceiling, sort and search', () => {
  assert.equal(filterCareers(doc.rows, { cat: 'trades' }).length, 6);
  const nodeg = filterCareers(doc.rows, { edu: 'nodegree' });
  assert.ok(nodeg.length >= 8 && nodeg.every((r) => eduRank(r.edu) <= 2));
  assert.ok(filterCareers(doc.rows, { edu: 'adv' }).every((r) => eduRank(r.edu) >= 5));
  const g = filterCareers(doc.rows, { sort: 'growth' });
  assert.ok(g[0].growth >= g[1].growth);
  assert.equal(filterCareers(doc.rows, { q: 'electric' }).some((r) => r.soc === '47-2111'), true);
  assert.deepEqual([7, 5, 3, 1, -1].map((x) => growthLabel(x).k), ['hot', 'up', 'flat', 'slow', 'down']);
  assert.equal(onetUrl('15-1252'), 'https://www.onetonline.org/link/summary/15-1252.00');
});

test('earn views: cards, sheet sources, side income shows no income figures, raise effect', () => {
  assert.equal((earnHtml({ doc }).match(/class="er-card"/g) || []).length, doc.rows.length);
  const sheet = careerSheetHtml(doc.rows.find((r) => r.soc === '47-2111'), doc);
  assert.match(sheet, /bls\.gov\/ooh\/construction-and-extraction\/electricians\.htm/);
  assert.match(sheet, /apprenticeship\.gov/);
  const side = earnHtml({ doc, seg: 'side' });
  assert.match(side, /irs\.gov/);
  const card = side.slice(side.indexOf('er-side-g'), side.indexOf('sv-verdict'));
  assert.doesNotMatch(card, /\$\d/);
  const plan = freedomPlan({ takeHome: 4000, spend: 3200 }, []);
  const r = raiseEffect(plan, 300, yearsToTarget);
  assert.ok(r.saved > 0);
  assert.match(earnHtml({ doc, seg: 'paths', raise: r }), /years sooner/);
});
