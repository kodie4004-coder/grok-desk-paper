// Grok Desk 2.0 views: Home hub, Grow (rate board, Time Machine, avenues),
// Learn and the Me notice. Pure HTML builders; app.js binds them.
import { KINDS, kindOf, GOAL_SOURCES, ringSvg } from './money.js';
import { AVENUES, AVENUE_GROUPS, avenueById } from './avenues.js';
import { FIT_QUESTIONS } from './fit-quiz.js';
import { LESSONS, LESSON_XP } from './lessons.js';
import { CURVE_TERMS, SOURCES, realRate } from './rates.js';
import { futureValue, growthPath, feeDrag, behaviorGap, lumpVsDca, lumpWinShare, geoMean, assetStats, BEHAVIOR_GAP, VANGUARD_LUMP } from './timemachine.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const usd = (x, sign = false) => {
  if (!Number.isFinite(x)) return '–';
  const a = Math.abs(x);
  const s = a >= 1e7 ? `$${(a / 1e6).toFixed(1)}M` : `$${Math.round(a).toLocaleString('en-US')}`;
  return (x < 0 ? '−' : sign && x > 0 ? '+' : '') + s;
};
const pct = (x, d = 2) => (Number.isFinite(x) ? `${x.toFixed(d)}%` : '–');
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function dayLabel(iso) {
  const m = String(iso || '').match(/^(\d{4})-(\d{2})(?:-(\d{2}))?/);
  if (!m) return String(iso || '');
  return m[3] ? `${MON[Number(m[2]) - 1]} ${Number(m[3])}, ${m[1]}` : `${MON[Number(m[2]) - 1]} ${m[1]}`;
}
// Freshness for daily or monthly data: "Nov 25 · 1d" with live/recent/stale.
export function dateBadge(iso, { now = Date.now(), liveDays = 4, staleDays = 10, label = '' } = {}) {
  const t = Date.parse(String(iso || '').length === 7 ? `${iso}-01` : iso);
  if (!Number.isFinite(t)) return `<span class="fresh is-none"><i aria-hidden="true"></i><span>${esc(label || 'hand-kept')}</span></span>`;
  const days = Math.max(0, Math.floor((now - t) / 86400e3));
  const state = days <= liveDays ? 'live' : days <= staleDays ? 'recent' : 'stale';
  return `<span class="fresh is-${state}" title="${esc(label)}"><i aria-hidden="true"></i><span>${esc(dayLabel(iso).replace(/, \d{4}$/, ''))}${days ? ` · ${days}d` : ' · today'}</span></span>`;
}
const srcLink = (s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)}</a>${s.asOf ? ` <small>${esc(dayLabel(s.asOf))}</small>` : ''}`;
export const NOTICE = 'Not financial advice · educational · paper only';
export const COMPLIANCE = 'Educational and paper only; no real money moves; no keys in the app. Not financial advice. Everyone sees the same impersonal content; the "fits me" quiz maps to avenue types and lessons, never to specific securities or "buy X" calls. Every number shows its source and date; past returns are history, not forecasts. Prediction markets and memecoins carry loss-odds cards (Galaxy, Solidus).';
export const COMPLIANCE_SRC = { name: 'SEC IA-6050 (publisher\'s exclusion)', url: 'https://www.sec.gov/files/rules/other/2022/ia-6050.pdf' };

export function segHtml(items, on, attr) {
  return `<div class="seg mh-seg" role="tablist">${items.map(([id, label]) => `<button type="button" role="tab" ${attr}="${id}" class="${id === on ? 'on' : ''}" aria-selected="${id === on}">${esc(label)}</button>`).join('')}</div>`;
}

// ---- Home ------------------------------------------------------------------
export function hubHtml({ nw, accounts = [], goals = [], brief = {}, deskCard = '', callIt = '', debtTip = null }) {
  const empty = !accounts.length;
  const split = KINDS.filter((k) => nw.by[k.id]).map((k) => `<span class="mh-k mh-k-${k.id}"><i></i>${esc(k.label)} <b>${k.side === 'debt' ? '−' : ''}${usd(nw.by[k.id])}</b></span>`).join('');
  const hero = `<section class="mh-hero" aria-label="Net worth"><button type="button" class="mh-hero-btn" data-mh="accounts"><span class="mh-lbl">Net worth <i class="mh-dev">on this device</i></span><b class="mh-big ${nw.net < 0 ? 'is-dn' : ''}" data-count="${Math.round(nw.net)}" data-count-key="nw" data-big="1">${usd(nw.net)}</b>${empty ? '<span class="mh-sub">Tap to add cash, investments, crypto and debts</span>' : `<span class="mh-split">${split}</span>`}<span class="bmini-go" aria-hidden="true">›</span></button></section>`;
  const rings = `<section class="mh-goals" aria-label="Goals">${goals.map((g) => `<button type="button" class="mh-goal ${g.p.done ? 'is-done' : ''}" data-mh-goal="${esc(g.id)}">${ringSvg(g.p.pct, { color: g.p.done ? 'var(--green)' : 'var(--cyan, #38e1ff)' })}<b>${Math.round(g.p.pct * 100)}%</b><small>${esc(g.name)}</small></button>`).join('')}<button type="button" class="mh-goal mh-add" data-mh="goals"><span aria-hidden="true">＋</span><small>${goals.length ? 'Goals' : 'Add a goal'}</small></button></section>`;
  const chips = (brief.chips || []).map((c) => `<button type="button" class="mh-chip" data-mh-jump="${esc(c.jump || 'rates')}"><small>${esc(c.k)}</small><b>${esc(c.v)}</b></button>`).join('');
  const tip = debtTip ? `<p class="mh-tip">✂ Paying down <b>${esc(debtTip.name)}</b>${debtTip.rate != null ? ` at ${pct(debtTip.rate)}` : ''} beats every avenue here.</p>` : '';
  const briefCard = `<section class="card mh-brief" aria-label="Today"><h2>Today <span class="mh-date">${esc(brief.date || '')}</span></h2><div class="mh-chips">${chips || '<span class="note">Loading rates…</span>'}</div>${tip}${brief.desk ? `<p class="mh-desk">${brief.desk}</p>` : ''}</section>`;
  return `${hero}${rings}${briefCard}${callIt}${deskCard}<p class="mh-notice">${esc(NOTICE)}</p>`;
}
export function deskPnlHtml({ betsNet = null, betsToday = null, open = 0, sessionNet = null, fresh = '' }) {
  const tone = (x) => (x > 0.004 ? 'up' : x < -0.004 ? 'dn' : 'flat');
  const cell = (v, l) => `<span class="is-${tone(v ?? 0)}"><b>${v == null ? '…' : usd(v, true)}</b><small>${l}</small></span>`;
  return `<section class="bmini mh-desk-pnl"><button type="button" class="bmini-btn" data-mh-desk="home"><span class="bmini-k">Desk P&amp;L <i class="pm" title="Paper money. Not real dollars.">PAPER $</i>${fresh}</span><span class="bmini-row">${cell(betsToday, 'today')}${cell(betsNet, 'all-time')}<span><b>${open}</b><small>open</small></span>${cell(sessionNet, 'session')}</span><span class="bmini-go" aria-hidden="true">›</span></button></section>`;
}
export function accountsSheetHtml(accounts = [], nw) {
  const rows = accounts.map((a) => `<li class="mh-acct mh-k-${a.kind}"><i></i><span><b>${esc(a.name)}</b><small>${esc(kindOf(a.kind).label)}${a.rate != null ? ` · ${pct(a.rate)}${a.kind === 'debt' ? ' APR' : ''}` : ''}</small></span><em>${a.kind === 'debt' ? '−' : ''}${usd(a.balance)}</em><button type="button" class="ghost" data-mh-del="${esc(a.id)}" aria-label="Remove ${esc(a.name)}">✕</button></li>`).join('');
  return `<div class="mhs"><h2 id="sheetTitle" class="ctl-h">Accounts</h2><p class="mh-big-s">${usd(nw.net)} <small>net · ${usd(nw.assets)} assets − ${usd(nw.debts)} debts</small></p>
  <ul class="mh-accts">${rows || '<li class="note">Nothing yet. Balances you type stay in this browser only.</li>'}</ul>
  <form class="mh-form" data-mh-add><select name="kind" aria-label="Kind">${KINDS.map((k) => `<option value="${k.id}">${esc(k.label)}</option>`).join('')}</select><input name="name" placeholder="Name (e.g. Savings)" maxlength="40" aria-label="Name"><input name="balance" type="number" inputmode="decimal" min="0" step="0.01" placeholder="Balance $" aria-label="Balance" required><input name="rate" type="number" inputmode="decimal" min="0" max="99" step="0.01" placeholder="Rate % (optional)" aria-label="Rate"><button type="submit" class="btn">Add</button></form>
  <p class="sh-note">Saved on this device only. No bank or wallet links; nothing leaves the browser. Debts subtract from net worth.</p></div>`;
}
export function goalsSheetHtml(goals = []) {
  const rows = goals.map((g) => `<li class="mh-acct"><span>${ringSvg(g.p.pct, { size: 36, stroke: 5 })}</span><span><b>${esc(g.name)}</b><small>${usd(g.p.have)} of ${usd(g.p.target)} · ${esc(GOAL_SOURCES.find((s) => s.id === g.source)?.label || '')}</small></span>${g.source === 'manual' ? `<input class="mh-saved" type="number" min="0" step="1" value="${g.saved}" data-mh-saved="${esc(g.id)}" aria-label="Saved so far">` : '<em></em>'}<button type="button" class="ghost" data-mh-gdel="${esc(g.id)}" aria-label="Remove ${esc(g.name)}">✕</button></li>`).join('');
  return `<div class="mhs"><h2 id="sheetTitle" class="ctl-h">Goals</h2><ul class="mh-accts">${rows || '<li class="note">No goals yet. A common order: emergency fund, then debt free.</li>'}</ul>
  ${goals.length ? '' : '<button type="button" class="btn wide" data-mh-starter>Add starter goals</button>'}
  <form class="mh-form" data-mh-gadd><input name="name" placeholder="Goal name" maxlength="32" aria-label="Goal name" required><input name="target" type="number" min="1" step="1" placeholder="Target $" aria-label="Target" required><select name="source" aria-label="Tracks">${GOAL_SOURCES.map((s) => `<option value="${s.id}">${esc(s.label)}</option>`).join('')}</select><button type="submit" class="btn">Add</button></form>
  <p class="sh-note">Rings fill from your accounts on this device. Debt free tracks how far your debts have fallen.</p></div>`;
}

// ---- Grow: Rate board -------------------------------------------------------------
function curveSvg(curve) {
  const pts = curve?.points || [];
  if (pts.length < 2) return '';
  const lo = Math.min(...pts.map((p) => p.rate)) - 0.1, hi = Math.max(...pts.map((p) => p.rate)) + 0.1;
  const W = 320, H = 92, x = (i) => 8 + (i * (W - 16)) / (pts.length - 1), y = (r) => 8 + (H - 26) * (1 - (r - lo) / (hi - lo));
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.rate).toFixed(1)}`).join(' ');
  const show = new Set(['1M', '3M', '1Y', '2Y', '10Y', '30Y']);
  return `<svg class="mh-curve" viewBox="0 0 ${W} ${H}" role="img" aria-label="Treasury yield curve"><path d="${d} L${x(pts.length - 1)} ${H - 18} L8 ${H - 18} Z" class="mh-curve-fill"/><path d="${d}" class="mh-curve-line"/>${pts.map((p, i) => (show.has(p.term) ? `<circle cx="${x(i).toFixed(1)}" cy="${y(p.rate).toFixed(1)}" r="2.6"/><text x="${x(i).toFixed(1)}" y="${H - 5}" text-anchor="middle">${p.term}</text><text x="${x(i).toFixed(1)}" y="${(y(p.rate) - 6).toFixed(1)}" text-anchor="middle" class="v">${p.rate.toFixed(2)}</text>` : '')).join('')}</svg>`;
}
export function rateBoardHtml({ rows = [], curve = null, cpi = null, auctions = [], curated = null, yields = null, status = {}, now = Date.now(), open = '' }) {
  if (!Number.isFinite(cpi?.yoy)) cpi = null;
  const cash = rows.filter((r) => r.kind === 'cash').sort((a, b) => (b.rateHigh ?? b.rate) - (a.rateHigh ?? a.rate));
  const best = cash[0];
  const real = best && cpi ? realRate(best.rateHigh ?? best.rate, cpi.yoy) : null;
  const hero = `<section class="mh-hero mh-rate-hero"><span class="mh-lbl">Best safe cash rate</span><b class="mh-big">${best ? pct(best.rateHigh ?? best.rate) : '…'}</b><span class="mh-sub">${best ? `${esc(best.name)}${real != null ? ` · <b>${pct(real)}</b> after ${pct(cpi.yoy, 1)} inflation` : ''}` : status.live === 'error' ? 'Live rates did not load. Hand-kept rates below.' : 'Loading live rates…'}</span></section>`;
  const row = (r) => {
    const key = `rate:${r.id}`;
    const isOpen = open === key;
    const badge = r.live ? dateBadge(r.asOf, { now, liveDays: r.kind === 'cash' && r.id === 'ibond' ? 190 : 4, staleDays: r.id === 'ibond' ? 200 : 10, label: r.source }) : dateBadge(r.asOf, { now, liveDays: 7, staleDays: 31, label: 'Hand-kept' });
    return `<li class="mh-rate ${isOpen ? 'is-open' : ''} mh-rk-${r.kind}"><button type="button" class="mh-rate-btn" data-mh-open="${esc(key)}" aria-expanded="${isOpen}"><span class="mh-rate-n"><b>${esc(r.name)}</b>${badge}${r.live ? '' : '<i class="mh-hk">hand-kept</i>'}</span><em>${pct(r.rate)}${r.rateHigh ? `–${pct(r.rateHigh)}` : ''}</em></button>${isOpen ? `<div class="mh-rate-d"><p>${esc(r.risk || '')}${r.unit ? ` · ${esc(r.unit)}` : ''}</p><p class="mh-src">${srcLink({ name: r.source, url: r.url, asOf: r.asOf })}</p></div>` : ''}</li>`;
  };
  const crypto = rows.filter((r) => r.kind !== 'cash');
  const stables = (yields?.stables || []).slice(0, 6);
  const aave = rows.find((r) => r.id === 'aa70268e-4b52-42bf-a116-608b370f9501');
  const t3 = rows.find((r) => r.id === 't3m');
  const teach = aave && t3 ? `<section class="card mh-teach"><b>${t3.rate > aave.rate ? 'A T-bill pays more than DeFi lending right now' : 'DeFi lending pays more than a T-bill, for more risk'}</b><p>3-month T-bill ${pct(t3.rate)} (government-backed, state-tax-free) vs USDC on Aave ${pct(aave.rate)} (smart-contract risk, no FDIC).</p></section>` : '';
  const card = curated?.rows?.find((r) => r.kind === 'debt');
  const debt = card ? `<section class="card mh-teach is-debt"><b>Card debt costs ${pct(card.rate)} APR</b><p>Paying it off beats every rate on this board. ${srcLink({ name: card.source, url: card.url, asOf: card.asOf })}</p></section>` : '';
  const curveCard = curve ? `<details class="card fold mh-fold" data-fold="mh-curve"><summary>Treasury yield curve<span>${dateBadge(curve.date, { now, label: SOURCES.curve.name })}</span></summary><div class="fold-body">${curveSvg(curve)}<p class="mh-src">${srcLink({ name: SOURCES.curve.name, url: SOURCES.curve.url, asOf: curve.date })}</p>${auctions.length ? `<p class="note">Latest bill auctions: ${auctions.slice(0, 5).map((a) => `${esc(a.term)} ${pct(a.rate, 3)} <small>(${esc(dayLabel(a.auctioned))})</small>`).join(' · ')}</p><p class="mh-src">${srcLink({ name: SOURCES.auctions.name, url: SOURCES.auctions.url })}</p>` : ''}</div></details>` : '';
  const cpiCard = cpi ? `<section class="mh-cpi"><span>Inflation (CPI-U, year over year)</span><b>${pct(cpi.yoy, 1)}</b>${dateBadge(cpi.month, { now, liveDays: 45, staleDays: 75, label: SOURCES.cpi.name })}<a href="${SOURCES.cpi.url}" target="_blank" rel="noopener" class="mh-src">BLS · ${esc(cpi.label)}</a></section>` : '';
  const stableList = stables.length ? `<details class="card fold mh-fold" data-fold="mh-stables"><summary>Largest stablecoin pools<span>${dateBadge(String(yields.fetchedAt).slice(0, 10), { now, label: 'DefiLlama, trimmed by the runner' })}</span></summary><div class="fold-body"><ul class="mh-mini">${stables.map((s) => `<li><span>${esc(s.symbol)} <small>${esc(s.project)} · ${esc(s.chain)} · TVL ${usd(s.tvlUsd)}</small></span><b>${pct(s.apy)}</b></li>`).join('')}</ul><p class="note">${esc(yields.note || '')}</p><p class="mh-src">${srcLink({ name: SOURCES.llama.name, url: SOURCES.llama.url })}</p></div></details>` : '';
  return `${hero}${cpiCard}<h2 class="sec">Where cash sits</h2><ul class="mh-rates">${cash.map(row).join('')}</ul>${teach}${debt}<h2 class="sec">Crypto yields <small class="mh-warn">price and contract risk</small></h2><ul class="mh-rates">${crypto.map(row).join('') || '<li class="note">Crypto yields load from the runner snapshot.</li>'}</ul>${stableList}${curveCard}<p class="mh-notice">Quotes, not advice. Rates change daily. ${curated ? `Hand-kept rows checked ${esc(dayLabel(curated.asOf))}.` : ''}</p>`;
}

// ---- Grow: Time Machine ------------------------------------------------------------
export const TM_MODES = Object.freeze([['grow', 'Compound'], ['lump', 'Lump vs DCA'], ['fees', 'Fee drag'], ['gap', 'Behavior gap']]);
export const TM_ASSETS = Object.freeze([['sp500', 'S&P 500'], ['baa', 'Baa bonds'], ['tbond', '10-yr Treasury'], ['tbill', 'T-bills'], ['gold', 'Gold'], ['realestate', 'Home prices']]);
export const TM_DEFAULT = Object.freeze({ mode: 'grow', asset: 'sp500', start: 0, monthly: 200, years: 30, from: 2000, amount: 10000, spread: 3, fee: 1, gap: 1.2 });
const slider = (k, label, v, min, max, step, fmt) => `<label class="tm-sl"><span>${esc(label)} <b data-tm-v="${k}">${fmt(v)}</b></span><input type="range" min="${min}" max="${max}" step="${step}" value="${v}" data-tm="${k}" aria-label="${esc(label)}"></label>`;
const yrs = (v) => `${v} yrs`;
export function tmControlsHtml(p, doc) {
  const assetSel = `<div class="tm-assets">${TM_ASSETS.map(([id, l]) => `<button type="button" data-tm-asset="${id}" class="${p.asset === id ? 'on' : ''}">${esc(l)}</button>`).join('')}</div>`;
  if (p.mode === 'grow') return assetSel + slider('monthly', 'Monthly', p.monthly, 0, 2000, 25, (v) => usd(Number(v))) + slider('start', 'Starting', p.start, 0, 50000, 500, (v) => usd(Number(v))) + slider('years', 'Years', p.years, 1, 50, 1, yrs);
  if (p.mode === 'lump') return assetSel + slider('from', 'Start year', p.from, doc.start, doc.end - 9, 1, String) + slider('spread', 'Spread over', p.spread, 2, 5, 1, yrs) + slider('amount', 'Amount', p.amount, 1000, 100000, 1000, (v) => usd(Number(v)));
  if (p.mode === 'fees') return slider('fee', 'Your fee', p.fee, 0, 2, 0.05, (v) => `${Number(v).toFixed(2)}%`) + slider('amount', 'Amount', p.amount, 1000, 100000, 1000, (v) => usd(Number(v))) + slider('years', 'Years', p.years, 1, 50, 1, yrs);
  return slider('gap', 'Gap', p.gap, 0, 3, 0.1, (v) => `${Number(v).toFixed(1)} pts`) + slider('amount', 'Amount', p.amount, 1000, 100000, 1000, (v) => usd(Number(v))) + slider('years', 'Years', p.years, 1, 50, 1, yrs);
}
function sparkSvg(series, cls = '') {
  const all = series.flatMap((s) => s.pts.map((p) => p.value));
  if (!all.length) return '';
  const max = Math.max(...all, 1), n = Math.max(...series.map((s) => s.pts.length)) - 1 || 1;
  const W = 320, H = 110;
  return `<svg class="tm-spark ${cls}" viewBox="0 0 ${W} ${H}" aria-hidden="true">${series.map((s) => `<path class="${s.cls}" d="${s.pts.map((p, i) => `${i ? 'L' : 'M'}${(4 + (i * (W - 8)) / n).toFixed(1)} ${(H - 4 - (p.value / max) * (H - 12)).toFixed(1)}`).join(' ')}"/>`).join('')}</svg>`;
}
export function tmOutHtml(p, doc) {
  const assetLabel = TM_ASSETS.find(([id]) => id === p.asset)?.[1] || p.asset;
  const src = `<p class="mh-src"><a href="${esc(doc.url)}" target="_blank" rel="noopener">Damodaran, NYU Stern</a> <small>yearly returns ${doc.start}-${doc.end}, retrieved ${esc(dayLabel(doc.retrieved))}</small> · history, not a forecast</p>`;
  if (p.mode === 'grow') {
    const rate = geoMean(doc, p.asset);
    const st = assetStats(doc, p.asset);
    const r = futureValue({ start: p.start, monthly: p.monthly, years: p.years, rate });
    const path = growthPath({ start: p.start, monthly: p.monthly, years: p.years, rate });
    return `<div class="tm-big"><small>After ${p.years} years at ${assetLabel}'s ${pct(rate * 100)}/yr</small><b>${usd(r.value)}</b><span>${usd(r.paidIn)} put in · <em class="is-up">${usd(r.growth, true)}</em> growth</span></div>${sparkSvg([{ cls: 'tm-paid', pts: path.map((x) => ({ value: x.paidIn })) }, { cls: 'tm-val', pts: path }])}<p class="tm-note">${assetLabel} 1928-2025: ${pct(st.sd * 100, 1)} yearly swing, worst year ${pct(st.worst * 100, 1)} (${st.worstYear}), negative in ${Math.round(st.negShare * 100)}% of years. Monthly compounding, deposits at month end.</p>${src}`;
  }
  if (p.mode === 'lump') {
    const from = Math.min(p.from, doc.end - 9);
    const r = lumpVsDca(doc, p.asset, from, 10, p.amount, p.spread);
    const share = lumpWinShare(doc, p.asset, 10, p.spread);
    if (!r) return src;
    return `<div class="tm-big"><small>${usd(p.amount)} into ${assetLabel} in ${from}, after 10 years</small><b class="${r.lumpWins ? '' : 'is-cy'}">${r.lumpWins ? 'Lump sum' : 'DCA'} wins by ${usd(Math.abs(r.diff))}</b><span>Lump ${usd(r.lump)} · DCA over ${p.spread} yrs ${usd(r.dca)}</span></div><div class="tm-bar"><i style="width:${Math.round((share.share || 0) * 100)}%"></i></div><p class="tm-note">Across all ${share.n} start years since ${doc.start}, the lump sum won <b>${Math.round((share.share || 0) * 100)}%</b> of the time (cash waiting earns T-bills). Vanguard found lump sum beat a 3-month plan ${Math.round(VANGUARD_LUMP.share * 100)}% of the time; DCA from each paycheck is still how most people invest.</p><p class="mh-src"><a href="${VANGUARD_LUMP.url}" target="_blank" rel="noopener">Vanguard</a></p>${src}`;
  }
  if (p.mode === 'fees') {
    const fees = [0.0003, 0.0025, p.fee / 100];
    const rows = feeDrag({ amount: p.amount, years: p.years, gross: 0.07, fees });
    const mine = rows[2];
    return `<div class="tm-big"><small>${usd(p.amount)} at 7% gross for ${p.years} years, ${pct(p.fee)} fee</small><b>${usd(mine.value)}</b><span><em class="is-dn">${usd(-mine.lost)}</em> lost to fees</span></div><ul class="tm-rows">${rows.map((r) => `<li><span>${pct(r.fee * 100)} fee</span><i style="width:${Math.round((r.value / rows[0].value) * 100)}%"></i><b>${usd(r.value)}</b></li>`).join('')}</ul><p class="tm-note">7% is an illustration rate, not a forecast. The fee comes off every year's return.</p>`;
  }
  const g = behaviorGap({ amount: p.amount, years: p.years, fund: BEHAVIOR_GAP.fund, gap: p.gap / 100 });
  return `<div class="tm-big"><small>${usd(p.amount)} for ${p.years} years: fund ${pct(BEHAVIOR_GAP.fund * 100, 1)} vs investor ${pct((BEHAVIOR_GAP.fund - p.gap / 100) * 100, 1)}</small><b class="is-dn">${usd(-g.lost)}</b><span>Held ${usd(g.fundValue)} · timed ${usd(g.investorValue)}</span></div>${sparkSvg([{ cls: 'tm-paid', pts: Array.from({ length: p.years + 1 }, (_, y) => ({ value: p.amount * (1 + BEHAVIOR_GAP.fund - p.gap / 100) ** y })) }, { cls: 'tm-val', pts: Array.from({ length: p.years + 1 }, (_, y) => ({ value: p.amount * (1 + BEHAVIOR_GAP.fund) ** y })) }])}<p class="tm-note">The average fund dollar earned 7.0%/yr vs funds' 8.2% over 10 years to 2024: buying after gains and selling after drops.</p><p class="mh-src"><a href="${BEHAVIOR_GAP.url}" target="_blank" rel="noopener">${esc(BEHAVIOR_GAP.source)}</a></p>`;
}
export function timeMachineHtml(p, doc) {
  if (!doc) return '<div class="skel-wrap" aria-busy="true"><div class="skel-hero"></div></div>';
  return `<section class="card tm" aria-label="Time Machine">${segHtml(TM_MODES, p.mode, 'data-tm-mode')}<div id="tmOut" class="tm-out">${tmOutHtml(p, doc)}</div><div class="tm-ctl">${tmControlsHtml(p, doc)}</div></section>`;
}

// ---- Grow: Avenue explorer -------------------------------------------------------------
const dots = (n) => `<span class="av-risk" aria-label="Risk ${n} of 5">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;
export function avenueCardHtml(a, open) {
  return `<article class="av ${a.lottery ? 'is-lottery' : ''} ${open ? 'is-open' : ''}" data-av="${a.id}"><button type="button" class="av-btn" data-mh-open="av:${a.id}" aria-expanded="${!!open}"><span class="av-ic" aria-hidden="true">${a.icon}</span><span class="av-n"><b>${esc(a.name)}</b><small>${esc(a.group)}${a.lottery ? ' · <i class="av-lot">lottery money</i>' : ''}</small></span><em>${esc(a.ret)}</em>${dots(a.risk)}</button>${open ? `<div class="av-d"><p class="av-how">${esc(a.how)}</p><p class="note">${esc(a.retNote)}</p><dl><div><dt>Risk</dt><dd>${a.risk}/5 <small>our read</small></dd></div><div><dt>Liquidity</dt><dd>${esc(a.liquidity)}</dd></div><div><dt>Effort</dt><dd>${esc(a.effort)}</dd></div><div><dt>Minimum</dt><dd>${esc(a.min)}</dd></div></dl><p class="av-odds"><b>Beginner odds</b> ${esc(a.odds)}</p><p class="av-lose"><b>How beginners lose</b> ${esc(a.lose)}</p><p class="mh-src">${a.sources.map(srcLink).join(' · ')}</p></div>` : ''}</article>`;
}
export function avenuesHtml({ group = 'all', open = '' } = {}) {
  const list = AVENUES.filter((a) => group === 'all' || a.group === group);
  return `<button type="button" class="mh-quiz-cta" data-mh="fit"><span aria-hidden="true">?</span><b>Which avenue fits me</b><small>7 taps · types, never picks</small></button><div class="chips mh-groups">${['all', ...AVENUE_GROUPS].map((g) => `<button type="button" class="chip ${g === group ? 'on' : ''}" data-av-group="${esc(g)}">${g === 'all' ? 'All' : esc(g)}</button>`).join('')}</div><section class="av-grid">${list.map((a) => avenueCardHtml(a, open === `av:${a.id}`)).join('')}</section><p class="mh-notice">Returns are history from the cited source and window, not forecasts. Risk is our read of the cited data.</p>`;
}
export function fitSheetHtml(ans = {}, result = null) {
  const qi = FIT_QUESTIONS.findIndex((q) => ans[q.id] == null);
  if (qi >= 0) {
    const q = FIT_QUESTIONS[qi];
    return `<div class="mhs fit"><h2 id="sheetTitle" class="ctl-h">Which avenue fits me</h2><div class="fit-prog"><i style="width:${Math.round((qi / FIT_QUESTIONS.length) * 100)}%"></i></div><p class="fit-q">${esc(q.q)}</p><div class="fit-a">${q.a.map(([v, l]) => `<button type="button" class="btn" data-fit="${q.id}:${v}">${esc(l)}</button>`).join('')}</div>${qi ? '<button type="button" class="ghost" data-fit-back>Back</button>' : ''}<p class="sh-note">Same rules for everyone. Answers stay on this device.</p></div>`;
  }
  const steps = (result?.steps || []).map((s, i) => `<li><span class="fit-n">${i + 1}</span><span><b>${esc(s.type)}</b><small>${esc(s.why)}</small><span class="fit-av">${s.avenues.map((id) => `<button type="button" class="chip" data-fit-av="${id}">${esc(avenueById(id)?.name || id)}</button>`).join('')}<button type="button" class="chip is-learn" data-fit-lesson="${s.lesson}">Lesson</button></span></span></li>`).join('');
  const lot = result?.lottery ? `<div class="fit-lot"><b>Lottery money</b><small>${esc(result.lottery.cap)}. ${esc(result.lottery.why)}</small></div>` : '';
  return `<div class="mhs fit"><h2 id="sheetTitle" class="ctl-h">Your order of moves</h2><ol class="fit-steps">${steps}</ol>${lot}<button type="button" class="ghost" data-fit-reset>Start over</button><p class="sh-note">Investment types and lessons only, never a specific security or a buy call. Educational, not financial advice.</p></div>`;
}

// ---- Learn --------------------------------------------------------------------------
export function learnHtml({ progress, streak, xp = 0, level = 1 }) {
  const next = progress.next;
  const head = `<section class="mh-hero mh-learn-hero"><span class="mh-lbl">Lessons</span><b class="mh-big">${progress.done}<small>/${progress.total}</small></b><div class="fit-prog"><i style="width:${Math.round((progress.done / progress.total) * 100)}%"></i></div><span class="mh-split"><span class="mh-k"><b>${streak?.days || 0}</b>-day streak</span><span class="mh-k"><b>${xp}</b> XP · level ${level}</span>${streak?.learnedToday ? '<span class="mh-k is-up">✓ today</span>' : ''}</span></section>`;
  const cta = next ? `<button type="button" class="mh-quiz-cta" data-lesson="${next.id}"><span aria-hidden="true">${next.icon}</span><b>Next: ${esc(next.title)}</b><small>1 min · +${LESSON_XP} XP</small></button>` : '<p class="mh-tip">All lessons done. Retake any to keep the streak alive.</p>';
  const list = `<ol class="ls-list">${LESSONS.map((l, i) => `<li><button type="button" class="ls ${progress.doneIds.has(l.id) ? 'is-done' : ''}" data-lesson="${l.id}"><span class="ls-ic" aria-hidden="true">${progress.doneIds.has(l.id) ? '✓' : l.icon}</span><span><b>${esc(l.title)}</b><small>${i + 1} · ${progress.doneIds.has(l.id) ? 'done' : `+${LESSON_XP} XP`}</small></span></button></li>`).join('')}</ol>`;
  return `${head}${cta}${list}<p class="mh-notice">Lessons count toward the same streak as Call it. ${esc(NOTICE)}</p>`;
}
export function lessonSheetHtml(lesson, { picked = null, right = null } = {}) {
  const answered = picked != null;
  return `<div class="mhs ls-sheet"><h2 id="sheetTitle" class="ctl-h">${lesson.icon} ${esc(lesson.title)}</h2><ul class="ls-pts">${lesson.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul><p class="fit-q">${esc(lesson.q)}</p><div class="fit-a">${lesson.options.map((o, i) => `<button type="button" class="btn ${answered && i === lesson.answer ? 'is-right' : ''} ${answered && i === picked && !right ? 'is-wrong' : ''}" data-ls-pick="${i}" ${answered && right ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>${answered ? `<p class="ls-res ${right ? 'is-up' : 'is-dn'}">${right ? 'Right.' : 'Not quite. Try again.'}</p>` : ''}<p class="mh-src">${srcLink(lesson.source)}</p></div>`;
}

// ---- Me ---------------------------------------------------------------------------------
export function meTopHtml({ alertsOn = 0, buyIn = '', mode = 'PAPER' } = {}) {
  return `<section class="mh-me-notice" role="note"><b>${esc(NOTICE)}</b><p>${esc(COMPLIANCE)}</p><p class="mh-src"><a href="${COMPLIANCE_SRC.url}" target="_blank" rel="noopener">${esc(COMPLIANCE_SRC.name)}</a></p></section><section class="more-grid mh-me-tiles"><button type="button" class="tile" data-mh-me="controls" style="--ac:#3dff9a;--i:0"><span class="tile-ic" aria-hidden="true">⚖</span><b>Buy-ins &amp; limits</b><small>Paper sizes, caps, kill switch</small>${buyIn ? `<em class="tile-val">${esc(buyIn)}</em>` : ''}</button><button type="button" class="tile" data-mh-me="alerts" style="--ac:#ffc94d;--i:1"><span class="tile-ic" aria-hidden="true">🔔</span><b>Alerts</b><small>Rules and inbox</small>${alertsOn ? `<em class="tile-val">${alertsOn} on</em>` : ''}</button><button type="button" class="tile" data-mh-me="live" style="--ac:#ff6bd5;--i:2"><span class="tile-ic" aria-hidden="true">◉</span><b>Live readiness</b><small>${esc(mode)} · live off</small></button><button type="button" class="tile" data-mh-me="desk" style="--ac:#38e1ff;--i:3"><span class="tile-ic" aria-hidden="true">◈</span><b>Desk tools</b><small>Agents, log, scoreboard</small></button></section>`;
}
export { CURVE_TERMS };
