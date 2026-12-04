// Trade coach: a ranked feed of paper ideas built only from the desk's own
// rules and records. Kalshi ideas come from the arena rules (engine/arena.js)
// priced with the real fee (engine/ticket.js) and scored by the bot's
// after-fee record and gate row. Coin ideas come from the coin-watch picks and
// their marked 15m/1h/4h results. ETF ideas are index funds with real closes,
// shown as long-run context because the desk has no stock record at all.
// Pure: no network, no orders. Nothing here reads or changes the edge gate;
// it only reports what the gate already says. Paper only.
import { arenaIdeas } from './arena.js';
import { preTradeCheck, preTradeCoin } from './ticket.js';
import { RECORDED_STAKE } from './risk.js';
import { recordOf, DRAFT_MIN_LEFT_S } from './draft.js';
import { seriesFor, tickerInfo } from './portfolio.js';

const finite = (n) => typeof n === 'number' && Number.isFinite(n);
export const COACH_NOTICE = 'Educational, not financial advice. Paper only: nothing here can place a real order.';
export const COACH_MIN_N = 30;
export const COACH_MAX_IDEAS = 6;
export const COACH_CORE_ETFS = Object.freeze(['VTI', 'VXUS', 'BND']);
export const COACH_JOURNAL_KEY = 'gd.coachJournal';
export const COACH_JOURNAL_MAX = 200;
export const MOODS = Object.freeze([
  { id: 'calm', label: 'Calm', tone: 'ok' },
  { id: 'curious', label: 'Curious', tone: 'ok' },
  { id: 'fomo', label: 'FOMO', tone: 'warn' },
  { id: 'bored', label: 'Bored', tone: 'warn' },
  { id: 'revenge', label: 'Win it back', tone: 'stop' },
]);

const WRONG = {
  late: 'The favorite flips in the last few minutes. At 85¢ or more, one loss wipes out about six wins.',
  mom: 'Spot crosses back over the strike before the close. On 15-minute windows momentum is mostly noise.',
  revert: 'The price keeps running away from 50¢. A cheap side is often cheap for a reason.',
  scalp: 'The jump fades and the spread widens, so the exit fee eats the move.',
};

// Confidence comes only from the record. It never says "high": the best a
// paper record can earn here is "moderate", and only after the edge gate.
export function confidenceOf(rec) {
  if (!rec || rec.n < COACH_MIN_N) return { level: 'unknown', score: 0, label: 'Unknown', why: `Only ${rec?.n || 0} paper lines so far. Too few to know anything.` };
  if (rec.benched) return { level: 'none', score: 0, label: 'None', why: 'This bot is on the loss bench.' };
  if (!(finite(rec.mean) && rec.mean > 0)) return { level: 'none', score: 0, label: 'None', why: `It has lost money after fees over ${rec.n.toLocaleString('en-US')} paper lines.` };
  if (!(rec.graduated && finite(rec.lo) && rec.lo > 0)) return { level: 'low', score: 1, label: 'Low', why: 'Up after fees so far, but it has not cleared the edge gate, so the gain could be luck.' };
  return { level: 'moderate', score: 2, label: 'Moderate', why: 'It cleared the edge gate and the lower bound of its after-fee mean is above zero. Still paper, still no promise.' };
}

export function kalshiIdeas({ markets = [], now = Date.now(), spots = {}, prev = {}, betsDoc = null, focus = null, settings = null, stake = RECORDED_STAKE } = {}) {
  const best = new Map();
  for (const m of markets || []) {
    if (!m || m.result || !(Date.parse(m.closeTime) - now >= DRAFT_MIN_LEFT_S * 1000)) continue;
    for (const idea of arenaIdeas(m, now, spots || {}, prev || {})) {
      if (idea.rule === 'flip') continue; // the coin-flip control is a baseline, not an idea
      const bid = idea.side === 'yes' ? m.yesBid : m.noBid;
      const t = preTradeCheck({ ask: idea.ask, bid, side: idea.side, stake, settings, bot: idea.rule });
      if (!t.contracts) continue;
      const key = `${idea.rule}:${m.series || m.ticker}`;
      const cur = best.get(key);
      if (cur && Date.parse(cur.market.closeTime) <= Date.parse(m.closeTime)) continue;
      best.set(key, { market: m, idea, t });
    }
  }
  return [...best.values()].map(({ market: m, idea, t }) => {
    const rec = recordOf(betsDoc, focus, idea.rule);
    const conf = confidenceOf(rec);
    const name = String(m.series || m.ticker).replace(/^KX|15M$/g, '');
    const left = Math.max(0, Math.round((Date.parse(m.closeTime) - now) / 1000));
    const feePct = t.outlay ? t.fee / t.outlay : 0;
    return {
      id: `k:${m.ticker}:${idea.side}`, kind: 'kalshi', rule: idea.rule, ticker: m.ticker, side: idea.side, market: m,
      title: `${name} ${idea.side === 'yes' ? 'up' : 'down'} at ${Math.round(t.ask * 100)}¢`,
      sub: `Kalshi 15-minute window · ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} left`,
      thesis: `${idea.reason[0].toUpperCase()}${idea.reason.slice(1)}. This is the ${idea.rule} rule, one of the desk's paper bots.`,
      ev: t.evMarket, evNote: 'Expected value at the market price, after the taker fee, held to settle.',
      recordLine: rec.n ? `${idea.rule}: ${rec.n.toLocaleString('en-US')} paper lines, ${rec.net >= 0 ? '+' : '−'}$${Math.abs(rec.net).toFixed(2)} after fees${finite(rec.mean) ? ` (${rec.mean >= 0 ? '+' : '−'}$${Math.abs(rec.mean).toFixed(3)} a line)` : ''}.` : `${idea.rule}: no settled paper lines yet.`,
      risk: `Max loss $${Math.abs(t.maxLoss).toFixed(2)} on a $${stake} paper ticket. Fee $${t.fee.toFixed(2)} (${(feePct * 100).toFixed(1)}% of the outlay). You must be right ${(t.breakEven * 100).toFixed(1)}% of the time to break even.`,
      wrongIf: WRONG[idea.rule] || 'The window settles the other way.',
      confidence: conf, edge: conf.level === 'moderate' && t.ok, ticket: t, feePct, secondsLeft: left,
      record: rec,
    };
  });
}

export function coinIdeas(coinWatch, { stake = RECORDED_STAKE, limit = 3 } = {}) {
  if (!coinWatch || coinWatch.paper !== true) return [];
  const r = coinWatch.record || {};
  const h1 = r.h1 || {};
  const n = h1.n || 0;
  const mean = finite(h1.avgNet) ? h1.avgNet : null;
  const conf = n < COACH_MIN_N ? confidenceOf({ n }) : mean > 0 ? { level: 'low', score: 1, label: 'Low', why: 'Coin picks are up after fees at 1 hour, but they have no edge gate. Treat it as luck until proven.' } : { level: 'none', score: 0, label: 'None', why: `The desk's coin picks lose ${Math.abs(mean * 100).toFixed(1)}% on average at 1 hour after fees, over ${n} marked picks (${Math.round((h1.hitRate || 0) * 100)}% hit rate).` };
  return (coinWatch.picks || []).filter((p) => p && p.ca && p.priceUsd > 0).slice(0, limit).map((p) => {
    const t = preTradeCoin({ entry: p.priceUsd, stake });
    const flags = Array.isArray(p.flags) ? p.flags.filter((f) => f && f.warn).map((f) => String(f.label || f.k || '')).filter(Boolean) : [];
    return {
      id: `c:${p.ca}`, kind: 'coin', ca: p.ca, symbol: p.symbol, name: p.name,
      title: `${p.symbol} ${p.name ? `· ${p.name}` : ''}`.trim(),
      sub: `Coin watch pick · score ${p.score ?? '–'}${p.ageMin ? ` · ${Math.round(p.ageMin / 60)}h old` : ''}`,
      thesis: `${p.reason || 'Ranked by the coin-watch model.'} Picked by the desk's coin model, not by a person.`,
      ev: mean == null ? null : mean * stake, evNote: 'Average 1-hour result of past picks on this stake, after 1.25% fees each way and slippage.',
      recordLine: n ? `Coin picks: ${n} marked at 1 hour, ${Math.round((h1.hitRate || 0) * 100)}% finished up after fees.` : 'Coin picks: no marked results yet.',
      risk: `A meme coin can go to zero. Max loss $${Math.abs(t.maxLoss).toFixed(2)} on $${stake}. It must rise ${(t.breakEvenMove * 100).toFixed(1)}% just to pay fees and slippage.${p.liq ? ` Liquidity about $${Math.round(p.liq).toLocaleString('en-US')}.` : ''}${flags.length ? ` Warnings: ${flags.slice(0, 3).join(', ')}.` : ''}`,
      wrongIf: 'Volume dries up, a large holder sells, or the hype moves to the next coin. Most picks have ended lower an hour later.',
      confidence: conf, edge: false, ticket: t, dexUrl: p.dexUrl || null,
    };
  });
}

function drawdown(rows) {
  let peak = -Infinity; let dd = 0;
  for (const r of rows) { peak = Math.max(peak, r.c); dd = Math.min(dd, r.c / peak - 1); }
  return dd;
}
function vol(rows) {
  const rets = [];
  for (let i = 1; i < rows.length; i++) if (rows[i - 1].c > 0) rets.push(rows[i].c / rows[i - 1].c - 1);
  if (rets.length < 20) return null;
  const m = rets.reduce((a, b) => a + b, 0) / rets.length;
  const v = rets.reduce((a, b) => a + (b - m) ** 2, 0) / (rets.length - 1);
  return Math.sqrt(v * 252);
}
export function longRunStocks(returnsDoc) {
  const s = returnsDoc?.series?.sp500;
  if (!Array.isArray(s) || s.length < 30) return null;
  const mean = s.reduce((a, b) => a + b, 0) / s.length;
  const geo = Math.exp(s.reduce((a, b) => a + Math.log(1 + b), 0) / s.length) - 1;
  return { mean, geo, down: s.filter((x) => x < 0).length, years: s.length, start: returnsDoc.start, end: returnsDoc.end };
}
export function etfIdeas(priceDoc, returnsDoc, { tickers = COACH_CORE_ETFS } = {}) {
  const lr = longRunStocks(returnsDoc);
  return tickers.map((tk) => {
    const rows = seriesFor(priceDoc, tk);
    const info = tickerInfo(tk);
    if (rows.length < 30 || !info) return null;
    const last = rows[rows.length - 1];
    const yearAgo = rows.find((r) => r.d >= new Date(Date.parse(last.d) - 365 * 86400e3).toISOString().slice(0, 10));
    const r1 = yearAgo ? last.c / yearAgo.c - 1 : null;
    const dd = drawdown(rows);
    const v = vol(rows);
    const bond = tk === 'BND' || tk === 'AGG' || tk === 'TLT';
    return {
      id: `e:${tk}`, kind: 'etf', ticker: tk, name: info.name,
      title: `${tk} · ${info.name}`,
      sub: `Index fund · expense ratio ${info.er}% a year · close ${last.d}`,
      thesis: bond ? 'A broad bond fund: lower swings than stocks, often used to steady a portfolio. Long-run building block, not a quick trade.' : `Owns ${tk === 'VXUS' ? 'thousands of companies outside the US' : 'nearly the whole US stock market'} for ${info.er}% a year. The case is time in the market and low fees, not timing.`,
      ev: null, evNote: lr && !bond ? `No measured edge. US stocks averaged ${(lr.mean * 100).toFixed(1)}% a year (${(lr.geo * 100).toFixed(1)}% compounded) from ${lr.start} to ${lr.end}, with ${lr.down} down years. History, not a forecast.` : 'No measured edge. Index funds are for holding, not for beating the market.',
      recordLine: `Last 12 months: ${r1 == null ? '–' : `${r1 >= 0 ? '+' : '−'}${Math.abs(r1 * 100).toFixed(1)}%`} on price (dividends not included).`,
      risk: `Worst drop since ${rows[0].d}: −${Math.abs(dd * 100).toFixed(1)}%.${v ? ` Yearly swing (volatility) about ${(v * 100).toFixed(0)}%.` : ''} ${bond ? 'Bonds can lose money too, mainly when rates rise.' : 'Money you need within 5 years usually does not belong in stocks.'}`,
      wrongIf: bond ? 'Rates rise fast: bond prices fall when rates go up, as in 2022.' : 'A long bear market. US stocks fell about 50% in 2008 and took years to recover.',
      confidence: { level: 'none', score: 0, label: 'No record', why: 'The desk does not trade stocks or ETFs, so it has no record to stand on. Long-run history is context, not an edge.' },
      edge: false, r1, dd, vol: v,
    };
  }).filter(Boolean);
}

// The whole feed. Edge ideas first, then by confidence, then by EV.
export function coachFeed({ markets = [], now = Date.now(), spots = {}, prev = {}, betsDoc = null, focus = null, settings = null, coinWatch = null, priceDoc = null, returnsDoc = null, stale = false } = {}) {
  const k = stale ? [] : kalshiIdeas({ markets, now, spots, prev, betsDoc, focus, settings });
  const c = coinIdeas(coinWatch);
  const e = etfIdeas(priceDoc, returnsDoc);
  const score = (x) => (x.edge ? 100 : 0) + x.confidence.score * 10 + (finite(x.ev) ? Math.max(-5, Math.min(5, x.ev)) : 0);
  const perRule = {};
  const kTop = k.slice().sort((a, b) => score(b) - score(a)).filter((x) => (perRule[x.rule] = (perRule[x.rule] || 0) + 1) <= 2);
  const all = [...kTop, ...c].sort((a, b) => score(b) - score(a));
  const trades = all.slice(0, COACH_MAX_IDEAS);
  const hidden = k.length + c.length - trades.length;
  const edges = trades.filter((x) => x.edge).length;
  const headline = edges
    ? { tone: 'ok', title: `${edges} idea${edges > 1 ? 's' : ''} with a proven paper edge`, text: 'Proven on paper means the bot cleared the edge gate. It is still not a promise, and it is still paper.' }
    : { tone: 'flat', title: 'Nothing has an edge right now', text: trades.length ? `The desk found ${trades.length + hidden} idea${trades.length + hidden > 1 ? 's' : ''}, but none is backed by a record that beats the fees. Skipping is a fine answer. You can still paper trade one to learn.` : (stale ? 'Market prices are stale, so there are no live windows to check.' : 'No rule has a signal in the open windows. No signal means no trade.') };
  return { trades, etfs: e, edges, headline, hidden, paper: true };
}

// Pre-trade checklist from your own paper calls and the ticket.
export function preTradeNudges(idea, book = {}, { now = Date.now() } = {}) {
  const closed = (book.closed || []).filter((r) => r && finite(r.pnl));
  const recent = closed.filter((r) => now - (r.settledAt || 0) < 2 * 3600e3).slice(-3);
  const losses = recent.filter((r) => r.pnl < 0).length;
  const lastHour = [...(book.open || []), ...closed].filter((r) => now - (r.calledAt || 0) < 3600e3).length;
  const out = [];
  if (losses >= 2) out.push({ id: 'tilt', tone: 'stop', title: 'Tilt check', text: `You lost ${losses} of your last ${recent.length} paper calls. A loss is not a signal to trade again. Take a break first?`, breakLink: true });
  else out.push({ id: 'tilt', tone: 'ok', title: 'Tilt check', text: 'No losing streak in the last two hours.' });
  if (lastHour >= 6) out.push({ id: 'pace', tone: 'warn', title: 'Pace', text: `${lastHour} calls in the last hour. Fast trading mostly buys fees.`, breakLink: true });
  if (idea.kind === 'kalshi') {
    const t = idea.ticket;
    out.push({ id: 'size', tone: t.ok ? 'ok' : 'stop', title: 'Size', text: t.ok ? `Fixed $${t.stake} paper stake, inside your limits.` : `Your limits block it: ${t.why}.` });
    const heavy = idea.feePct > 0.03 || t.breakEven > 0.9;
    out.push({ id: 'fees', tone: heavy ? 'warn' : 'ok', title: 'Fees', text: `Fee $${t.fee.toFixed(2)}, ${(idea.feePct * 100).toFixed(1)}% of the outlay. Break-even ${(t.breakEven * 100).toFixed(1)}%.${heavy ? ' That is a steep hurdle.' : ''}` });
  } else if (idea.kind === 'coin') {
    out.push({ id: 'size', tone: 'ok', title: 'Size', text: `$${idea.ticket.stake} paper watch. Never size up after a loss.` });
    out.push({ id: 'fees', tone: 'warn', title: 'Fees', text: `1.25% each way plus slippage: it must rise ${(idea.ticket.breakEvenMove * 100).toFixed(1)}% to break even.` });
  }
  out.push({ id: 'edge', tone: idea.edge ? 'ok' : 'warn', title: 'Edge', text: idea.edge ? 'Backed by a bot that cleared the edge gate.' : `No proven edge. ${idea.confidence.why}` });
  return out;
}

export const ACKS = Object.freeze([
  { id: 'loss', text: 'I know the most I can lose on this ticket.' },
  { id: 'chase', text: 'I am not trying to win back a loss.' },
  { id: 'paper', text: 'This is paper practice, not advice.' },
]);

export function cleanJournal(list) {
  const okMood = new Set(MOODS.map((m) => m.id));
  return (Array.isArray(list) ? list : []).filter((e) => e && typeof e.id === 'string' && finite(e.at)).map((e) => ({
    id: e.id.slice(0, 120), at: e.at, kind: ['kalshi', 'coin', 'etf'].includes(e.kind) ? e.kind : 'kalshi', title: String(e.title || '').slice(0, 80),
    callId: typeof e.callId === 'string' ? e.callId.slice(0, 120) : null, mood: okMood.has(e.mood) ? e.mood : null, why: String(e.why || '').slice(0, 280), edge: !!e.edge,
  })).slice(-COACH_JOURNAL_MAX);
}
export function addJournal(list, entry) { return cleanJournal([...cleanJournal(list), entry]); }
export function noteJournal(list, id, { mood, why } = {}) {
  return cleanJournal(cleanJournal(list).map((e) => (e.id === id ? { ...e, mood: mood ?? e.mood, why: why ?? e.why } : e)));
}
// Outcome of each journaled call from the trainer book. Coins and ETFs have no
// settled outcome here; their marks live in Alerts and the portfolio.
export function journalRows(list, book = {}) {
  const closed = new Map((book.closed || []).map((r) => [r.id, r]));
  const open = new Set((book.open || []).map((r) => r.id));
  return cleanJournal(list).slice().reverse().map((e) => {
    const r = e.callId ? closed.get(e.callId) : null;
    return { ...e, status: r ? (r.pnl > 0 ? 'won' : 'lost') : e.callId && open.has(e.callId) ? 'open' : e.kind === 'kalshi' ? 'unknown' : 'watch', pnl: r ? r.pnl : null };
  });
}
export function journalStats(rows) {
  const done = rows.filter((r) => r.pnl != null);
  const by = {};
  for (const r of done) { const k = r.mood || 'none'; by[k] ||= { n: 0, net: 0 }; by[k].n += 1; by[k].net += r.pnl; }
  return { n: rows.length, settled: done.length, net: done.reduce((a, r) => a + r.pnl, 0), byMood: by };
}
