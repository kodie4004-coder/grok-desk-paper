import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const helper = resolve('runner/push-with-retry.sh');
const git = (cwd, ...args) => {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${r.stderr}`);
  return r.stdout.trim();
};

function setup() {
  const root = mkdtempSync(join(tmpdir(), 'pushretry-'));
  const origin = join(root, 'origin.git');
  git(root, 'init', '-q', '--bare', '-b', 'main', origin);
  const seed = join(root, 'seed');
  git(root, 'clone', '-q', origin, seed);
  for (const r of [seed]) { git(r, 'config', 'user.email', 't@t'); git(r, 'config', 'user.name', 't'); }
  writeFileSync(join(seed, 'owned.json'), '1\n');
  writeFileSync(join(seed, 'scratch.json'), 'a\n');
  writeFileSync(join(seed, 'other.json'), 'x\n');
  git(seed, 'add', '.');
  git(seed, 'commit', '-q', '-m', 'seed');
  git(seed, 'push', '-q', 'origin', 'HEAD:main');
  const job = join(root, 'job');
  git(root, 'clone', '-q', origin, job);
  // Another job moves main while this one works.
  writeFileSync(join(seed, 'other.json'), 'y\n');
  git(seed, 'commit', '-q', '-am', 'chain');
  git(seed, 'push', '-q', 'origin', 'HEAD:main');
  return { origin, job, seed };
}

test('push-with-retry rebases past unrelated unstaged edits (2026-12-05 lessons failure)', () => {
  const { job, seed } = setup();
  writeFileSync(join(job, 'owned.json'), '2\n');
  writeFileSync(join(job, 'scratch.json'), 'b\n'); // modified, not owned
  const r = spawnSync('bash', [helper, 'Update owned', 'owned.json'], {
    cwd: job, encoding: 'utf8', env: { ...process.env, SNAP_PUSH_SLEEP: '0' },
  });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /pushed on attempt 2/);
  git(seed, 'pull', '-q', 'origin', 'main');
  assert.equal(readFileSync(join(seed, 'owned.json'), 'utf8'), '2\n');
  assert.equal(readFileSync(join(seed, 'other.json'), 'utf8'), 'y\n');
  assert.equal(readFileSync(join(seed, 'scratch.json'), 'utf8'), 'a\n');
});
