// Run the once-a-day jobs from the snapshot chain when the UTC day is new.
// Cron remains a backup. A filings failure does not stop the Kalshi chain.
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';

function dayOf(iso) {
  const t = Date.parse(iso || '');
  return Number.isFinite(t) ? new Date(t).toISOString().slice(0, 10) : '';
}

const today = new Date().toISOString().slice(0, 10);
let lessonsDay = '';
if (fs.existsSync('data/lessons.json')) {
  try { lessonsDay = dayOf(JSON.parse(fs.readFileSync('data/lessons.json', 'utf8')).generatedAt); } catch { lessonsDay = ''; }
}
if (lessonsDay === today) console.log('lessons already ran', today);
else {
  console.log('running lessons for', today);
  const run = spawnSync(process.execPath, ['runner/learn-nightly.mjs'], { stdio: 'inherit' });
  if (run.status) process.exit(run.status || 1);
}

let filingsDay = '';
if (fs.existsSync('data/filings.json')) {
  try { filingsDay = dayOf(JSON.parse(fs.readFileSync('data/filings.json', 'utf8')).collectedAt); } catch { filingsDay = ''; }
}
if (filingsDay === today) console.log('filings already ran', today);
else {
  console.log('running filings snapshot');
  const run = spawnSync(process.execPath, ['runner/collect-filings.mjs'], { stdio: 'inherit' });
  if (run.status) console.log('filings failed and the Kalshi chain continues', run.status);
}

// Rate board yields (DefiLlama, trimmed): every 6 hours from the snapshot
// chain. Read only; a failure never stops the Kalshi chain.
let yieldsAt = 0;
if (fs.existsSync('data/yields.json')) {
  try { yieldsAt = Date.parse(JSON.parse(fs.readFileSync('data/yields.json', 'utf8')).fetchedAt) || 0; } catch { yieldsAt = 0; }
}
if (Date.now() - yieldsAt < 6 * 3600e3) console.log('yields fresh');
else {
  const run = spawnSync(process.execPath, ['runner/yields-snapshot.mjs'], { stdio: 'inherit', timeout: 60e3 });
  if (run.status) console.log('yields snapshot failed and the Kalshi chain continues', run.status);
}

// Paper portfolio closes (Grow > Portfolios): after the US close, when the file
// is behind the last close. Read only, keyless; a failure keeps the last good
// file and never stops the Kalshi chain.
let closesDoc = null;
if (fs.existsSync('data/portfolio-prices.json')) {
  try { closesDoc = JSON.parse(fs.readFileSync('data/portfolio-prices.json', 'utf8')); } catch { closesDoc = null; }
}
const { closesDue } = await import('../engine/portfolio.js');
if (!closesDue(closesDoc)) console.log('portfolio closes not due');
else {
  const run = spawnSync(process.execPath, ['runner/portfolio-prices.mjs'], { stdio: 'inherit', timeout: 120e3 });
  if (run.status) console.log('portfolio closes failed and the Kalshi chain continues', run.status);
}
