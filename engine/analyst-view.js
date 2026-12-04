// Invest tab: money moves and the analyst view. Pure HTML; app.js binds.
import { ANALYST_NOTICE, MOVES_NOTICE } from './analyst.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const RISK = ['none', 'vlow', 'low', 'high', 'spec'];

export function investHeroHtml() {
  return `<section class="sv-hero iv-hero"><picture><source srcset="brand/invest-sm.webp" media="(max-width:600px)"><img src="brand/invest.webp" alt="" width="1280" height="720" decoding="async"></picture><div><p class="eyebrow">Invest &amp; analyze</p><h2>Make your money work, with the math shown</h2><p class="fr-sub">Common money moves ranked from safest to riskiest, a plain-English read of the markets, and paper tools to practice.</p></div></section>`;
}

export function movesHtml(moves = []) {
  if (!moves.length) return '<section class="card"><p class="note">Loading rates and prices…</p></section>';
  const cards = moves.map((m, i) => `<article class="mv-card" style="--i:${i}"><header><b>${esc(m.title)}</b><span class="mv-risk is-${RISK[m.riskK] || 'low'}">${esc(m.risk)}</span></header><p class="mv-h"><small>Time frame</small> ${esc(m.horizon)}</p><p class="mv-math"><small>The math</small>${esc(m.math)}</p><p class="mv-why">${esc(m.why)}</p><footer><a href="${esc(m.src.url)}" target="_blank" rel="noopener">${esc(m.src.name)}</a><button type="button" class="btn sm" data-mv-go="${esc(m.id)}">${esc(m.go.label)} ›</button></footer></article>`).join('');
  return `<section class="mv"><h3 class="iv-h">Money moves, safest first</h3><div class="mv-list">${cards}</div><p class="sh-note">${esc(MOVES_NOTICE)}</p></section>`;
}

export function analystHtml({ brief = [], lr = null, personal = [], hasProfile = false } = {}) {
  const cards = brief.map((b, i) => `<article class="an-card is-${b.tone}" style="--i:${i}"><p class="an-k"><span aria-hidden="true">${esc(b.icon)}</span>${esc(b.k)}</p><b class="an-head">${esc(b.head)}</b><p>${esc(b.text)}</p><small>${esc(b.src)}</small></article>`).join('');
  const lrRows = lr ? [['Stocks (S&P 500)', lr.sp500], ['10-yr Treasuries', lr.tbond], ['Gold', lr.gold], ['3-month T-bills', lr.tbill], ['Inflation', lr.cpi]].filter((r) => r[1] != null) : [];
  const max = Math.max(...lrRows.map((r) => r[1]), 0.01);
  const lrHtml = lr ? `<section class="card an-lr"><h3>Long-run context, ${lr.start}–${lr.end}</h3><p class="sv-lead">Average yearly return, compounded. ${lr.down} of ${lr.years} years were down for stocks; the worst was ${(lr.worst * 100).toFixed(0)}% in ${lr.worstYear}.</p><ol class="er-edu-l an-bars">${lrRows.map(([l, v]) => `<li><span>${esc(l)}</span><i style="--w:${Math.round((v / max) * 100)}%"><b>${(v * 100).toFixed(1)}%</b></i></li>`).join('')}</ol><p class="sh-note">Source: <a href="${esc(lr.url)}" target="_blank" rel="noopener">${esc(lr.source)}</a>. Nominal returns with dividends; history, not a forecast.</p></section>` : '';
  const mine = personal.length ? `<section class="card an-me"><h3>Your money, read plainly</h3><div class="an-me-g">${personal.map((p) => `<article class="is-${p.tone}"><b>${esc(p.head)}</b><p>${esc(p.text)}</p></article>`).join('')}</div><p class="sh-note">From the numbers you typed on this device. Nothing leaves your browser.</p></section>`
    : `<section class="card an-me"><h3>Your money, read plainly</h3><p class="sv-lead">${hasProfile ? 'Add your accounts on Home (cash, investments, debts) for a read of your own mix.' : 'Set up your roadmap and accounts on Home for a read of your own numbers.'}</p><button type="button" class="btn sm" data-go="hub">Go to Home</button></section>`;
  return `<section class="an"><h3 class="iv-h">Market brief</h3><div class="an-grid">${cards || '<p class="note">Loading prices…</p>'}</div></section>${mine}${lrHtml}<p class="mh-notice">${esc(ANALYST_NOTICE)}</p>`;
}
