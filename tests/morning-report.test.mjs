import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));

function scratch() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'morning-'));
  for (const d of ['runner', 'engine', 'data']) fs.cpSync(path.join(root, d), path.join(dir, d), { recursive: true });
  const today = new Date().toISOString().slice(0, 10);
  const lessons = JSON.parse(fs.readFileSync(path.join(dir, 'data/lessons.json'), 'utf8'));
  lessons.generatedAt = today + 'T00:08:00.000Z';
  fs.writeFileSync(path.join(dir, 'data/lessons.json'), JSON.stringify(lessons));
  // Keep the other daily jobs quiet so the test stays offline.
  fs.writeFileSync(path.join(dir, 'data/filings.json'), JSON.stringify({ collectedAt: today + 'T06:00:00.000Z' }));
  fs.writeFileSync(path.join(dir, 'data/yields.json'), JSON.stringify({ fetchedAt: new Date().toISOString() }));
  return { dir, today };
}

test('daily jobs catch up a morning report left behind by the backup lessons job, without touching the brain', () => {
  const { dir, today } = scratch();
  fs.writeFileSync(path.join(dir, 'data/morning.json'), JSON.stringify({ paper: true, day: 'old', generatedAt: '2020-01-01T00:00:00.000Z' }));
  const brainBefore = fs.readFileSync(path.join(dir, 'data/brain.json'), 'utf8');
  const lessonsBefore = fs.readFileSync(path.join(dir, 'data/lessons.json'), 'utf8');
  const run = spawnSync(process.execPath, ['runner/daily-jobs.mjs'], { cwd: dir, encoding: 'utf8', timeout: 120000 });
  assert.equal(run.status, 0, run.stderr);
  assert.match(run.stdout, /morning report caught up/);
  const morning = JSON.parse(fs.readFileSync(path.join(dir, 'data/morning.json'), 'utf8'));
  assert.equal(morning.generatedAt.slice(0, 10), today);
  assert.equal(typeof morning.trades, 'number');
  assert.equal(fs.readFileSync(path.join(dir, 'data/brain.json'), 'utf8'), brainBefore);
  assert.equal(fs.readFileSync(path.join(dir, 'data/lessons.json'), 'utf8'), lessonsBefore);

  const again = spawnSync(process.execPath, ['runner/daily-jobs.mjs'], { cwd: dir, encoding: 'utf8', timeout: 120000 });
  assert.equal(again.status, 0, again.stderr);
  assert.match(again.stdout, /morning report fresh/);
  assert.equal(JSON.parse(fs.readFileSync(path.join(dir, 'data/morning.json'), 'utf8')).generatedAt, morning.generatedAt);
  fs.rmSync(dir, { recursive: true, force: true });
});
