import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { readJournalRows, rotateJournal, archiveFiles } from '../runner/journal-store.mjs';

const row = (id, settledAt) => ({ id, variant: 'flip', allocated: false, pnl: -0.05, openedAt: settledAt, settledAt });

test('rotation moves old days to day files and readers see the same rows in the same order', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'jstore-'));
  const file = path.join(dir, 'journal.jsonl');
  const arch = path.join(dir, 'journal-archive');
  const rows = [row('a', '2026-12-01T10:00:00Z'), row('b', '2026-12-01T23:59:00Z'), row('c', '2026-12-02T00:10:00Z'), row('d', '2026-12-09T12:00:00Z'), row('e', '2026-12-10T12:00:00Z')];
  fs.writeFileSync(file, rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
  const before = readJournalRows({ file, dir: arch });
  const out = rotateJournal({ now: Date.parse('2026-12-10T13:00:00Z'), file, dir: arch, keepDays: 3 });
  assert.equal(out.moved, 3);
  assert.deepEqual(out.days, ['2026-12-01', '2026-12-02']);
  assert.deepEqual(archiveFiles(arch).map((f) => path.basename(f)), ['2026-12-01.jsonl', '2026-12-02.jsonl']);
  assert.deepEqual(readJournalRows({ file, dir: arch }), before);
  assert.equal(fs.readFileSync(file, 'utf8').trim().split('\n').length, 2);
  // A second pass moves nothing.
  assert.equal(rotateJournal({ now: Date.parse('2026-12-10T13:00:00Z'), file, dir: arch, keepDays: 3 }).moved, 0);
});

test('a row id in both the archive and the live file is read once, and bad lines are skipped', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'jstore-'));
  const file = path.join(dir, 'journal.jsonl');
  const arch = path.join(dir, 'journal-archive');
  fs.mkdirSync(arch);
  fs.writeFileSync(path.join(arch, '2026-12-01.jsonl'), JSON.stringify(row('a', '2026-12-01T10:00:00Z')) + '\n');
  fs.writeFileSync(file, [JSON.stringify(row('a', '2026-12-01T10:00:00Z')), '{bad', JSON.stringify(row('b', '2026-12-09T10:00:00Z'))].join('\n') + '\n');
  assert.deepEqual(readJournalRows({ file, dir: arch }).map((r) => r.id), ['a', 'b']);
});

test('missing files read as an empty journal', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'jstore-'));
  assert.deepEqual(readJournalRows({ file: path.join(dir, 'none.jsonl'), dir: path.join(dir, 'none') }), []);
  assert.equal(rotateJournal({ file: path.join(dir, 'none.jsonl'), dir: path.join(dir, 'none') }).moved, 0);
});
