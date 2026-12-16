// Append paper journal rows from the Kalshi snapshot. Never rewrites old lines.
import fs from 'node:fs';
import { stepJournal, defaultBrain, allocCurve } from '../engine/learn.js';
import { loadSpots, loadSpotWindow, loadHourCandles } from '../engine/arena.js';
import { focusDoc } from '../engine/focus.js';
import { writeTodayFile } from './write-today.mjs';
import { loadRollingBench, updateRollingBench } from './rolling-bench.mjs';
import { guardNewOpens, readSettingsText } from '../engine/bets.js';
import { readJournalRows, rotateJournal } from './journal-store.mjs';

const board = JSON.parse(fs.readFileSync('data/kalshi-15m.json', 'utf8'));
const openDoc = fs.existsSync('data/journal-open.json') ? JSON.parse(fs.readFileSync('data/journal-open.json', 'utf8')) : { entries: [] };
const quoteDoc = fs.existsSync('data/journal-quotes.json') ? JSON.parse(fs.readFileSync('data/journal-quotes.json', 'utf8')) : {};
const brain = fs.existsSync('data/brain.json') ? JSON.parse(fs.readFileSync('data/brain.json', 'utf8')) : defaultBrain();
// Keep data/journal.jsonl under GitHub's 100 MB limit: older days move to data/journal-archive/.
try {
  const rotated = rotateJournal({ now: Date.now() });
  if (rotated.moved) console.log('journal archive: moved', rotated.moved, 'rows from', rotated.days.length, 'days');
} catch (err) { console.log('journal archive skipped', err.message); }
const settledRows = readJournalRows();
const existingIds = settledRows.map((row) => row.id);
let spots = {};
try { spots = await loadSpots(); } catch { spots = {}; }
// fair-spot-v2 needs the spot's own venue and fetch time; later merges overwrite source.
const spotAt = Date.now();
for (const value of Object.values(spots)) { value.pxSource = value.source; value.pxAt = spotAt; }
try {
  const windowed = await loadSpotWindow();
  for (const [key, value] of Object.entries(windowed)) {
    spots[key] = { ...(spots[key] || {}), ...value, px: spots[key]?.px || value.prints?.[0]?.px };
  }
} catch { /* settlement challenger skips when the minute average is missing */ }
try {
  const hour = await loadHourCandles();
  for (const [key, value] of Object.entries(hour)) {
    spots[key] = { ...(spots[key] || {}), ...value, px: spots[key]?.px || value.px };
  }
} catch { /* fair-spot skips when the hour of candles is missing */ }
const now = Date.parse(board.fetchedAt || '') || Date.now();
const returned = brain?.benchReturned || {};
let memeRows = [];
try {
  memeRows = fs.existsSync('data/meme-journal.jsonl') ? fs.readFileSync('data/meme-journal.jsonl', 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line)) : [];
} catch { memeRows = []; }
// Re-judge returned books before this step, so the allocator and the file match.
// A returned book counts only rows after its return day.
try {
  updateRollingBench({ rows: settledRows, memeRows, returned, now });
} catch (err) {
  console.log('rolling bench skipped', err.message);
  loadRollingBench();
}
const next = stepJournal({ markets: board.markets || [], open: openDoc.entries || [], quotes: quoteDoc, brain, existingIds, settledRows, spots, now });
// Owner limits from data/settings.json (paused bots, max open, daily loss cap).
// They can only drop a line opened in this step. Sizes stay $2.
try {
  const settings = readSettingsText(fs.existsSync('data/settings.json') ? fs.readFileSync('data/settings.json', 'utf8') : 'null');
  const day = new Date(now).toISOString().slice(0, 10);
  const settledToday = settledRows.concat(next.settled).filter((row) => String(row.settledAt || '').slice(0, 10) === day);
  const guard = guardNewOpens({ prevOpen: openDoc.entries || [], nextOpen: next.open, settledToday, settings });
  next.open = guard.open;
  if (guard.dropped.length) console.log('owner limits dropped', guard.dropped.length, 'new paper lines:', [...new Set(guard.dropped.map((d) => d.why))].join(', '));
} catch (err) { console.log('owner limits skipped', err.message); }
fs.mkdirSync('data', { recursive: true });
if (next.settled.length) {
  fs.appendFileSync('data/journal.jsonl', next.settled.map((row) => JSON.stringify(row)).join('\n') + '\n');
} else if (!fs.existsSync('data/journal.jsonl')) {
  fs.writeFileSync('data/journal.jsonl', '');
}
fs.writeFileSync('data/journal-open.json', JSON.stringify({ updatedAt: board.fetchedAt, entries: next.open }, null, 2));
fs.writeFileSync('data/journal-quotes.json', JSON.stringify(next.quotes));
if (next.brain) fs.writeFileSync('data/brain.json', JSON.stringify({ ...brain, ...next.brain, experimentSince: brain.experimentSince || null }, null, 2));
const allSettled = settledRows.concat(next.settled);
fs.writeFileSync('data/alloc-curve.json', JSON.stringify(allocCurve(allSettled, new Date(now).toISOString().slice(0, 10))));
// Focus board: near-winners and the bench, after fees. Reads rows only.
try {
  const backtest = fs.existsSync('data/backtest.json') ? JSON.parse(fs.readFileSync('data/backtest.json', 'utf8')) : null;
  // Same return cut as the step above, now including rows this step settled.
  let rolled = null;
  try {
    const roll = updateRollingBench({ rows: allSettled, memeRows, returned, now });
    rolled = roll.books;
    if (roll.added.length) console.log('rolling bench added', roll.added.join(', '));
  } catch (err) { console.log('rolling bench skipped', err.message); }
  fs.writeFileSync('data/focus.json', JSON.stringify(focusDoc({ rows: allSettled, memeRows, backtest, brain: { ...brain, ...(next.brain || {}) }, rolled, now }), null, 2));
} catch (err) { console.log('focus board skipped', err.message); }
fs.writeFileSync('data/heartbeat.json', JSON.stringify({
  paper: true,
  at: new Date(now).toISOString(),
  fetchedAt: board.fetchedAt || null,
  open: next.open.length,
  settled: settledRows.length + next.settled.length,
}));
try { writeTodayFile({ now, kalshiFetchedAt: board.fetchedAt || null }); } catch (err) { console.log('today header skipped', err.message); }
console.log('journal settled', next.settled.length, 'open', next.open.length);
