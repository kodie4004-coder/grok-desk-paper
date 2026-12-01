// AI Desk office and the bot ladder. Display only. Every status, stage and
// requirement comes from the files the runner already writes: bets.json
// (each bot's paper record), focus.json (the edge gate rows and the loss
// benches), today.json and settings.json. Nothing here moves a weight, a
// bench, a gate, the holdout, the $2 size or live_execution, and no stage can
// be advanced from the browser. Live is locked for every bot: LIVE_ENABLED is a
// constant false (engine/mode.js) and the checklist needs steps outside the app.
import { LIVE_ENABLED, LIVE_PROOF } from './mode.js';
import { FAMILY, familyOf, usd, tone } from './home-view.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const finite = (n) => typeof n === 'number' && Number.isFinite(n);
// Per-line means are small; show a third decimal under 10 cents so +$0.0006 isn't shown as +$0.00.
const perLine = (x) => (!finite(x) ? '—' : Math.abs(x) < 0.1 ? `${x > 0 ? '+' : x < 0 ? '−' : ''}$${Math.abs(x).toFixed(3)}` : usd(x));
const DAY = 86400000;
// The bot art is mint (hue ~155°). Each card rotates it to the bot family's
// accent so one small set of images covers every bot.
export function hueShift(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ''));
  if (!m) return 0;
  const n = parseInt(m[1], 16);
  const r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  if (!d) return 0;
  let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = (h * 60 + 360) % 360;
  return Math.round(((h - 155 + 540) % 360) - 180);
}
export const WORKING_MS = 60 * 60e3; // a line in the last hour counts as working

export const STAGES = Object.freeze([
  { id: 'backtest', label: 'Backtest', short: 'Tested on history' },
  { id: 'paper', label: 'Paper', short: 'Forward paper, after fees' },
  { id: 'live', label: 'Live', short: 'Locked' },
]);

const idOf = (r) => (typeof r === 'string' ? r : r?.id);
export function gateRow(focus, id) {
  return [...(focus?.near || []), ...(focus?.research || [])].find((r) => r && r.id === id) || null;
}
export function benchRow(focus, id) {
  return [...(focus?.benched || []), ...(focus?.rolled || [])].find((r) => idOf(r) === id) || null;
}

// Desk status of one bot right now.
//   paused   the kill switch is on, or the bot is in settings.paused
//   benched  a loss bench (focus.benched or focus.rolled); it may still log $0
//            practice lines to earn its way back
//   working  a paper line opened or settled in the last hour, or one is open
//   idle     nothing in the last hour
export function botState(bot, { focus = null, settings = null, now = Date.now() } = {}) {
  const id = bot?.id;
  if (settings?.killSwitch === true) return { id: 'paused', label: 'Paused', why: 'Kill switch is on' };
  if (Array.isArray(settings?.paused) && settings.paused.includes(id)) return { id: 'paused', label: 'Paused', why: 'Paused in Buy-ins & limits' };
  const last = Date.parse(bot?.lastAt || '');
  const busy = (Number(bot?.open) || 0) > 0 || (Number.isFinite(last) && now - last <= WORKING_MS);
  if (benchRow(focus, id)) return { id: 'benched', label: 'Benched', why: busy ? 'Losing after fees, so it trades $0 practice lines to earn its way back' : 'Losing after fees; off the desk' };
  if (busy) return { id: 'working', label: 'Working', why: (Number(bot?.open) || 0) > 0 ? `${bot.open} paper line${bot.open === 1 ? '' : 's'} open` : 'Placed a paper line in the last hour' };
  return { id: 'idle', label: 'Idle', why: Number.isFinite(last) ? `Last line ${ago(now - last)}` : 'No lines yet' };
}
function ago(ms) {
  if (ms < 3600e3) return `${Math.max(1, Math.round(ms / 60e3))} min ago`;
  if (ms < 2 * DAY) return `${Math.round(ms / 3600e3)} hr ago`;
  return `${Math.round(ms / DAY)} days ago`;
}

// Where a bot stands on Backtest > Paper > Live, from real data only.
// Backtest is history: it never moves a bot up (a backtest never graduates a
// strategy). Paper is the forward record. Live needs every item of
// docs/LIVE_READINESS.md, and the last four can't be met inside this app.
export function ladderOf(bot, { focus = null, settings = null, now = Date.now(), firstAt = null } = {}) {
  const id = bot?.id;
  const row = gateRow(focus, id);
  const bench = benchRow(focus, id);
  const g = row?.gate || null;
  const forwardN = g ? Number(g.forwardN) || 0 : Number(bot?.n) || 0;
  const started = Date.parse(row?.addedAt || firstAt || '');
  const days = forwardN > 0 && Number.isFinite(started) ? Math.max(0, Math.floor((now - started) / DAY)) : 0;
  const mean = row && finite(row.mean) ? row.mean : (Number(bot?.n) > 0 && finite(bot?.net) ? bot.net / bot.n : null);
  const lo = row && finite(row.lo) ? row.lo : null;
  const need = g ? Math.max(LIVE_PROOF.minWindows, Number(g.need) || 0) : LIVE_PROOF.minWindows;
  const windows = g ? Number(g.windows) || 0 : 0;
  const cleared = g ? Math.min(windows, Number(g.cleared) || 0) : 0;
  const graduated = !!g?.graduated;
  const bt = row?.backtest || null;
  const stage = forwardN > 0 || (Number(bot?.n) || 0) > 0 ? 'paper' : 'backtest';
  const req = [
    { id: 'lines', label: `${LIVE_PROOF.minLines} forward paper lines after fees`, have: Math.min(forwardN, LIVE_PROOF.minLines), need: LIVE_PROOF.minLines, met: forwardN >= LIVE_PROOF.minLines, detail: `${forwardN.toLocaleString('en-US')} so far` },
    { id: 'days', label: `${LIVE_PROOF.minDays} days of forward paper`, have: Math.min(days, LIVE_PROOF.minDays), need: LIVE_PROOF.minDays, met: days >= LIVE_PROOF.minDays, detail: `${days} day${days === 1 ? '' : 's'}` },
    { id: 'edge', label: 'After-fee mean above $0, and its 90% lower bound above $0', have: null, need: null, met: finite(mean) && mean > 0 && finite(lo) && lo > 0, detail: finite(mean) ? `mean ${perLine(mean)} per line${finite(lo) ? ` · lower bound ${perLine(lo)}` : ' · no bound yet'}` : 'no record yet' },
    { id: 'gate', label: `Edge gate: every holdout window profitable (${need}+ windows)`, have: cleared, need, met: graduated, detail: g ? `${cleared} of ${Math.max(need, windows)} windows profitable` : 'not on the gate list' },
  ];
  const outside = [
    { id: 'yes', label: "Kodie's explicit yes in chat for this bot and a first size", met: false },
    { id: 'keys', label: 'Exchange keys held server-side only, never in the app', met: false },
    { id: 'limits', label: 'Small first size and a hard daily loss cap, enforced server-side', met: false },
    { id: 'code', label: 'Order code reviewed and tested in its own change', met: false },
  ];
  const cap = settings?.dailyLossCap;
  const lossLimit = finite(cap) && cap > 0
    ? { set: true, text: `Daily loss limit ${usd(-cap)} on counted lines (Buy-ins & limits)` }
    : { set: false, text: 'No daily loss limit set. The kill switch and the loss bench still apply.' };
  const benchRule = focus?.rule && finite(focus.rule.minN)
    ? `Benched when, after ${focus.rule.minN}+ lines, the 90% upper bound of its after-fee mean is below $${Number(focus.rule.hiBelow || 0).toFixed(2)}.`
    : 'Benched when its after-fee record is clearly negative.';
  return {
    id, stage, live: { locked: true, enabled: LIVE_ENABLED === true },
    benched: !!bench, forwardN, days, mean, lo, windows, cleared, need, graduated,
    backtest: bt ? { mode: bt.mode || 'replay', inN: bt.inSample?.n ?? null, inMean: bt.inSample?.mean ?? null, outN: bt.outSample?.n ?? null, outMean: bt.outSample?.mean ?? null } : null,
    req, outside, metIn: req.filter((r) => r.met).length, lossLimit, benchRule,
  };
}


// All bots for the office, best day first, benched last.
//   since  when the experiment started (brain.json experimentSince), the start
//          date for bots whose gate row has no addedAt
// Gate rows with no paper lines yet (for example a new variant) show at the
// Backtest stage with n = 0.
export function officeRoster({ betsDoc = null, focus = null, settings = null, follows = null, since = null, now = Date.now() } = {}) {
  const bots = Object.values(betsDoc?.bots || {}).filter((b) => b && b.id);
  const have = new Set(bots.map((b) => b.id));
  for (const r of [...(focus?.near || []), ...(focus?.research || [])]) if (r?.id && !have.has(r.id)) { have.add(r.id); bots.push({ id: r.id, book: r.book || 'kalshi', n: 0, net: 0, wins: 0, todayN: 0, todayNet: 0, open: 0, lastAt: null }); }
  const order = { working: 0, idle: 1, paused: 2, benched: 3 };
  const fl = new Set(follows?.bots || []);
  return bots.map((b) => {
    const fam = familyOf(b);
    const state = botState(b, { focus, settings, now });
    const ladder = ladderOf(b, { focus, settings, now, firstAt: since });
    return { id: b.id, book: b.book, family: fam, accent: (FAMILY[fam] || {}).color || '#8b97a6', icon: (FAMILY[fam] || {}).icon || '•', famName: (FAMILY[fam] || {}).name || 'Bot', state, ladder, todayN: Number(b.todayN) || 0, todayNet: finite(b.todayNet) ? b.todayNet : 0, n: Number(b.n) || 0, net: finite(b.net) ? b.net : 0, wins: Number(b.wins) || 0, open: Number(b.open) || 0, lastAt: b.lastAt || null, following: fl.has(b.id) };
  }).sort((a, b) => order[a.state.id] - order[b.state.id] || b.todayN - a.todayN || b.net - a.net);
}

export function officeCounts(roster) {
  const c = { working: 0, idle: 0, paused: 0, benched: 0, live: 0, paper: 0, backtest: 0, todayNet: 0, todayN: 0 };
  for (const r of roster || []) { c[r.state.id] += 1; c[r.ladder.stage] += 1; c.todayNet += r.todayNet; c.todayN += r.todayN; }
  c.todayNet = Math.round(c.todayNet * 100) / 100;
  return c;
}

// ---- markup -------------------------------------------------------------------
const ART = { working: 'office/bot-working.webp', idle: 'office/bot-working.webp', benched: 'office/bot-benched.webp', paused: 'office/bot-paused.webp' };
const stageDots = (l) => `<ol class="lad-mini" aria-label="Stage: ${esc(STAGES.find((s) => s.id === l.stage)?.label)}">${STAGES.map((s) => `<li class="${s.id === l.stage ? 'on' : STAGES.findIndex((x) => x.id === s.id) < STAGES.findIndex((x) => x.id === l.stage) ? 'done' : ''}${s.id === 'live' ? ' is-lock' : ''}">${s.id === 'live' ? '🔒 ' : ''}${esc(s.label)}</li>`).join('')}</ol>`;

export function officeCardHtml(r) {
  return `<li class="ofc is-${r.state.id}" style="--ac:${esc(r.accent)};--hue:${hueShift(r.accent)}deg" data-office-bot="${esc(r.id)}" role="button" tabindex="0" aria-label="${esc(r.id)}: ${esc(r.state.label)}, today ${esc(usd(r.todayNet))}">
    <div class="ofc-art"><img src="${ART[r.state.id]}" alt="" width="112" height="112" loading="lazy" decoding="async"><span class="ofc-state">${esc(r.state.label)}</span></div>
    <div class="ofc-body"><b class="ofc-name">${esc(r.id)}</b><small class="ofc-kind">Paper bot · ${esc(r.famName)}${r.book === 'coin' ? ' · coins' : ''}</small>
    <span class="ofc-today is-${tone(r.todayNet)}">${r.todayN ? usd(r.todayNet) : '$0.00'}<small> today · ${r.todayN.toLocaleString('en-US')} line${r.todayN === 1 ? '' : 's'}</small></span>
    ${stageDots(r.ladder)}
    <small class="ofc-why">${esc(r.state.why)}</small></div>
    ${r.following ? '<span class="ofc-follow" title="You follow this bot">Following</span>' : ''}
  </li>`;
}

export function officeHtml({ roster = [], counts = null, filter = 'all', updated = '' } = {}) {
  const c = counts || officeCounts(roster);
  const list = roster.filter((r) => filter === 'all' || r.state.id === filter || (filter === 'following' && r.following));
  const chip = (id, label, n) => `<button type="button" class="chip ${filter === id ? 'on' : ''}" data-office-filter="${id}">${esc(label)}${n != null ? ` <b>${n}</b>` : ''}</button>`;
  const empty = !roster.length
    ? emptyState({ title: 'The office is loading', body: 'Bot records come from data/bets.json. If this stays empty, the snapshot did not load.', action: '<button type="button" class="btn" data-office-retry>Try again</button>' })
    : !list.length ? emptyState({ title: filter === 'following' ? 'You don\'t follow any bots yet' : 'No bots in this group', body: filter === 'following' ? 'Open a bot and tap Follow to see its settled paper lines in your inbox.' : 'Try another filter.' }) : '';
  return `<section class="ofc-hero" aria-label="AI Desk office">
      <img src="office/office.webp" alt="" class="ofc-hero-img" width="1280" height="720" decoding="async">
      <div class="ofc-hero-txt"><p class="eyebrow">AI Desk · paper bots only</p><h2>${c.working} working, ${c.benched} benched${c.paused ? `, ${c.paused} paused` : ''}</h2>
      <p class="ofc-hero-sub">Today <b class="is-${tone(c.todayNet)}">${usd(c.todayNet)}</b> after fees on ${c.todayN.toLocaleString('en-US')} paper lines · <b>0</b> bots live${updated ? ` · ${esc(updated)}` : ''}</p>
      <p class="ofc-hero-note">Every desk here is a rule-based paper bot with its full record, losses included. No people, no copied trades, no real money.</p></div>
    </section>
    <div class="ofc-tools"><div class="chips">${chip('all', 'All', roster.length)}${chip('working', 'Working', c.working)}${chip('idle', 'Idle', c.idle)}${chip('benched', 'Benched', c.benched)}${c.paused ? chip('paused', 'Paused', c.paused) : ''}${chip('following', 'Following', roster.filter((r) => r.following).length)}</div>
</div>
    ${empty || `<ul class="ofc-grid">${list.map(officeCardHtml).join('')}</ul>`}`;
}

export function emptyState({ title, body = '', action = '', icon = '◌' } = {}) {
  return `<div class="empty-state" role="status"><span class="es-ic" aria-hidden="true">${icon}</span><b>${esc(title)}</b>${body ? `<p>${esc(body)}</p>` : ''}${action}</div>`;
}

function reqRow(r) {
  const bar = r.need ? `<span class="lad-bar" aria-hidden="true"><i style="width:${Math.round((r.have / r.need) * 100)}%"></i></span>` : '';
  return `<li class="lad-req ${r.met ? 'is-met' : ''}"><span class="lad-ck" aria-hidden="true">${r.met ? '✓' : '○'}</span><span><b>${esc(r.label)}</b><small>${esc(r.detail || '')}</small>${bar}</span></li>`;
}

export function ladderCardHtml(r, { open = false } = {}) {
  const l = r.ladder;
  const steps = STAGES.map((s, i) => {
    const at = STAGES.findIndex((x) => x.id === l.stage);
    const cls = s.id === 'live' ? 'is-lock' : i < at ? 'is-done' : i === at ? 'is-on' : '';
    return `<li class="lad-step ${cls}"><b>${s.id === 'live' ? '🔒 ' : ''}${esc(s.label)}</b><small>${esc(s.id === 'backtest' ? (l.backtest ? `history replay${finite(l.backtest.outMean) ? `, held-out ${perLine(l.backtest.outMean)}/line` : ''}` : 'history only, never promotes') : s.id === 'paper' ? `${l.forwardN.toLocaleString('en-US')} forward lines` : 'locked for every bot')}</small></li>`;
  }).join('');
  const verdict = l.benched ? 'Benched for losing after fees. It has to recover on $0 practice lines first.' : l.graduated ? 'Cleared the edge gate. Live still needs the four steps outside the app.' : `${l.metIn} of ${l.req.length} paper requirements met.`;
  return `<article class="lad ${open ? 'is-open' : ''} ${l.benched ? 'is-benched' : ''}" style="--ac:${esc(r.accent)}" data-ladder="${esc(r.id)}">
    <button type="button" class="lad-head" data-ladder-open="${esc(r.id)}" aria-expanded="${open}"><span class="lad-ic" aria-hidden="true">${esc(r.icon)}</span><span class="lad-n"><b>${esc(r.id)}</b><small>Paper bot · ${esc(verdict)}</small></span><span class="lad-pct">${l.metIn}/${l.req.length}</span></button>
    <ol class="lad-steps">${steps}</ol>
    ${open ? `<div class="lad-d"><h3>To move from Paper to Live</h3><ul class="lad-reqs">${l.req.map(reqRow).join('')}</ul>
      <h3>Then, outside the app</h3><ul class="lad-reqs is-out">${l.outside.map((o) => `<li class="lad-req"><span class="lad-ck" aria-hidden="true">🔒</span><span><b>${esc(o.label)}</b><small>not done</small></span></li>`).join('')}</ul>
      <p class="lad-limit ${l.lossLimit.set ? 'is-set' : ''}"><b>Daily loss limit</b> ${esc(l.lossLimit.text)}</p>
      <p class="note">${esc(l.benchRule)} A backtest never moves a bot up, and the gate is never loosened. Source: data/focus.json and docs/LIVE_READINESS.md.</p></div>` : ''}
  </article>`;
}

export function ladderHtml({ roster = [], open = '', updated = '' } = {}) {
  const ready = roster.filter((r) => r.ladder.graduated).length;
  const paper = roster.filter((r) => r.ladder.stage === 'paper').length;
  const body = roster.length ? roster.slice().sort((a, b) => Number(a.ladder.benched) - Number(b.ladder.benched) || b.ladder.metIn - a.ladder.metIn || b.ladder.cleared - a.ladder.cleared || b.ladder.forwardN - a.ladder.forwardN).map((r) => ladderCardHtml(r, { open: open === r.id })).join('') : emptyState({ title: 'No gate data yet', body: 'The ladder reads data/focus.json and data/bets.json.' });
  return `<section class="lad-top"><p class="eyebrow">Bot ladder</p><h2>Backtest → Paper → <span class="lock">🔒 Live</span></h2>
    <p class="lad-sum"><b>${paper}</b> bots on paper · <b>${ready}</b> cleared the edge gate · <b>0</b> live. Live is locked in this build for every bot.${updated ? ` <small>${esc(updated)}</small>` : ''}</p>
    <p class="note">A bot moves up only by proving itself on forward paper lines after real fees. History (backtest) is shown for context and never promotes a bot.</p></section>
    <div class="lad-list">${body}</div>`;
}

export function officeBotSheetHtml(r) {
  if (!r) return '';
  const winRate = r.n ? r.wins / r.n : null;
  return `<div class="mhs ofs"><div class="ofs-head" style="--ac:${esc(r.accent)};--hue:${hueShift(r.accent)}deg"><img src="${ART[r.state.id]}" alt="" width="88" height="88"><div><h2 id="sheetTitle" class="ctl-h">${esc(r.id)}</h2><p class="ofs-tag">Paper bot · ${esc(r.famName)} · rule-based, not a person</p><p class="ofs-state is-${r.state.id}">${esc(r.state.label)} · ${esc(r.state.why)}</p></div></div>
    <div class="ofs-stats"><div><small>Today</small><b class="is-${tone(r.todayNet)}">${usd(r.todayNet)}</b><em>${r.todayN} lines</em></div><div><small>All time</small><b class="is-${tone(r.net)}">${usd(r.net)}</b><em>${r.n.toLocaleString('en-US')} lines</em></div><div><small>Win rate</small><b>${winRate == null ? '—' : `${(winRate * 100).toFixed(1)}%`}</b><em>after fees</em></div></div>
    <p class="note">Paper money, after real fees, at the recorded $2 size. Losses are shown, not hidden.</p>
    <div class="ofs-acts"><button type="button" class="btn ${r.following ? 'ghost' : ''}" data-follow-bot="${esc(r.id)}" aria-pressed="${r.following}">${r.following ? 'Following ✓' : 'Follow'}</button><button type="button" class="btn ghost" data-tabjump="ladder" data-ladder-go="${esc(r.id)}">See its ladder</button></div>
    ${ladderCardHtml(r, { open: true })}</div>`;
}
