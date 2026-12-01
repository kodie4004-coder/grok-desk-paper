// Feature study for the calm-depth-v2 challenger. Read-only.
// Joins every logged pick (champion `log` and challenger `log`) to the features
// it had when picked, rebuilt from the `picks` / `challenger.picks` arrays in
// each committed data/coin-watch.json, keyed `${pickedAt}#${ca}`. A coin picked
// by both models in the same scan has one outcome, so it is counted once.
// Only picks made before --before count. Prints n, hits, after-cost mean and
// median at 15m, 1h and 4h for each split.
// Usage: node runner/study-coin-watch-v2.mjs --before 2026-11-29T00:00:00Z [--after ISO]
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { ch2Misses } from '../engine/coin-watch.js';

const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const before = arg('--before');
const after = arg('--after');
if (!before) { console.error('need --before ISO (the study cutoff)'); process.exit(1); }
const git = (...a) => execFileSync('git', a, { maxBuffer: 1 << 28 }).toString();
const feat = {};
const keep = (d, p, model) => {
  if (!p?.ca || !d?.updatedAt) return;
  const id = `${d.updatedAt}#${p.ca}`;
  if (!feat[id]) feat[id] = { ...p, model };
};
for (const h of git('log', '--format=%h', '--', 'data/coin-watch.json').trim().split('\n').filter(Boolean)) {
  let d; try { d = JSON.parse(git('show', `${h}:data/coin-watch.json`)); } catch { continue; }
  // Before promotion `picks` is the champion list; after it, the challenger's.
  const champPicks = d.active === 'challenger' ? [] : (d.picks || []);
  champPicks.forEach((p) => keep(d, p, 'champion'));
  (d.challenger?.picks || []).forEach((p) => keep(d, p, 'challenger'));
}
const doc = JSON.parse(fs.readFileSync('data/coin-watch.json', 'utf8'));
const seen = new Set();
const rows = [];
for (const r of [...(doc.log || []), ...(doc.challenger?.log || [])]) {
  if (seen.has(r.id)) continue;
  if (!(r.pickedAt < before)) continue;
  if (after && !(r.pickedAt >= after)) continue;
  const f = feat[r.id];
  if (!f) continue;
  seen.add(r.id);
  rows.push({ ...r, f: { ...f, pickedAt: r.pickedAt } });
}
const num = (x) => (typeof x === 'number' && Number.isFinite(x) ? x : null);
const flagPct = (f, k) => {
  const fl = (f.flags || []).find((x) => x.k === k);
  const m = fl && /(\d+(?:\.\d+)?)%/.exec(fl.label);
  return m ? Number(m[1]) : null;
};
const insiders = (f) => { const fl = (f.flags || []).find((x) => x.k === 'insider'); return fl ? Number(/^(\d+)/.exec(fl.label)?.[1] || 1) : 0; };
const sparkCh = (f, mins) => {
  const s = f.spark || []; const now = s.find((p) => p.m === 0); const then = s.find((p) => p.m === -mins);
  return now && then && then.p > 0 ? (now.p / then.p - 1) * 100 : null;
};
const turn = (f) => (f.volH1 > 0 && f.liq > 0 ? f.volH1 / f.liq : null);
export const FEATURES = {
  h1: (f) => num(f.h1), liq: (f) => num(f.liq), ageMin: (f) => num(f.ageMin), turn, holders: (f) => num(f.holders),
  top10: (f) => flagPct(f, 'top10'), dev: (f) => flagPct(f, 'dev'), insiders, m5: (f) => sparkCh(f, 5), h6: (f) => sparkCh(f, 360), h24: (f) => sparkCh(f, 1440),
};
const COMBO = (f) => turn(f) != null && turn(f) <= 4 && f.ageMin >= 360 && f.liq >= 50000;
// The shipped v2 bar, applied to the stored features as a pseudo pair.
const pseudoPair = (f, at) => ({ liquidity: { usd: f.liq }, volume: { h1: f.volH1 }, priceChange: { h1: f.h1, h6: FEATURES.h6(f) }, pairCreatedAt: f.ageMin != null ? at - f.ageMin * 60000 : null });
const V2BAR = (f) => ch2Misses(pseudoPair(f, Date.parse(f.pickedAt)), Date.parse(f.pickedAt)).length === 0;
const SPLITS = [
  ['h1 <= -20%', (f) => f.h1 != null && f.h1 <= -20], ['h1 -20%..+30%', (f) => f.h1 != null && f.h1 > -20 && f.h1 <= 30], ['h1 > +30%', (f) => f.h1 > 30],
  ['h1 <= 0', (f) => f.h1 != null && f.h1 <= 0], ['h1 > 0', (f) => f.h1 > 0],
  ['m5 < 0', (f) => { const v = FEATURES.m5(f); return v != null && v < 0; }], ['m5 >= 0', (f) => { const v = FEATURES.m5(f); return v != null && v >= 0; }],
  ['h6 <= 0', (f) => { const v = FEATURES.h6(f); return v != null && v <= 0; }], ['h6 > 0', (f) => FEATURES.h6(f) > 0],
  ['h24 <= +100%', (f) => { const v = FEATURES.h24(f); return v != null && v <= 100; }], ['h24 > +100%', (f) => FEATURES.h24(f) > 100],
  ['liq < $50k', (f) => f.liq != null && f.liq < 50000], ['liq $50k-$150k', (f) => f.liq >= 50000 && f.liq < 150000], ['liq >= $150k', (f) => f.liq >= 150000],
  ['age < 6h', (f) => f.ageMin != null && f.ageMin < 360], ['age 6h-24h', (f) => f.ageMin >= 360 && f.ageMin < 1440], ['age >= 24h', (f) => f.ageMin >= 1440],
  ['turnover < 1x', (f) => turn(f) != null && turn(f) < 1], ['turnover 1x-4x', (f) => turn(f) >= 1 && turn(f) <= 4], ['turnover > 4x', (f) => turn(f) > 4],
  ['holders < 1000', (f) => f.holders != null && f.holders < 1000], ['holders 1000-5000', (f) => f.holders >= 1000 && f.holders < 5000], ['holders >= 5000', (f) => f.holders >= 5000],
  ['top10 <= 15%', (f) => { const v = FEATURES.top10(f); return v != null && v <= 15; }], ['top10 > 15%', (f) => FEATURES.top10(f) > 15],
  ['dev 0%', (f) => FEATURES.dev(f) === 0], ['dev > 0%', (f) => FEATURES.dev(f) > 0],
  ['insider in top10', (f) => insiders(f) > 0], ['no insider', (f) => insiders(f) === 0],
  ['any warn flag', (f) => (f.flags || []).some((x) => x.warn)], ['no warn flag', (f) => !(f.flags || []).some((x) => x.warn)],
  ['turn<=4 & age>=6h & liq>=50k', COMBO], ['not that', (f) => !COMBO(f)],
  ['turn<=4 & age>=6h', (f) => turn(f) != null && turn(f) <= 4 && f.ageMin >= 360],
  ['turn<=4 & liq>=50k', (f) => turn(f) != null && turn(f) <= 4 && f.liq >= 50000],
  ['age>=6h & liq>=50k', (f) => f.ageMin >= 360 && f.liq >= 50000],
  ['combo & h1<=30', (f) => COMBO(f) && f.h1 != null && f.h1 <= 30],
  ['combo & h6<=0', (f) => COMBO(f) && FEATURES.h6(f) != null && FEATURES.h6(f) <= 0],
  ['combo & h1>30', (f) => COMBO(f) && f.h1 > 30],
  ['v2 bar cleared', V2BAR], ['v2 bar missed', (f) => !V2BAR(f)],
  ['picked by champion', (f) => f.model === 'champion'], ['picked by challenger', (f) => f.model === 'challenger'],
];
const stat = (sel, h) => {
  const v = rows.filter((r) => sel(r.f)).map((r) => r.marks?.[h]?.net).filter((x) => typeof x === 'number').sort((a, b) => a - b);
  if (!v.length) return { n: 0 };
  const mean = v.reduce((s, x) => s + x, 0) / v.length;
  return { n: v.length, hits: v.filter((x) => x > 0).length, hit: Math.round((v.filter((x) => x > 0).length / v.length) * 1000) / 1000, mean: Math.round(mean * 1000) / 1000, median: Math.round(v[Math.floor(v.length / 2)] * 1000) / 1000 };
};
const all = () => true;
const out = {
  before, after, picks: rows.length, ofLogged: new Set([...(doc.log || []), ...(doc.challenger?.log || [])].filter((r) => r.pickedAt < before && (!after || r.pickedAt >= after)).map((r) => r.id)).size,
  all: { m15: stat(all, 'm15'), h1: stat(all, 'h1'), h4: stat(all, 'h4') },
  splits: SPLITS.map(([name, sel]) => ({ name, m15: stat(sel, 'm15'), h1: stat(sel, 'h1'), h4: stat(sel, 'h4') })),
};
if (process.argv.includes('--table')) {
  const c = (s) => (s.n ? `${String(s.n).padStart(3)} ${String(Math.round(s.hit * 100)).padStart(3)}% ${(s.mean * 100).toFixed(1).padStart(6)}%` : '  -');
  console.log(`cutoff ${before}${after ? ` from ${after}` : ''} · picks ${out.picks}/${out.ofLogged}`);
  console.log('split'.padEnd(22), '15m n hit mean'.padEnd(18), '1h n hit mean'.padEnd(18), '4h n hit mean');
  for (const s of [{ name: 'ALL', ...out.all }, ...out.splits]) console.log(s.name.padEnd(22), c(s.m15).padEnd(18), c(s.h1).padEnd(18), c(s.h4));
} else console.log(JSON.stringify(out, null, 1));
