// Grow > Portfolios views. Pure HTML builders; app.js binds them. Every number
// comes from data/portfolio-prices.json through engine/portfolio.js.
import { TICKERS, tickerInfo, valuePortfolio, valuePath, feeNote, seriesFor } from './portfolio.js';
import { usd, dayLabel, dateBadge } from './money-views.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// Cents under $1,000, whole dollars above (shared house style).
export const money = (x, sign = false) => {
  if (!Number.isFinite(x)) return '–';
  if (Math.abs(x) >= 1000) return usd(x, sign);
  const s = `$${Math.abs(x).toFixed(2)}`;
  return (x < 0 ? '−' : sign && x > 0 ? '+' : '') + s;
};
export const spct = (x) => (Number.isFinite(x) ? `${x > 0 ? '+' : x < 0 ? '−' : ''}${Math.abs(x * 100).toFixed(2)}%` : '–');
const tone = (x) => (x > 0.00005 ? 'up' : x < -0.00005 ? 'dn' : 'flat');
export const PF_COLORS = Object.freeze(['#3dff9a', '#38e1ff', '#b98cff', '#ffc94d', '#ff8fb1', '#9ec5ff', '#7dffd6', '#ffa36b', '#d0f05a', '#c7a6ff', '#6be0ff', '#ff6b7d']);
export const PAST = 'Past performance is not a promise. Paper money only.';
const PAPER_PILL = '<span class="pf-pill" title="Fake money. Not a real account.">Practice · paper</span>';

export function pfSparkSvg(path, cls = '') {
  if (path.length < 2) return '';
  const vals = path.map((p) => p.value);
  const lo = Math.min(...vals), hi = Math.max(...vals), span = hi - lo || 1;
  const W = 320, H = 72, n = path.length - 1;
  const pts = path.map((p, i) => [(2 + (i * (W - 4)) / n).toFixed(1), (H - 4 - ((p.value - lo) / span) * (H - 10)).toFixed(1)]);
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ');
  const base = H - 4 - ((path[0].value - lo) / span) * (H - 10);
  return `<svg class="spark pf-spark is-${cls}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><line class="spark-zero" x1="0" x2="${W}" y1="${base.toFixed(1)}" y2="${base.toFixed(1)}"/><path class="spark-area" d="${line} L${W - 2} ${H} L2 ${H} Z"/><path class="spark-line" d="${line}"/></svg>`;
}

export function allocBarHtml(rows) {
  if (!rows.length) return '';
  return `<div class="pf-alloc" role="img" aria-label="Allocation: ${rows.map((r) => `${esc(r.t)} ${Math.round(r.weight * 100)}%`).join(', ')}">${rows.map((r, i) => `<i style="width:${(r.weight * 100).toFixed(2)}%;background:${PF_COLORS[i % PF_COLORS.length]}"></i>`).join('')}</div>`;
}

export function portfolioCardHtml(p, doc, now = Date.now()) {
  const v = valuePortfolio(p, doc);
  const path = valuePath(p, doc, v);
  const t = v.priced ? tone(v.ret) : 'flat';
  const mini = v.rows.map((r, i) => `<li><i style="background:${PF_COLORS[i % PF_COLORS.length]}"></i><b>${esc(r.t)}</b><small>${Math.round(r.weight * 100)}%</small><span>${money(r.value)}</span><em class="is-${tone(r.ret)}">${spct(r.ret)}</em></li>`).join('')
    + v.missing.map((m) => `<li class="is-miss"><i></i><b>${esc(m.t)}</b><small>${money(m.amount)}</small><span>No price data</span><em>–</em></li>`).join('');
  const hero = v.priced
    ? `<b class="pf-big ${t === 'dn' ? 'is-dn' : ''}">${money(v.value)}</b><span class="pf-chg is-${t}">${money(v.change, true)} · ${spct(v.ret)} <small>since ${esc(dayLabel(v.rows.map((r) => r.buy.d).sort()[0]))}</small></span>`
    : `<b class="pf-big pf-none">No price data</b><span class="pf-chg is-flat">${esc(v.missing.map((m) => m.t).join(', '))}: not in the daily price file</span>`;
  return `<section class="card pf-card" data-pf-card="${esc(p.id)}"><button type="button" class="pf-btn" data-pf-open="${esc(p.id)}" aria-label="${esc(p.name)} details"><span class="pf-top"><span class="pf-name">${esc(p.name)}</span>${PAPER_PILL}${v.asOf ? dateBadge(v.asOf, { now, label: 'Latest daily close in the file' }) : ''}</span>${hero}${pfSparkSvg(path, t)}${allocBarHtml(v.rows)}<ul class="pf-rows">${mini}</ul><span class="bmini-go" aria-hidden="true">›</span></button></section>`;
}

export function portfoliosHtml({ list = [], doc = null, now = Date.now(), failed = false } = {}) {
  if (!doc && !failed) return '<div class="skel-wrap" aria-busy="true"><div class="skel-hero"></div></div>';
  const head = `<div class="pf-head">${PAPER_PILL}<span class="pf-head-t">Real daily closes · fake money</span><button type="button" class="btn pf-new" data-pf-new>＋ New</button></div>`;
  if (!doc) return `${head}<section class="card pf-empty"><p>The daily price file did not load, so nothing can be valued right now. No prices are guessed.</p></section>`;
  if (!list.length) return `${head}<section class="card pf-empty"><div class="pf-empty-art" aria-hidden="true">◔</div><p>Build a practice portfolio from real ETFs and stocks and watch it move on real closing prices.</p><button type="button" class="btn" data-pf-new>Build a practice portfolio</button></section><p class="mh-notice">${esc(PAST)}</p>`;
  const tot = list.map((p) => valuePortfolio(p, doc)).filter((v) => v.priced);
  const sum = tot.reduce((a, v) => ({ cost: a.cost + v.cost, value: a.value + v.value }), { cost: 0, value: 0 });
  const totLine = list.length > 1 && sum.cost > 0 ? `<p class="pf-total">All ${list.length} practice portfolios: <b>${money(sum.value)}</b> <em class="is-${tone(sum.value / sum.cost - 1)}">${spct(sum.value / sum.cost - 1)}</em></p>` : '';
  return `${head}${totLine}<div class="pf-grid">${list.map((p) => portfolioCardHtml(p, doc, now)).join('')}</div><p class="mh-notice">${esc(PAST)} Price return; dividends not included.</p>`;
}

export function portfolioSheetHtml(p, doc) {
  const v = valuePortfolio(p, doc);
  const fee = feeNote(v);
  const rows = v.rows.map((r, i) => {
    const info = tickerInfo(r.t);
    return `<li class="pf-d"><i style="background:${PF_COLORS[i % PF_COLORS.length]}"></i><span><b>${esc(r.t)}</b> <small>${esc(info?.name || '')}</small><small>Bought ${money(r.amount)} at the ${esc(dayLabel(r.buy.d))} close ${money(r.buy.c)} = ${r.shares.toFixed(4)} paper shares</small><small>Latest close ${money(r.last.c)} on ${esc(dayLabel(r.last.d))}${info?.er != null ? ` · expense ratio ${info.er}%` : ''}</small><small class="pf-srcl">Source: <a href="${esc(doc.tickers[r.t].url || '')}" target="_blank" rel="noopener">${esc(r.source)}</a> · as of ${esc(dayLabel(r.asOf))}${doc.tickers[r.t].kept ? ' · last good copy kept' : ''}</small></span><em class="is-${tone(r.ret)}">${money(r.value)}<small>${spct(r.ret)}</small></em></li>`;
  }).join('');
  const miss = v.missing.map((m) => `<li class="pf-d is-miss"><i></i><span><b>${esc(m.t)}</b><small>${money(m.amount)} paper buy-in · ${esc(m.why)}. It is not counted.</small></span><em>–</em></li>`).join('');
  const feeLine = fee ? `<p class="sh-note">Fund fees: about <b>${money(fee.yearly)}</b> a year on the current value (blended ${fee.blended.toFixed(2)}%). ETF closes already have this taken out, so it is not subtracted again. Expense ratios are hand-kept from issuer pages.</p>` : '';
  return `<div class="mhs pfs"><h2 id="sheetTitle" class="ctl-h">${esc(p.name)} ${PAPER_PILL}</h2>
  <p class="mh-big-s">${v.priced ? `${money(v.value)} <small>${money(v.cost)} paper buy-in · ${money(v.change, true)} (${spct(v.ret)}) · as of ${esc(dayLabel(v.asOf))} close</small>` : 'No price data'}</p>
  <ul class="pf-ds">${rows}${miss}</ul>${feeLine}
  <p class="sh-note">How it is figured: each holding buys at the first daily close on or after ${esc(dayLabel(p.buyDate))}, and is marked at its latest close. Price return only; dividends and taxes are not included. ${esc(PAST)}</p>
  <p class="sh-note">Price file updated ${esc(String(doc.generatedAt || '').slice(0, 16).replace('T', ' '))} UTC by the daily runner. Saved on this device only.</p>
  <div class="pf-acts"><button type="button" class="ghost pf-del" data-pf-del="${esc(p.id)}">Delete practice portfolio</button></div></div>`;
}

// Builder. `draft` = { name, total, buyDate, picks: [{ t, w }] }.
export function builderSheetHtml(draft, doc, err = '') {
  const first = doc ? Object.values(doc.tickers).map((e) => e.d[0]).sort().pop() : '';
  const last = doc ? Object.values(doc.tickers).map((e) => e.asOf).sort().pop() : '';
  const on = new Set(draft.picks.map((p) => p.t));
  const chips = TICKERS.map((x) => `<button type="button" class="chip pf-chip ${on.has(x.t) ? 'on' : ''}" data-pf-pick="${x.t}" aria-pressed="${on.has(x.t)}" title="${esc(x.name)}">${x.t}</button>`).join('');
  const sumW = draft.picks.reduce((a, p) => a + (Number(p.w) || 0), 0);
  const picks = draft.picks.map((p) => `<li><b>${esc(p.t)}</b><small>${doc && seriesFor(doc, p.t).length ? esc(tickerInfo(p.t)?.name || 'In the price file') : 'Not in the daily price file: it will show "No price data"'}</small><label><input type="number" inputmode="decimal" min="0" max="100" step="1" value="${esc(p.w)}" data-pf-w="${esc(p.t)}" aria-label="${esc(p.t)} weight percent">%</label><button type="button" class="ghost" data-pf-unpick="${esc(p.t)}" aria-label="Remove ${esc(p.t)}">✕</button></li>`).join('');
  return `<div class="mhs pfs"><h2 id="sheetTitle" class="ctl-h">New practice portfolio ${PAPER_PILL}</h2>
  <form class="mh-form pf-form" data-pf-form>
  <input name="name" maxlength="40" placeholder="Name (e.g. Three-fund)" value="${esc(draft.name)}" aria-label="Name">
  <input name="total" type="number" inputmode="decimal" min="1" step="0.01" placeholder="Paper buy-in $" value="${esc(draft.total)}" aria-label="Paper buy-in amount" required>
  <label class="pf-date">Buy date<input name="buyDate" type="date" value="${esc(draft.buyDate)}" min="${esc(first)}" max="${esc(last)}" required></label>
  <div class="pf-chips">${chips}</div>
  <div class="pf-own"><input name="own" maxlength="10" placeholder="Other ticker" aria-label="Type a ticker" autocapitalize="characters"><button type="button" class="btn ghost-btn" data-pf-own>Add</button></div>
  <ul class="pf-picks">${picks || '<li class="note">Tap tickers above. Weights start equal.</li>'}</ul>
  ${draft.picks.length ? `<p class="sh-note">Weights add to ${Math.round(sumW)}%${Math.round(sumW) !== 100 ? ' (they are scaled to 100%)' : ''}.</p>` : ''}
  ${err ? `<p class="pf-err">${esc(err)}</p>` : ''}
  <button type="submit" class="btn">Start paper portfolio</button></form>
  <p class="sh-note">Fake money. Prices are real daily closes from ${esc(dayLabel(first))} to ${esc(dayLabel(last))}. Saved on this device only; no broker, no orders. ${esc(PAST)}</p></div>`;
}
