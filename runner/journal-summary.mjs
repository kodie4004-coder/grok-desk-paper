// Daily learning summary numbers, read only. Paper only, after fees.
// The settled Kalshi journal is split since PR #88: data/journal.jsonl holds
// the newest days and older days live in data/journal-archive/YYYY-MM-DD.jsonl.
// Every total here reads both through runner/journal-store.mjs, which reads
// archive days in date order, then the live file, and keeps a repeated row id
// once. Use this instead of adding up data/journal.jsonl alone.
//
//   node runner/journal-summary.mjs [END_ISO] [START_ISO]
//
// END defaults to now and START defaults to END minus 24 hours. "overall"
// counts every settled row with settledAt before END. The window counts
// settled rows with START <= settledAt < END.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readJournalRows, archiveFiles } from './journal-store.mjs';
import { isAllocatedRow, isShadowRow } from '../engine/today.js';
import { withoutQuoteErrors } from '../engine/quote-guard.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const readJson = (file, fallback = null) => {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; }
};
const readJsonl = (file) => {
  if (!fs.existsSync(file)) return [];
  return fs.readFileSync(file, 'utf8').split('\n').filter((line) => line.trim()).flatMap((line) => {
    try { return [JSON.parse(line)]; } catch { return []; }
  });
};
const tms = (row) => {
  const s = row?.settledAt || row?.closedAt || null;
  const t = s ? Date.parse(s) : NaN;
  return t;
};
const inRange = (row, a, b) => {
  const t = tms(row);
  return Number.isFinite(t) && t >= a && t < b;
};
// Same settled rule as the daily learning summary used before.
const isSettled = (row) => row && row.result !== 'missing' && Boolean(row.settledAt || row.closedAt) && typeof row.pnl === 'number';

export function agg(rows) {
  const settled = rows.filter(isSettled);
  const n = settled.length;
  let pnl = 0;
  let fees = 0;
  let wins = 0;
  for (const r of settled) {
    pnl += r.pnl || 0;
    fees += r.fees || r.fee || 0;
    if (r.won || r.pnl > 0) wins += 1;
  }
  return { n, pnl: +pnl.toFixed(4), fees: +fees.toFixed(4), wins, mean: n ? +(pnl / n).toFixed(6) : null };
}

const WATCH = ['mom', 'mom-strict', 'mom-settle', 'rest-maker', 'scalp-95', 'fair-spot', 'fair-spot-v2', 'pairs-lag', 'flip', 'late-fair', 'revert-no-longshot', 'late-tight'];

export function journalSummaryDoc({ root = ROOT, end = Date.now(), start = end - 86400000 } = {}) {
  const data = path.join(root, 'data');
  const journalFile = path.join(data, 'journal.jsonl');
  const archiveDir = path.join(data, 'journal-archive');
  const journal = readJournalRows({ file: journalFile, dir: archiveDir });
  const liveLines = fs.existsSync(journalFile) ? fs.readFileSync(journalFile, 'utf8').split('\n').filter((l) => l.trim()).length : 0;
  const meme = readJsonl(path.join(data, 'meme-journal.jsonl'));
  const memeClean = withoutQuoteErrors(meme);
  const brain = readJson(path.join(data, 'brain.json'), {});
  const lessons = readJson(path.join(data, 'lessons.json'), {});
  const todayFile = readJson(path.join(data, 'today.json'), {});

  const before = (rows) => rows.filter((r) => isSettled(r) && tms(r) < end);
  const openedIn = (r, a, b) => {
    const t = Date.parse(r.openedAt || '');
    return Number.isFinite(t) && t >= a && t < b;
  };
  const variantAgg = (rows, id, a, b) => agg(rows.filter((r) => (r.variant === id || r.strategy === id) && inRange(r, a, b)));
  const k24 = journal.filter((r) => inRange(r, start, end));
  const m24 = meme.filter((r) => inRange(r, start, end));
  const m24Clean = withoutQuoteErrors(m24);
  const family24 = {};
  const familyAll = {};
  for (const id of WATCH) {
    family24[id] = variantAgg(journal, id, start, end);
    familyAll[id] = variantAgg(journal, id, 0, end);
  }
  const utcDay = new Date(end).toISOString().slice(0, 10);
  const dayStart = Date.parse(utcDay + 'T00:00:00.000Z');

  return {
    paper: true,
    liveExecution: false,
    source: {
      kalshi: 'data/journal-archive/*.jsonl + data/journal.jsonl via runner/journal-store.mjs readJournalRows()',
      archiveFiles: archiveFiles(archiveDir).length,
      liveFileLines: liveLines,
      rowsRead: journal.length,
      meme: 'data/meme-journal.jsonl (single file, not archived)',
    },
    window: { start: new Date(start).toISOString(), end: new Date(end).toISOString() },
    overall: {
      kalshiAll: agg(before(journal)),
      kalshiAlloc: agg(before(journal).filter((r) => r.allocated === true)),
      memeClean: agg(before(memeClean)),
      memeAllocClean: agg(before(memeClean).filter((r) => isAllocatedRow(r))),
    },
    allocatedOpenedInWindow: {
      kalshi: journal.filter((r) => r.allocated === true && openedIn(r, start, end)).length,
      meme: meme.filter((r) => r.allocated === true && openedIn(r, start, end)).length,
    },
    last24h: {
      kalshiAll: agg(k24),
      kalshiShadow: agg(k24.filter((r) => r.allocated !== true)),
      kalshiAlloc: agg(k24.filter((r) => r.allocated === true)),
      memeShadowClean: agg(m24Clean.filter(isShadowRow)),
      memeAllocClean: agg(m24Clean.filter(isAllocatedRow)),
      quarantined: meme.length - memeClean.length,
    },
    utcDaySoFar: {
      day: utcDay,
      kalshiAll: agg(journal.filter((r) => inRange(r, dayStart, end))),
    },
    family24,
    familyAll,
    lessonsSummary: lessons.summary || [],
    lessonsGeneratedAt: lessons.generatedAt || null,
    holdout: brain.holdout || lessons.holdout || null,
    champions: brain.champions || null,
    noGraduation: (lessons.bots || []).every((b) => !b.graduated),
    todayRepair: todayFile.repair || null,
    note: 'Paper only, after fees. All-time Kalshi totals include the archived journal days. Live execution stays off unless a strategy has passed the edge gate.',
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const end = process.argv[2] ? Date.parse(process.argv[2]) : Date.now();
  const start = process.argv[3] ? Date.parse(process.argv[3]) : end - 86400000;
  if (!Number.isFinite(end) || !Number.isFinite(start) || start >= end) {
    console.error('usage: node runner/journal-summary.mjs [END_ISO] [START_ISO]');
    process.exit(1);
  }
  console.log(JSON.stringify(journalSummaryDoc({ end, start }), null, 2));
}
