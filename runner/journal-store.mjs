// The settled Kalshi paper journal, kept under GitHub's 100 MB file limit.
// data/journal.jsonl holds the newest days. Older days move, unchanged and in
// order, to data/journal-archive/YYYY-MM-DD.jsonl (by settledAt UTC day).
// Readers get archive days in date order, then the live file, which is the
// same row order the single file had. A row id seen twice is kept once.
// Rows are never edited or dropped. Paper only.
import fs from 'node:fs';
import path from 'node:path';

export const JOURNAL = 'data/journal.jsonl';
export const ARCHIVE_DIR = 'data/journal-archive';
export const KEEP_DAYS = 3;

const DAY_FILE = /^\d{4}-\d{2}-\d{2}\.jsonl$/;
const lines = (file) => (fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n').filter(Boolean) : []);
const dayOf = (row) => String(row?.settledAt || row?.openedAt || '').slice(0, 10);

export function archiveFiles(dir = ARCHIVE_DIR) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((name) => DAY_FILE.test(name)).sort().map((name) => path.join(dir, name));
}

export function readJournalRows({ file = JOURNAL, dir = ARCHIVE_DIR } = {}) {
  const seen = new Set();
  const out = [];
  for (const f of [...archiveFiles(dir), file]) {
    for (const line of lines(f)) {
      let row;
      try { row = JSON.parse(line); } catch { continue; }
      if (!row) continue;
      if (row.id != null) {
        if (seen.has(row.id)) continue;
        seen.add(row.id);
      }
      out.push(row);
    }
  }
  return out;
}

// Moves rows settled before (today - keepDays) into their day file. Returns
// what moved. A line that does not parse stays in the live file.
export function rotateJournal({ now = Date.now(), file = JOURNAL, dir = ARCHIVE_DIR, keepDays = KEEP_DAYS } = {}) {
  const cutoff = new Date(now - keepDays * 86400000).toISOString().slice(0, 10);
  const keep = [];
  const move = new Map();
  for (const line of lines(file)) {
    let day = '';
    try { day = dayOf(JSON.parse(line)); } catch { day = ''; }
    if (day && day < cutoff) {
      if (!move.has(day)) move.set(day, []);
      move.get(day).push(line);
    } else {
      keep.push(line);
    }
  }
  if (!move.size) return { moved: 0, days: [] };
  fs.mkdirSync(dir, { recursive: true });
  for (const day of [...move.keys()].sort()) fs.appendFileSync(path.join(dir, day + '.jsonl'), move.get(day).join('\n') + '\n');
  fs.writeFileSync(file, keep.length ? keep.join('\n') + '\n' : '');
  let moved = 0;
  for (const rows of move.values()) moved += rows.length;
  return { moved, days: [...move.keys()].sort() };
}
