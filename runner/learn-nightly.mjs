// Nightly paper post-mortem. Writes lessons. Does not edit strategy thresholds.
import fs from 'node:fs';
import { reviewBrain, riskShadow, shadowDecisionLine, benchReturnLine, lessonsDocument, lessonsMarkdown, morningReport, defaultBrain, nextBenchReturned } from '../engine/learn.js';
import { GATE_PRIOR } from '../engine/gate-prior.js';
import { loadRollingBench, updateRollingBench } from './rolling-bench.mjs';
import { readJournalRows } from './journal-store.mjs';

const rows = readJournalRows();
const memeRows = fs.existsSync('data/meme-journal.jsonl')
  ? fs.readFileSync('data/meme-journal.jsonl', 'utf8').split('\n').filter(Boolean).map((line) => { try { return JSON.parse(line); } catch { return null; } }).filter(Boolean)
  : [];
const brain = fs.existsSync('data/brain.json') ? JSON.parse(fs.readFileSync('data/brain.json', 'utf8')) : defaultBrain();
const now = Date.now();
// Apply tonight's returns before weights. A book that comes back is judged
// only on rows after the return day, same cut as the bench-return rule.
try {
  updateRollingBench({ rows, memeRows, returned: nextBenchReturned(brain, rows, now), now });
} catch (err) {
  console.log('rolling bench skipped', err.message);
  loadRollingBench();
}
const reviewed = reviewBrain(brain, rows, now);
const risk = riskShadow(reviewed, rows, now);
reviewed.shadow = risk.shadow;
reviewed.shadowSince = risk.shadowSince;
reviewed.shadowReturned = risk.shadowReturned || {};
if (!reviewed.experimentSince) {
  const opened = rows.map((row) => row.openedAt).filter(Boolean).sort();
  reviewed.experimentSince = opened[0] || new Date(now).toISOString();
}
{ const back = benchReturnLine(reviewed.backFromBench); if (back) reviewed.decisions.push(back); }
delete reviewed.backFromBench;
{ const line = shadowDecisionLine(risk.shadow, reviewed.weights); if (line) reviewed.decisions.push(line); }
const doc = lessonsDocument(rows, GATE_PRIOR, reviewed, now, memeRows);
fs.mkdirSync('data', { recursive: true });
fs.writeFileSync('data/brain.json', JSON.stringify(reviewed, null, 2));
fs.writeFileSync('data/lessons.json', JSON.stringify(doc, null, 2));
fs.writeFileSync('LESSONS.md', lessonsMarkdown(doc));
fs.writeFileSync('data/morning.json', JSON.stringify(morningReport(rows, reviewed, doc.summary, now, doc.decay), null, 2));
console.log('lessons', doc.lessons.length, 'frozen', doc.frozen.length);
for (const row of doc.guard?.pairs || []) console.log('guard', row.id, 'n', row.n, 'mean', row.mean, 'parent', row.parent, 'n', row.parentN, 'mean', row.parentMean);
