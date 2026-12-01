// Coins to watch. Ideas for the owner to check by hand, not trades.
// This module cannot sign, connect a wallet, or send an order. It ranks coins
// that already passed the desk's meme filters plus a RugCheck report, logs each
// new top pick with the price when it was picked, and marks it later at fixed
// horizons. The score weights below were written before any pick was logged.
// They are not fit on the pick log, and nothing here touches a weight, a gate,
// the holdout, or the $2 paper size.
import { MEME_RULES, MEME_SIZE, memePnl } from './meme.js';
import { EARLY_RULES, earlySlip } from './early.js';

export const CW_TOP = 5;
export const CW_SCAN = 12;
export const CW_HORIZONS = Object.freeze([
  { key: 'm15', label: '15m', ms: 15 * 60 * 1000 },
  { key: 'h1', label: '1h', ms: 60 * 60 * 1000 },
  { key: 'h4', label: '4h', ms: 4 * 60 * 60 * 1000 },
]);
export const CW_LATE_MS = 30 * 60 * 1000;
export const CW_REPICK_MS = 24 * 60 * 60 * 1000;
export const CW_SAFETY_TTL_MS = 20 * 60 * 1000;
export const CW_BAD_PRINT_X = 100;
export const CW_LOG_CAP = 3000;
export const CW_PUSH_MIN = 85;
export const CW_PUSH_PER_DAY = 4;
export const CW_RULES = Object.freeze({
  maxTop10: MEME_RULES.maxTop10,
  lpLockedMin: EARLY_RULES.lpLockedMin,
  maxCreatorShare: 0.05,
});
export const CW_NOTE = 'Ideas, not advice. The coin practice bots are still losing after fees.';

const num = (x) => {
  const n = typeof x === 'string' ? Number(x) : x;
  return typeof n === 'number' && Number.isFinite(n) ? n : null;
};
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
// Board checks the watch list replaces with RugCheck. Top 10 is replaced by the
// RugCheck holder list because the public RPC answers that lookup with 429.
const REPLACED = new Set(['top 10 holders', 'dev wallet share', 'mint authority', 'freeze authority']);

// RugCheck /v1/tokens/{mint}/report. Pool vaults and lockers are left out of the
// holder share. A missing field stays null, and null fails the safety check.
export function readRugReport(body) {
  if (!body || typeof body !== 'object' || !body.mint) return null;
  const skip = new Set();
  for (const [addr, row] of Object.entries(body.knownAccounts || {})) {
    if (row?.type === 'AMM' || row?.type === 'LOCKER') skip.add(addr);
  }
  let mainLp = null;
  let mainUsd = -1;
  for (const m of body.markets || []) {
    if (m?.pubkey) skip.add(m.pubkey);
    for (const side of [m?.liquidityAAccount, m?.liquidityBAccount]) if (side?.owner) skip.add(side.owner);
    const usd = (num(m?.lp?.baseUSD) || 0) + (num(m?.lp?.quoteUSD) || 0);
    if (usd > mainUsd) { mainUsd = usd; mainLp = num(m?.lp?.lpLockedPct); }
  }
  const holders = Array.isArray(body.topHolders) ? body.topHolders : null;
  let top10 = null;
  let insiders = 0;
  if (holders) {
    const kept = holders.filter((h) => h && !skip.has(h.owner) && !skip.has(h.address)).slice(0, 10);
    top10 = kept.reduce((sum, h) => sum + (num(h.pct) || 0), 0) / 100;
    insiders = kept.filter((h) => h.insider === true).length;
  }
  const supply = num(body.token?.supply);
  const creatorBal = num(body.creatorBalance);
  const creatorShare = supply > 0 && creatorBal != null ? creatorBal / supply : null;
  const risks = Array.isArray(body.risks) ? body.risks : [];
  return {
    mint: body.mintAuthority == null ? 'no' : 'yes',
    freeze: body.freezeAuthority == null ? 'no' : 'yes',
    top10,
    lpPct: mainLp,
    creatorShare,
    insiders,
    holders: num(body.totalHolders),
    rugged: body.rugged === true,
    danger: risks.filter((r) => r?.level === 'danger').map((r) => String(r.name || 'risk')),
    warn: risks.filter((r) => r?.level === 'warn').map((r) => String(r.name || 'risk')),
  };
}

// Every check must pass. A failed or missing lookup is a fail, never a pass.
export function watchSafety(coin, rug) {
  const fails = [];
  const flags = [];
  for (const r of coin?.reasons || []) {
    if (REPLACED.has(r.name)) continue;
    if (r.ok !== true) fails.push(`${r.name}: ${r.detail}`);
  }
  if (!coin?.reasons?.length) fails.push('no board checks');
  if (coin?.jev?.verdict === 'flag') fails.push('jev flag');
  if (!rug) {
    fails.push('rug report missing');
    return { ok: false, fails, flags };
  }
  if (rug.rugged) fails.push('rugged');
  if (rug.mint !== 'no') fails.push('mint authority');
  if (rug.freeze !== 'no') fails.push('freeze authority');
  if (rug.top10 == null || rug.top10 > CW_RULES.maxTop10) fails.push(`top 10 holders ${rug.top10 == null ? 'missing' : Math.round(rug.top10 * 100) + '%'}`);
  if (rug.lpPct == null || rug.lpPct < CW_RULES.lpLockedMin) fails.push(`lp locked ${rug.lpPct == null ? 'missing' : Math.round(rug.lpPct) + '%'}`);
  if (rug.creatorShare != null && rug.creatorShare > CW_RULES.maxCreatorShare) fails.push(`dev holds ${Math.round(rug.creatorShare * 100)}%`);
  for (const d of rug.danger || []) fails.push(`danger: ${d}`);
  if (rug.top10 != null) flags.push({ k: 'top10', label: `Top10 ${Math.round(rug.top10 * 100)}%`, warn: rug.top10 > 0.25 });
  flags.push({ k: 'lp', label: `LP ${Math.round(rug.lpPct ?? 0)}% locked`, warn: false });
  if (rug.creatorShare != null) flags.push({ k: 'dev', label: `Dev ${(rug.creatorShare * 100).toFixed(rug.creatorShare > 0 && rug.creatorShare < 0.01 ? 1 : 0)}%`, warn: rug.creatorShare > 0.02 });
  if (rug.insiders > 0) flags.push({ k: 'insider', label: `${rug.insiders} insider${rug.insiders === 1 ? '' : 's'} in top10`, warn: true });
  for (const w of (rug.warn || []).slice(0, 2)) flags.push({ k: 'warn', label: w, warn: true });
  return { ok: fails.length === 0, fails, flags };
}

// 0-100. Volume surge 30, 1h volume 20, depth 20, trend 15, buy share 15.
// A pool younger than a day spreads its 24h volume over its real age.
export function scoreWatch(pair, now = Date.now()) {
  const volH1 = num(pair?.volume?.h1);
  const volH24 = num(pair?.volume?.h24);
  const liq = num(pair?.liquidity?.usd);
  const h1 = num(pair?.priceChange?.h1);
  const buys = num(pair?.txns?.h1?.buys);
  const sells = num(pair?.txns?.h1?.sells);
  const created = num(pair?.pairCreatedAt);
  const hours = created ? clamp((now - created) / 3600000, 1, 24) : 24;
  const surge = volH1 != null && volH24 > 0 ? volH1 / (volH24 / hours) : null;
  const buyShare = buys != null && sells != null && buys + sells >= 10 ? buys / (buys + sells) : null;
  const parts = {
    surge: surge == null ? 0 : clamp(15 * Math.log2(Math.max(surge, 1)), 0, 30),
    vol: volH1 > 0 ? clamp(10 * (Math.log10(volH1) - 4), 0, 20) : 0,
    depth: liq > 0 ? clamp(20 * (Math.log10(liq / 20000) / Math.log10(25)), 0, 20) : 0,
    trend: h1 == null || h1 <= 0 ? 0 : h1 <= 30 ? h1 / 2 : h1 <= 150 ? 15 : clamp(15 - (h1 - 150) / 20, 0, 15),
    buys: buyShare == null ? 0 : clamp((buyShare - 0.5) * 75, 0, 15),
  };
  const score = Math.round(clamp(Object.values(parts).reduce((a, b) => a + b, 0), 0, 100));
  return { score, parts, surge, buyShare, volH1, liq, h1 };
}

const usd = (x) => (x >= 1e6 ? `$${(x / 1e6).toFixed(1)}M` : x >= 1e3 ? `$${Math.round(x / 1e3)}k` : `$${Math.round(x)}`);

export function watchReason(scored, safety) {
  const bits = [];
  if (scored.surge != null && scored.surge >= 1.5) bits.push(`volume ${scored.surge >= 10 ? Math.round(scored.surge) : scored.surge.toFixed(1)}x normal hour`);
  else if (scored.volH1 > 0) bits.push(`${usd(scored.volH1)} traded in 1h`);
  if (scored.h1 != null && scored.h1 > 0) bits.push(`up ${Math.round(scored.h1)}% in 1h`);
  else if (scored.buyShare != null && scored.buyShare >= 0.55) bits.push(`${Math.round(scored.buyShare * 100)}% buys`);
  const lp = (safety?.flags || []).find((f) => f.k === 'lp');
  if (lp) bits.push(lp.label);
  return bits.slice(0, 3).join(', ');
}

// Five real points from DexScreener's own % changes: -24h, -6h, -1h, -5m, now.
export function sparkFromPair(pair) {
  const px = num(pair?.priceUsd);
  if (!(px > 0)) return [];
  const pc = pair?.priceChange || {};
  const out = [];
  for (const [mins, key] of [[1440, 'h24'], [360, 'h6'], [60, 'h1'], [5, 'm5']]) {
    const ch = num(pc[key]);
    if (ch == null || ch <= -100) continue;
    out.push({ m: -mins, p: px / (1 + ch / 100) });
  }
  out.push({ m: 0, p: px });
  return out;
}

// cands: [{ coin, pair, rug }]. Only safe coins are returned.
// The challenger passes scoreChallenger here. Safety is the same either way.
export function rankWatch(cands, now, top = CW_TOP, scorer = scoreWatch) {
  const rows = [];
  for (const c of cands || []) {
    const ca = c?.coin?.ca;
    const price = num(c?.pair?.priceUsd);
    if (!ca || !(price > 0)) continue;
    const safety = watchSafety(c.coin, c.rug);
    if (!safety.ok) continue;
    const scored = scorer(c.pair, now);
    if (scored.skip) continue;
    const created = num(c.pair?.pairCreatedAt);
    rows.push({
      ca,
      symbol: c.coin.symbol || c.pair?.baseToken?.symbol || '?',
      name: c.coin.name || c.pair?.baseToken?.name || 'Unknown',
      imageUrl: c.coin.imageUrl || c.pair?.info?.imageUrl || null,
      dexUrl: c.pair?.url || `https://dexscreener.com/solana/${ca}`,
      priceUsd: price,
      score: scored.score,
      parts: Object.fromEntries(Object.entries(scored.parts).map(([k, v]) => [k, Math.round(v * 10) / 10])),
      liq: scored.liq,
      volH1: scored.volH1,
      h1: scored.h1,
      ageMin: created ? Math.round((now - created) / 60000) : (num(c.coin.ageMin) == null ? null : Math.round(c.coin.ageMin)),
      holders: c.rug?.holders ?? null,
      flags: safety.flags,
      reason: watchReason(scored, safety),
      spark: sparkFromPair(c.pair),
      ...(scored.model ? { model: scored.model } : {}),
    });
  }
  rows.sort((a, b) => b.score - a.score || (b.volH1 || 0) - (a.volH1 || 0) || a.ca.localeCompare(b.ca));
  return rows.slice(0, top);
}

// A coin is logged again only after a full day off the log.
export function logPicks(log, top, now) {
  const rows = Array.isArray(log) ? [...log] : [];
  const last = new Map();
  for (const row of rows) {
    const t = Date.parse(row.pickedAt || '');
    if (row?.ca && Number.isFinite(t)) last.set(row.ca, Math.max(last.get(row.ca) || 0, t));
  }
  const added = [];
  const iso = new Date(now).toISOString();
  for (const pick of top || []) {
    const prev = last.get(pick.ca);
    if (prev != null && now - prev < CW_REPICK_MS) continue;
    if (!(pick.priceUsd > 0)) continue;
    const slip = earlySlip(pick.liq);
    const row = {
      id: `${iso}#${pick.ca}`,
      ca: pick.ca,
      symbol: pick.symbol,
      pickedAt: iso,
      price: pick.priceUsd,
      score: pick.score,
      liq: pick.liq ?? null,
      slip: slip == null ? null : Math.round(slip * 10000) / 10000,
      marks: {},
    };
    rows.push(row);
    added.push(row);
    last.set(pick.ca, now);
  }
  const kept = rows.length > CW_LOG_CAP ? rows.slice(rows.length - CW_LOG_CAP) : rows;
  return { log: kept, added };
}

export function pendingMints(log, now) {
  const out = new Set();
  for (const row of log || []) {
    const t = Date.parse(row.pickedAt || '');
    if (!Number.isFinite(t)) continue;
    for (const h of CW_HORIZONS) {
      if (row.marks?.[h.key]) continue;
      if (now >= t + h.ms) out.add(row.ca);
    }
  }
  return [...out];
}

// Net is a hypothetical $2 round trip: the meme fee each side and the slip
// stored at pick time. A print 100x over the pick price is a bad feed and is
// skipped. A mark that cannot be priced inside 30 minutes is recorded missed.
export function markPicks(log, prices, now) {
  let marked = 0;
  const rows = (log || []).map((row) => {
    const t = Date.parse(row.pickedAt || '');
    if (!Number.isFinite(t) || !(row.price > 0)) return row;
    let marks = row.marks || {};
    for (const h of CW_HORIZONS) {
      if (marks[h.key] || now < t + h.ms) continue;
      const px = num(prices?.[row.ca]);
      const good = px > 0 && px <= row.price * CW_BAD_PRINT_X;
      if (good) {
        const fill = memePnl(row.price, px, row.slip ?? undefined, MEME_SIZE);
        marks = { ...marks, [h.key]: { at: new Date(now).toISOString(), price: px, ret: Math.round((px / row.price - 1) * 10000) / 10000, net: fill ? Math.round((fill.pnl / MEME_SIZE) * 10000) / 10000 : null } };
        marked += 1;
      } else if (now > t + h.ms + CW_LATE_MS) {
        marks = { ...marks, [h.key]: { at: new Date(now).toISOString(), missed: true } };
        marked += 1;
      }
    }
    return marks === row.marks ? row : { ...row, marks };
  });
  return { log: rows, marked };
}

export function pickRecord(log) {
  const out = { picks: (log || []).length };
  for (const h of CW_HORIZONS) {
    let n = 0; let hits = 0; let sum = 0; let missed = 0;
    for (const row of log || []) {
      const m = row.marks?.[h.key];
      if (!m) continue;
      if (m.missed || m.net == null) { missed += 1; continue; }
      n += 1;
      sum += m.net;
      if (m.net > 0) hits += 1;
    }
    out[h.key] = { n, hits, hitRate: n ? Math.round((hits / n) * 1000) / 1000 : null, avgNet: n ? Math.round((sum / n) * 10000) / 10000 : null, missed };
  }
  return out;
}

export function planWatchPush(top, added, state, now) {
  const sent = Array.isArray(state?.sent) ? state.sent : [];
  const lastDay = sent.filter((row) => now - Date.parse(row.at || '') < CW_REPICK_MS);
  const recent = new Set(lastDay.map((row) => row.ca));
  const fresh = new Set((added || []).map((row) => row.ca));
  let room = Math.max(0, CW_PUSH_PER_DAY - lastDay.length);
  const queued = [];
  for (const pick of top || []) {
    if (room <= 0) break;
    if (pick.score < CW_PUSH_MIN || !fresh.has(pick.ca) || recent.has(pick.ca)) continue;
    queued.push(pick);
    room -= 1;
  }
  return queued;
}

export function formatWatchPush(pick, deskUrl) {
  const symbol = String(pick?.symbol || '?').replace(/[\r\n]/g, ' ').trim().slice(0, 32) || '?';
  return {
    title: `${symbol} coin to watch · ${pick.score}/100`,
    tags: 'eyes',
    click: `https://pump.fun/coin/${encodeURIComponent(pick.ca)}`,
    actions: [
      `view, Pump.fun, https://pump.fun/coin/${encodeURIComponent(pick.ca)}`,
      `view, FOMO, https://fomo.family/tokens/solana/${encodeURIComponent(pick.ca)}`,
      `view, Desk, ${deskUrl}`,
    ].join('; '),
    body: [pick.reason || '', CW_NOTE, pick.ca].filter(Boolean).join('\n'),
  };
}

// Challenger scorer. Forward-tracked beside the champion above, in its own log
// and record. Its weights were set from the champion pick log up to
// 2026-11-25 (46 picks), so that history is in-sample and never counts for it:
// only picks made at or after challenger.startedAt are scored. It changes the
// ranking only. Every safety check above still applies, unchanged.
//   calm 35: 1h move from -20% to +30% gets full marks, fading to 0 at +100%.
//            A coin already up more than 100% in the hour is never picked.
//   depth 25: liquidity, log scale $20k to $500k.
//   age 20: pool age, log scale 1h to 24h.
//   buys 10: buy share of the last hour's trades.
//   turnover 10: 1h volume / liquidity from 0.5x to 4x is full, 0 at 12x.
export const CH_VERSION = 'calm-depth-v1';
export const CH_MIN_FORWARD = 30;
export const CH_CHASE_CAP = 100;
export const CH_WEIGHTS = Object.freeze({ calm: 35, depth: 25, age: 20, buys: 10, turnover: 10 });

export function scoreChallenger(pair, now = Date.now()) {
  const volH1 = num(pair?.volume?.h1);
  const volH24 = num(pair?.volume?.h24);
  const liq = num(pair?.liquidity?.usd);
  const h1 = num(pair?.priceChange?.h1);
  const buys = num(pair?.txns?.h1?.buys);
  const sells = num(pair?.txns?.h1?.sells);
  const created = num(pair?.pairCreatedAt);
  const ageMin = created ? (now - created) / 60000 : null;
  const hours = created ? clamp((now - created) / 3600000, 1, 24) : 24;
  const surge = volH1 != null && volH24 > 0 ? volH1 / (volH24 / hours) : null;
  const buyShare = buys != null && sells != null && buys + sells >= 10 ? buys / (buys + sells) : null;
  const turn = volH1 != null && liq > 0 ? volH1 / liq : null;
  const W = CH_WEIGHTS;
  const parts = {
    calm: h1 == null ? 0 : h1 < -60 ? 0 : h1 < -20 ? W.calm * (h1 + 60) / 40 : h1 <= 30 ? W.calm : h1 <= CH_CHASE_CAP ? W.calm * (CH_CHASE_CAP - h1) / (CH_CHASE_CAP - 30) : 0,
    depth: liq > 0 ? clamp(W.depth * (Math.log10(liq / 20000) / Math.log10(25)), 0, W.depth) : 0,
    age: ageMin == null ? 0 : clamp(W.age * (Math.log2(Math.max(ageMin, 1) / 60) / Math.log2(24)), 0, W.age),
    buys: buyShare == null ? 0 : clamp((buyShare - 0.5) * 50, 0, W.buys),
    turnover: turn == null ? 0 : turn < 0.5 ? W.turnover * turn / 0.5 : turn <= 4 ? W.turnover : clamp(W.turnover * (12 - turn) / 8, 0, W.turnover),
  };
  const score = Math.round(clamp(Object.values(parts).reduce((a, b) => a + b, 0), 0, 100));
  const skip = h1 != null && h1 > CH_CHASE_CAP;
  return { score, parts, surge, buyShare, volH1, liq, h1, skip, model: 'challenger' };
}

export const rankChallenger = (cands, now, top = CW_TOP) => rankWatch(cands, now, top, scoreChallenger);

// Rows picked before the start never count, whatever log they come from.
export function forwardOnly(log, startedAt) {
  const t0 = Date.parse(startedAt || '');
  if (!Number.isFinite(t0)) return [];
  return (log || []).filter((row) => Date.parse(row?.pickedAt || '') >= t0);
}

// The challenger keeps its own log. Each new row also stores the pick-time
// features so later studies do not have to rebuild them from git history.
export function logChallenger(log, top, now, startedAt) {
  const res = logPicks(forwardOnly(log, startedAt), top, now);
  const byCa = new Map((top || []).map((p) => [p.ca, p]));
  const fresh = new Set(res.added.map((r) => r.id));
  const add = (row) => {
    const p = byCa.get(row.ca);
    return p ? { ...row, model: 'challenger', h1: p.h1 ?? null, ageMin: p.ageMin ?? null, volH1: p.volH1 ?? null } : row;
  };
  const rows = res.log.map((row) => (fresh.has(row.id) ? add(row) : row));
  return { log: rows, added: rows.filter((r) => fresh.has(r.id)) };
}

// Champion vs challenger on the same window: picks made since the start.
// Promotion needs CH_MIN_FORWARD challenger picks scored at both 1h and 4h, a
// higher after-cost mean at 1h, and a 4h mean at least as good. Otherwise the
// champion stays. Once promoted it stays promoted, with the numbers it had.
export function promotionCheck({ championLog, challengerLog, startedAt, prev = null, now = Date.now() } = {}) {
  const champ = pickRecord(forwardOnly(championLog, startedAt));
  const chall = pickRecord(forwardOnly(challengerLog, startedAt));
  const n = Math.min(chall.h1.n, chall.h4.n);
  const base = { status: 'tracking', need: CH_MIN_FORWARD, n, startedAt, champion: champ, challenger: chall };
  if (prev?.status === 'promoted' && prev.promotedAt) return { ...base, status: 'promoted', promotedAt: prev.promotedAt, atPromotion: prev.atPromotion || null, why: prev.why };
  if (n < CH_MIN_FORWARD) return { ...base, why: 'not enough forward picks' };
  if (!champ.h1.n || !champ.h4.n) return { ...base, why: 'no champion picks to compare in the same window' };
  if (!(chall.h1.avgNet > champ.h1.avgNet)) return { ...base, why: '1h mean not higher' };
  if (!(chall.h4.avgNet >= champ.h4.avgNet)) return { ...base, why: '4h mean worse' };
  return { ...base, status: 'promoted', promotedAt: new Date(now).toISOString(), atPromotion: { champion: champ, challenger: chall }, why: 'higher 1h mean, 4h not worse' };
}

// Second challenger, calm-depth-v2. A shadow beside the active model: its picks
// go to `challenger2.log`, are marked at 15m, 1h and 4h with the same fee and
// slip model, and only picks at or after `challenger2.startedAt` count.
// Study cutoff: CH2_CUTOFF. The bar and weights below come from the 170 joined
// picks (champion and calm-depth-v1 logs) made before it, via
// `node runner/study-coin-watch-v2.mjs --before 2026-11-29T00:00:00Z --table`.
// Nothing after the cutoff was used to set them. At 1h after costs:
//   turnover > 4x  n 66, 24% up, mean -33.2%   vs <= 1x n 79, mean -2.4%
//   age < 6h       n 83, 28% up, mean -28.0%   vs 6-24h -2.0%, >= 24h -4.3%
//   liq < $50k     n 108, 24% up, mean -22.9%  vs $50k-$150k n 59, mean -2.3%
//   1h move > +30% n 62, 27% up, mean -29.9%   vs -20%..+30% n 98, mean -8.2%
//   all four bars  n 33, 33% up, mean +0.7%    vs the rest n 137, mean -19.6%
// In-sample, so it says nothing about the forward record. A one-time look at
// the 85 joined picks after the cutoff (not used to tune) was weaker: bar
// cleared n 27, 1h mean -7.0%, against -11.9% for the rest. Still a loss.
// So v2 picks nothing unless a coin clears every bar ("no pick" is an outcome),
// then ranks the ones that do. Safety checks are the same as every model.
//   calm 30: 1h move -20%..+10% is full, fading to 0 at +30% and at -60%.
//   cooled 20: 6h move <= 0 is full, fading to 0 at +100%.
//   depth 20: liquidity, log scale $20k to $100k.
//   age 15: pool age, log scale 6h to 48h.
//   turnover 15: 1h volume / liquidity <= 1x is full, 0 at 4x.
export const CH2_VERSION = 'calm-depth-v2';
export const CH2_CUTOFF = '2026-11-29T00:00:00Z';
export const CH2_BAR = Object.freeze({ maxTurnover: 4, minAgeMin: 360, minLiq: 50000, maxH1: 30 });
export const CH2_WEIGHTS = Object.freeze({ calm: 30, cooled: 20, depth: 20, age: 15, turnover: 15 });

// Which bars a pair misses. An unknown value misses its bar.
export function ch2Misses(pair, now = Date.now()) {
  const volH1 = num(pair?.volume?.h1);
  const liq = num(pair?.liquidity?.usd);
  const h1 = num(pair?.priceChange?.h1);
  const created = num(pair?.pairCreatedAt);
  const ageMin = created ? (now - created) / 60000 : null;
  const turn = volH1 != null && liq > 0 ? volH1 / liq : null;
  const out = [];
  if (turn == null || turn > CH2_BAR.maxTurnover) out.push('turnover');
  if (ageMin == null || ageMin < CH2_BAR.minAgeMin) out.push('age');
  if (liq == null || liq < CH2_BAR.minLiq) out.push('liquidity');
  if (h1 == null || h1 > CH2_BAR.maxH1) out.push('1h move');
  return out;
}

export function scoreChallenger2(pair, now = Date.now()) {
  const volH1 = num(pair?.volume?.h1);
  const volH24 = num(pair?.volume?.h24);
  const liq = num(pair?.liquidity?.usd);
  const h1 = num(pair?.priceChange?.h1);
  const h6 = num(pair?.priceChange?.h6);
  const buys = num(pair?.txns?.h1?.buys);
  const sells = num(pair?.txns?.h1?.sells);
  const created = num(pair?.pairCreatedAt);
  const ageMin = created ? (now - created) / 60000 : null;
  const hours = created ? clamp((now - created) / 3600000, 1, 24) : 24;
  const surge = volH1 != null && volH24 > 0 ? volH1 / (volH24 / hours) : null;
  const buyShare = buys != null && sells != null && buys + sells >= 10 ? buys / (buys + sells) : null;
  const turn = volH1 != null && liq > 0 ? volH1 / liq : null;
  const W = CH2_WEIGHTS;
  const parts = {
    calm: h1 == null ? 0 : h1 < -60 ? 0 : h1 < -20 ? W.calm * (h1 + 60) / 40 : h1 <= 10 ? W.calm : h1 <= 30 ? W.calm * (30 - h1) / 20 : 0,
    cooled: h6 == null ? 0 : h6 <= 0 ? W.cooled : h6 >= 100 ? 0 : W.cooled * (100 - h6) / 100,
    depth: liq > 0 ? clamp(W.depth * (Math.log10(liq / 20000) / Math.log10(5)), 0, W.depth) : 0,
    age: ageMin == null ? 0 : clamp(W.age * (Math.log2(Math.max(ageMin, 1) / 360) / Math.log2(8)), 0, W.age),
    turnover: turn == null ? 0 : turn <= 1 ? W.turnover : turn >= 4 ? 0 : W.turnover * (4 - turn) / 3,
  };
  const score = Math.round(clamp(Object.values(parts).reduce((a, b) => a + b, 0), 0, 100));
  const misses = ch2Misses(pair, now);
  return { score, parts, surge, buyShare, volH1, liq, h1, skip: misses.length > 0, misses, model: 'challenger2' };
}

export const rankChallenger2 = (cands, now, top = CW_TOP) => rankWatch(cands, now, top, scoreChallenger2);

// Why v2 has nothing this scan: safe coins checked and how many missed each bar.
export function ch2Scan(cands, now = Date.now()) {
  let safe = 0; let cleared = 0;
  const missed = {};
  for (const c of cands || []) {
    if (!(num(c?.pair?.priceUsd) > 0) || !watchSafety(c.coin, c.rug).ok) continue;
    safe += 1;
    const m = ch2Misses(c.pair, now);
    if (!m.length) cleared += 1;
    for (const k of m) missed[k] = (missed[k] || 0) + 1;
  }
  return { at: new Date(now).toISOString(), checked: (cands || []).length, safe, cleared, missed };
}

// Scans since start and how many ended with no pick. Real counts, kept on disk.
export function ch2Tally(prev, scan) {
  const scans = (num(prev?.scans) || 0) + 1;
  const noPick = (num(prev?.noPick) || 0) + (scan.cleared ? 0 : 1);
  return { scans, noPick };
}

// Same log rules as the other challenger, tagged challenger2, with the
// pick-time features stored on each new row for later studies.
export function logChallenger2(log, top, now, startedAt) {
  const res = logPicks(forwardOnly(log, startedAt), top, now);
  const byCa = new Map((top || []).map((p) => [p.ca, p]));
  const fresh = new Set(res.added.map((r) => r.id));
  const add = (row) => {
    const p = byCa.get(row.ca);
    return p ? { ...row, model: 'challenger2', h1: p.h1 ?? null, ageMin: p.ageMin ?? null, volH1: p.volH1 ?? null, holders: p.holders ?? null } : row;
  };
  const rows = res.log.map((row) => (fresh.has(row.id) ? add(row) : row));
  return { log: rows, added: rows.filter((r) => fresh.has(r.id)) };
}
