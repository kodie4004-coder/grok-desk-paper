// "Draft a bet": a rule-based helper that fills a paper ticket from the desk's
// own signals (the arena rules in engine/arena.js), each bot's real after-fee
// record (bets.json), its gate row (focus.json) and the Kalshi fee math
// (engine/ticket.js). No external AI, no keys. It only drafts: nothing is
// recorded until the user taps Confirm, and Confirm records a $2 paper
// practice call through the trainer. It never sizes up, never chases a loss,
// and says "skip" whenever no bot behind the idea has proven an edge.
import { arenaIdeas } from './arena.js';
import { preTradeCheck } from './ticket.js';
import { RECORDED_STAKE } from './risk.js';
import { gateRow, benchRow } from './office.js';
import { usd } from './home-view.js';

const finite = (n) => typeof n === 'number' && Number.isFinite(n);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const DRAFT_MIN_LEFT_S = 120;
const pct1 = (p) => `${(p * 100).toFixed(1)}%`;

export function recordOf(betsDoc, focus, id) {
  const b = betsDoc?.bots?.[id] || null;
  const row = gateRow(focus, id);
  const n = Number(b?.n) || 0;
  const net = finite(b?.net) ? b.net : 0;
  return {
    id, n, net, mean: n ? net / n : null, wins: Number(b?.wins) || 0,
    lo: row && finite(row.lo) ? row.lo : null,
    graduated: !!row?.gate?.graduated,
    windows: row?.gate?.windows || 0, cleared: row?.gate?.cleared || 0,
    benched: !!benchRow(focus, id),
  };
}

// Pick the best-backed idea across the open windows. "Best" means the bot
// behind the idea has the highest after-fee mean per line, then the nearer
// window. Returns { ok:false, why } when there is nothing to draft.
export function draftBet({ markets = [], now = Date.now(), spots = {}, prev = {}, betsDoc = null, focus = null, settings = null, stake = RECORDED_STAKE, series = null } = {}) {
  const open = (markets || []).filter((m) => m && !m.result && Date.parse(m.closeTime) - now >= DRAFT_MIN_LEFT_S * 1000 && (!series || String(m.series || m.ticker).startsWith(series)));
  if (!open.length) return { ok: false, why: 'no-window', text: 'No 15-minute window has 2+ minutes left in this snapshot. The desk refreshes prices every few minutes; try again shortly.' };
  const cands = [];
  for (const m of open) {
    for (const idea of arenaIdeas(m, now, spots || {}, prev || {})) {
      const bid = idea.side === 'yes' ? m.yesBid : m.noBid;
      const t = preTradeCheck({ ask: idea.ask, bid, side: idea.side, stake, settings, bot: idea.rule });
      if (!t.contracts) continue;
      cands.push({ market: m, idea, ticket: t, rec: recordOf(betsDoc, focus, idea.rule) });
    }
  }
  if (!cands.length) return { ok: false, why: 'no-signal', text: 'None of the desk\'s rules has a signal in the open windows right now. No signal is a fine answer: no bet.' };
  cands.sort((a, b) => (b.rec.mean ?? -9) - (a.rec.mean ?? -9) || Date.parse(a.market.closeTime) - Date.parse(b.market.closeTime));
  const c = cands[0];
  const t = c.ticket;
  const left = Math.round((Date.parse(c.market.closeTime) - now) / 1000);
  const proven = c.rec.graduated && finite(c.rec.mean) && c.rec.mean > 0 && finite(c.rec.lo) && c.rec.lo > 0;
  const reasons = [
    `Signal: ${c.idea.reason} (${c.idea.rule} rule).`,
    `${c.rec.id} record: ${c.rec.n.toLocaleString('en-US')} paper lines, ${usd(c.rec.net)} after fees${finite(c.rec.mean) ? ` (${usd(c.rec.mean)} a line)` : ''}.`,
    `Fee ${usd(t.fee)} on ${t.contracts} contracts at ${Math.round(t.ask * 100)}¢. You need to be right ${pct1(t.breakEven)} of the time to break even.`,
    `The market prices this side at ${pct1(t.pMarket)}. At that price the expected value after the fee is ${usd(t.evMarket)}.`,
    `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} left in the window.`,
  ];
  const warnings = [];
  if (!(finite(c.rec.mean) && c.rec.mean > 0)) warnings.push(`${c.rec.id} has lost money after fees so far.`);
  if (c.rec.benched) warnings.push(`${c.rec.id} is on the loss bench.`);
  if (!c.rec.graduated) warnings.push('No bot behind this idea has cleared the edge gate.');
  if (!t.ok) warnings.push(`Your limits block it: ${t.why}.`);
  const verdict = proven && t.ok ? 'consider' : 'skip';
  const sideP = t.pMarket;
  const confidence = Math.min(99, Math.max(51, Math.round(sideP * 100)));
  return {
    ok: true, paper: true, verdict, market: c.market, ticker: c.market.ticker, side: c.idea.side, rule: c.idea.rule, ask: t.ask,
    ticket: t, record: c.rec, reasons, warnings, confidence, secondsLeft: left, others: cands.length - 1,
    headline: verdict === 'skip' ? 'Honest draft: skip it' : 'Draft ready to review',
  };
}

export function draftSheetHtml(d, { confirmed = false } = {}) {
  const head = '<h2 id="sheetTitle" class="ctl-h">Draft a bet <small class="tk-mode">PAPER · LIVE OFF</small></h2>';
  const promise = '<p class="dr-promise">Built from the desk\'s own rules and the real fee math. Nothing is recorded until you tap Confirm, and Confirm only logs a $2 paper practice call.</p>';
  if (!d?.ok) return `<div class="mhs dr">${head}<div class="empty-state" role="status"><span class="es-ic" aria-hidden="true">◌</span><b>Nothing to draft</b><p>${esc(d?.text || 'No data yet.')}</p><button type="button" class="btn ghost" data-draft-again>Check again</button></div>${promise}</div>`;
  const name = String(d.market.series || d.ticker).replace(/^KX|15M$/g, '');
  const sideWord = d.side === 'yes' ? 'Up / YES' : 'Down / NO';
  const t = d.ticket;
  return `<div class="mhs dr">${head}
    <div class="dr-verdict is-${d.verdict}"><b>${esc(d.headline)}</b><small>${d.verdict === 'skip' ? 'The record behind this idea does not beat the fee. Skipping is the default.' : 'Every check passed. It is still paper.'}</small></div>
    <div class="dr-pick"><span>${esc(name)} · ${esc(d.market.title || '')}</span><b class="is-${d.side === 'yes' ? 'up' : 'dn'}">${sideWord} at ${Math.round(d.ask * 100)}¢</b></div>
    <div class="tk-grid dr-grid"><div class="tk-cell"><small>Contracts</small><b>${t.contracts}</b></div><div class="tk-cell"><small>Taker fee</small><b class="fee-mint">${usd(t.fee)}</b></div><div class="tk-cell tk-key"><small>Break-even</small><b class="fee-gold">${pct1(t.breakEven)}</b></div><div class="tk-cell"><small>Max win</small><b class="is-up">${usd(t.maxWin)}</b></div><div class="tk-cell"><small>Max loss</small><b class="is-dn">${usd(t.maxLoss)}</b></div><div class="tk-cell"><small>EV at market</small><b class="is-${t.evMarket > 0 ? 'up' : 'dn'}">${usd(t.evMarket)}</b></div></div>
    <h3>Why this draft</h3><ul class="dr-why">${d.reasons.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
    ${d.warnings.length ? `<h3>Watch out</h3><ul class="dr-warn">${d.warnings.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>` : ''}
    ${confirmed ? '<p class="dr-done" role="status">Logged as a $2 paper practice call. See it in Call it.</p>' : `<div class="dr-acts"><button type="button" class="btn ghost" data-draft-cancel>Skip</button><button type="button" class="btn ${d.verdict === 'skip' ? 'ghost' : ''}" data-draft-confirm="${esc(d.ticker)}" data-draft-side="${esc(d.side)}" data-draft-conf="${d.confidence}">Confirm paper call</button></div>`}
    ${promise}<p class="sh-note">Fee = round up(0.07 × C × P × (1 − P)). Not financial advice.</p></div>`;
}
