// All-time totals must include the archived journal days (data/journal-archive),
// read through runner/journal-store.mjs, and count a row id once when it is in
// both the archive and the live file. Day and 24-hour windows stay the same.
// Paper only.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const NOW = Date.parse('2026-12-12T12:00:00Z');

// Settled paper rows: old days (archived), recent days (live), and one old row
// that is also still in the live file.
function mk(id, variant, settledAt, pnl, allocated = false) {
  const family = variant.split('-')[0];
  return {
    id, variant, family, strategy: variant, role: allocated ? 'champion' : 'shadow', allocated,
    ticker: id, series: 'KXBTC15M', side: 'yes', ask: 0.5, contracts: 4, sizeUsd: 2, fee: 0.07, fees: 0.07,
    openedAt: new Date(Date.parse(settledAt) - 10 * 60000).toISOString(), closeTime: settledAt,
    window: settledAt.slice(0, 10), result: pnl > 0 ? 'yes' : 'no', won: pnl > 0, pnl,
    settledAt, paper: true, skipped: false,
  };
}
const ARCHIVED = [
  mk('a1', 'flip', '2026-12-01T10:00:00Z', -0.5),
  mk('a2', 'mom-settle', '2026-12-01T11:00:00Z', 0.25, true),
  mk('a3', 'late', '2026-12-03T09:00:00Z', 0.1),
  mk('a4', 'flip', '2026-12-05T09:00:00Z', -1.0),
  mk('a5', 'mom-settle', '2026-12-07T09:00:00Z', 0.3, true),
];
const LIVE = [
  mk('l1', 'flip', '2026-12-10T09:00:00Z', -0.2),
  mk('l2', 'mom-settle', '2026-12-11T20:00:00Z', 0.4, true),
  mk('l3', 'late', '2026-12-12T08:00:00Z', -0.3),
  mk('l4', 'flip', '2026-12-12T11:30:00Z', 0.15),
];
const DUP = ARCHIVED[2]; // a3 also present in the live file
const UNIQUE = [...ARCHIVED, ...LIVE];
const sum = (rows) => +rows.reduce((a, r) => a + r.pnl, 0).toFixed(4);
const jsonl = (rows) => rows.map((r) => JSON.stringify(r)).join('\n') + '\n';

function fixture() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'alltime-'));
  // Copies, not symlinks: write-today and the summary only run as a CLI when
  // their own path matches, and Node resolves symlinks.
  for (const name of ['runner', 'engine']) fs.cpSync(path.join(ROOT, name), path.join(dir, name), { recursive: true });
  fs.mkdirSync(path.join(dir, 'data', 'journal-archive'), { recursive: true });
  const byDay = new Map();
  for (const r of ARCHIVED) {
    const d = r.settledAt.slice(0, 10);
    if (!byDay.has(d)) byDay.set(d, []);
    byDay.get(d).push(r);
  }
  for (const [d, rows] of byDay) fs.writeFileSync(path.join(dir, 'data', 'journal-archive', d + '.jsonl'), jsonl(rows));
  fs.writeFileSync(path.join(dir, 'data', 'journal.jsonl'), jsonl([DUP, ...LIVE]));
  fs.writeFileSync(path.join(dir, 'data', 'meme-journal.jsonl'), '');
  fs.writeFileSync(path.join(dir, 'data', 'journal-open.json'), JSON.stringify({ entries: [] }));
  return dir;
}
function run(dir, script, args = []) {
  const out = spawnSync(process.execPath, [path.join(dir, 'runner', script), ...args], { cwd: dir, encoding: 'utf8', timeout: 120000 });
  assert.equal(out.status, 0, script + ' failed: ' + out.stderr);
  return out.stdout;
}
const readJson = (dir, f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));

test('the daily learning summary counts archived days once in all-time totals, and keeps the 24-hour window', () => {
  const dir = fixture();
  const doc = JSON.parse(run(dir, 'journal-summary.mjs', ['2026-12-12T12:00:00Z', '2026-12-11T12:00:00Z']));
  assert.equal(doc.overall.kalshiAll.n, UNIQUE.length, 'all-time settled count must include the archive, without the duplicate');
  assert.equal(doc.overall.kalshiAll.pnl, sum(UNIQUE), 'all-time net must include the archive, without the duplicate');
  assert.equal(doc.overall.kalshiAlloc.n, UNIQUE.filter((r) => r.allocated).length);
  assert.equal(doc.familyAll['mom-settle'].n, 3);
  // 24-hour window: only l2, l3, l4 settled inside it.
  assert.equal(doc.last24h.kalshiAll.n, 3);
  assert.equal(doc.last24h.kalshiAll.pnl, sum([LIVE[1], LIVE[2], LIVE[3]]));
  assert.equal(doc.utcDaySoFar.kalshiAll.n, 2);
  assert.equal(doc.source.rowsRead, UNIQUE.length);
});

test('nightly lessons and the morning report count archived days in all-time lines', () => {
  const dir = fixture();
  run(dir, 'learn-nightly.mjs');
  const lessons = readJson(dir, 'data/lessons.json');
  const line = lessons.summary.find((s) => s.startsWith('All settled lines:'));
  assert.ok(line, 'lessons summary has the all-time line');
  assert.match(line, new RegExp('n ' + UNIQUE.length + ','), 'lessons all-time count must include the archive: ' + line);
  const morning = readJson(dir, 'data/morning.json');
  assert.ok(morning.lessons.some((s) => s.includes('All settled lines: n ' + UNIQUE.length + ',')), 'morning report all-time line must include the archive');
  assert.match(fs.readFileSync(path.join(dir, 'LESSONS.md'), 'utf8'), new RegExp('All settled lines: n ' + UNIQUE.length + ','));
});

test('desk UI totals (bets.json, lines.json) count archived days once', () => {
  const dir = fixture();
  run(dir, 'write-today.mjs');
  const bets = readJson(dir, 'data/bets.json');
  assert.equal(bets.totals.n, UNIQUE.length, 'Bets all-time count must include the archive, without the duplicate');
  assert.ok(Math.abs(bets.totals.net - sum(UNIQUE)) < 0.011, 'Bets all-time net must include the archive: ' + bets.totals.net);
  const lines = readJson(dir, 'data/lines.json');
  assert.equal(lines.n, UNIQUE.length, 'lines.json (buy-in re-scale) must include the archive');
});

test('the morning report catch-up in the snapshot chain counts archived days', () => {
  const dir = fixture();
  run(dir, 'learn-nightly.mjs');
  const today = new Date().toISOString().slice(0, 10);
  const lessons = readJson(dir, 'data/lessons.json');
  lessons.generatedAt = today + 'T00:05:00.000Z';
  fs.writeFileSync(path.join(dir, 'data/lessons.json'), JSON.stringify(lessons));
  fs.writeFileSync(path.join(dir, 'data/morning.json'), JSON.stringify({ generatedAt: '2026-12-01T00:05:00.000Z', lessons: [] }));
  fs.writeFileSync(path.join(dir, 'data/filings.json'), JSON.stringify({ collectedAt: new Date().toISOString() }));
  fs.writeFileSync(path.join(dir, 'data/yields.json'), JSON.stringify({ fetchedAt: new Date().toISOString() }));
  run(dir, 'daily-jobs.mjs');
  const morning = readJson(dir, 'data/morning.json');
  assert.ok((morning.lessons || []).some((s) => s.includes('All settled lines: n ' + UNIQUE.length + ',')), 'caught-up morning report must include the archive: ' + JSON.stringify(morning.lessons));
});

test('no runner, engine or app file reads data/journal.jsonl without the archive', () => {
  const files = ['app.js', 'sw.js'];
  for (const d of ['runner', 'engine']) for (const f of fs.readdirSync(path.join(ROOT, d))) if (/\.(mjs|js)$/.test(f)) files.push(d + '/' + f);
  const bad = [];
  for (const f of files) {
    if (f === 'runner/journal-store.mjs') continue;
    const src = fs.readFileSync(path.join(ROOT, f), 'utf8');
    for (const line of src.split('\n')) {
      if (/^\s*(\/\/|\*)/.test(line)) continue;
      if (/(^|[^\w-])journal\.jsonl/.test(line) && /(readFileSync|fetch\(|readJsonl|createReadStream)/.test(line) && !/appendFileSync|writeFileSync/.test(line)) bad.push(f + ': ' + line.trim());
    }
  }
  assert.deepEqual(bad, [], 'these read the live journal only; use readJournalRows() from runner/journal-store.mjs');
});
