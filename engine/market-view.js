// Today's picks (Invest tab): market pulse, stock ideas with a watchlist star, and a plain caution state.
import { DISCLAIMER, etLabel, macroWhen, macroPast, isStale, isCautious, fmtPct, pctDir, isWatched, yahooUrl, briefAgeHours } from './market.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ext = (url, text, cls = 'mb-link') => `<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(text)} <span aria-hidden="true">↗</span></a>`;
const arrow = (d) => (d === 'up' ? '▲' : d === 'dn' ? '▼' : '');
const chg = (p) => { const d = pctDir(p); return p == null ? '' : `<span class="mb-chg ${d}"><span aria-hidden="true">${arrow(d)}</span> ${esc(fmtPct(p))}</span>`; };

export function ageText(brief, now) {
  const h = briefAgeHours(brief, now);
  if (h < 1) return 'updated just now';
  if (h < 36) return `updated ${Math.round(h)}h ago`;
  return `updated ${Math.round(h / 24)}d ago`;
}

function pulseHtml(brief) {
  if (!brief.pulse.length) return '';
  return `<section class="mb-sec" aria-label="Market pulse"><h3 class="mb-h3">Market pulse</h3>
    <div class="mb-pulse">${brief.pulse.map((p) => `<div class="mb-tile" data-mb-pulse="${esc(p.id)}">
      <span class="mb-tl">${esc(p.label)}</span>
      <span class="mb-tv">${esc(p.value)}</span>${chg(p.changePct)}
      ${p.note ? `<span class="mb-tn">${esc(p.note)}</span>` : ''}
      <span class="mb-tf">${esc(p.asOf)}${p.source ? ` · <a class="mb-link sm" href="${esc(p.source.url)}" target="_blank" rel="noopener noreferrer" aria-label="Source for ${esc(p.label)}: ${esc(p.source.name)}">Source <span aria-hidden="true">↗</span></a>` : ''}</span></div>`).join('')}</div></section>`;
}

function macroHtml(brief, now) {
  if (!brief.macro.length) return '';
  return `<section class="mb-sec" aria-label="Key events"><h3 class="mb-h3">Key events</h3>
    <ul class="mb-macro">${brief.macro.map((m) => {
      const when = macroWhen(m.date, now); const today = when === 'Today'; const past = macroPast(m.date, now);
      return `<li class="${today ? 'today' : past ? 'past' : ''}"><span class="mb-mw"><b>${esc(when)}</b>${m.time ? `<small>${esc(m.time)}</small>` : ''}</span>
        <span class="mb-mt"><b>${esc(m.title)}${m.url ? ` <a class="mb-src-i" href="${esc(m.url)}" target="_blank" rel="noopener noreferrer" aria-label="Source: ${esc(m.title)}">↗</a>` : ''}</b>${m.note ? `<small>${esc(m.note)}</small>` : ''}</span></li>`;
    }).join('')}</ul></section>`;
}

function starBtn(ticker, name, on) {
  return `<button type="button" class="mb-star${on ? ' on' : ''}" data-mb-watch="${esc(ticker)}" data-mb-name="${esc(name)}" aria-pressed="${on}" aria-label="${on ? `Remove ${esc(ticker)} from` : `Save ${esc(ticker)} to`} your watchlist"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 17l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" fill="${on ? 'currentColor' : 'none'}"/></svg></button>`;
}

export function ideaHtml(i, on) {
  return `<article class="card mb-idea" data-mb-idea="${esc(i.ticker)}">
    <div class="mb-ih"><div class="mb-id"><b class="mb-tk">${esc(i.ticker)}</b><span class="mb-nm">${esc(i.name)}</span></div>${starBtn(i.ticker, i.name, on)}</div>
    <div class="mb-im"><span class="mb-badge ${esc(i.kind)}">${esc(i.badge)}</span>${i.price ? `<span class="mb-px">${esc(i.price)}</span>` : ''}${chg(i.changePct)}${i.asOf ? `<span class="mb-asof-s">${esc(i.asOf)}</span>` : ''}</div>
    <p class="mb-why"><span class="mb-k">Why watch</span>${esc(i.thesis)}</p>
    ${i.setup ? `<p class="mb-row"><span class="mb-k">Setup</span>${esc(i.setup)}</p>` : ''}
    ${i.risk ? `<p class="mb-row risk"><span class="mb-k">Main risk</span>${esc(i.risk)}</p>` : ''}
    <div class="mb-if">${ext(i.url, `Research ${i.ticker} on Yahoo Finance`, 'mb-link pri')}${i.sources.map((s) => ext(s.url, s.name, 'mb-link sm')).join('')}</div>
  </article>`;
}

function savedOnlyRow(w) {
  return `<article class="card mb-idea saved-only" data-mb-idea="${esc(w.t)}">
    <div class="mb-ih"><div class="mb-id"><b class="mb-tk">${esc(w.t)}</b><span class="mb-nm">${esc(w.n || 'Saved stock')}</span></div>${starBtn(w.t, w.n, true)}</div>
    <p class="note">Not in today's brief. Still on your watchlist.</p>
    <div class="mb-if">${ext(yahooUrl(w.t), `Research ${w.t} on Yahoo Finance`, 'mb-link pri')}</div></article>`;
}

function ideasHtml(brief, watch, only) {
  const saved = watch.length;
  const seg = `<div class="seg mb-seg" role="group" aria-label="Show"><button type="button" data-mb-only="0" class="${only ? '' : 'on'}" aria-pressed="${!only}">Today's ideas (${brief.ideas.length})</button><button type="button" data-mb-only="1" class="${only ? 'on' : ''}" aria-pressed="${only}">Saved (${saved})</button></div>`;
  let body;
  if (only) {
    const byT = new Map(brief.ideas.map((i) => [i.ticker, i]));
    body = saved
      ? watch.map((w) => (byT.has(w.t) ? ideaHtml(byT.get(w.t), true) : savedOnlyRow(w))).join('')
      : `<div class="card mb-empty" data-mb-empty="saved"><b>Nothing saved yet</b><p class="note">Tap the star on an idea to keep it here. Your watchlist stays on this device.</p></div>`;
  } else if (!brief.ideas.length) {
    body = `<div class="card mb-empty" data-mb-empty="ideas"><b>No clean setups today</b><p class="note">Nothing in today's feed met the bar. Sitting out is a valid choice. Check back after the next update.</p></div>`;
  } else body = brief.ideas.map((i) => ideaHtml(i, isWatched(watch, i.ticker))).join('');
  return `<section class="mb-sec" aria-label="Today's stock ideas"><div class="mb-sech"><h3 class="mb-h3">Stocks to research</h3></div>${seg}<div class="mb-ideas">${body}</div></section>`;
}

function moreHtml(brief) {
  if (!brief.more.length) return '';
  return `<section class="mb-sec" aria-label="More in the market"><h3 class="mb-h3">More in the market</h3>${brief.more.map((m) => `<article class="card mb-more" data-mb-more="${esc(m.id)}">
    <h4>${esc(m.title)}</h4><p>${esc(m.body)}</p>
    <div class="mb-if">${m.tickers.map((t) => `<span class="chip">${esc(t)}</span>`).join('')}${m.url ? ext(m.url, 'Research on Yahoo Finance', 'mb-link sm') : ''}</div></article>`).join('')}</section>`;
}

function footHtml(brief) {
  const src = brief.sources.length ? `<details class="mb-src"><summary>Where this comes from</summary><ul>${brief.sources.map((s) => `<li>${ext(s.url, s.name, 'mb-link sm')}</li>`).join('')}</ul><p class="note">Prices and levels are from the sources above as of the time shown. Check live prices before you act on anything.</p></details>` : '';
  return `${src}<p class="mb-disc" data-mb-disclaimer>${esc(DISCLAIMER)}</p>`;
}

export function marketHtml({ brief, status = 'ready', watch = [], only = false, now = Date.now() } = {}) {
  const head = (sub) => `<header class="mb-head"><p class="mb-eyebrow">Today's picks</p><h2 class="mb-title">Market and stock ideas</h2>${sub ? `<p class="mb-asof">${sub}</p>` : ''}</header>`;
  if (!brief) {
    return `<section class="mb" aria-label="Today's market and stock ideas">${head('')}${status === 'loading'
      ? `<div class="card mb-empty" role="status" data-mb-state="loading"><b>Loading today's picks…</b><p class="note">One moment.</p></div>`
      : `<div class="card mb-empty" role="status" data-mb-state="error"><b>Today's picks could not load</b><p class="note">Check your connection and try again. Once it loads, the last brief stays available offline.</p><button type="button" class="btn" data-mb-retry>Try again</button></div>`}
      <p class="mb-disc" data-mb-disclaimer>${esc(DISCLAIMER)}</p></section>`;
  }
  const stale = isStale(brief, now);
  const sub = `${stale ? 'Last update' : 'As of'} ${esc(etLabel(Date.parse(brief.asOf)))} <span class="mb-age">· ${esc(ageText(brief, now))}</span>${brief.session ? ` · market data from ${esc(brief.session)}` : ''}`;
  const caution = isCautious(brief);
  const banner = caution ? `<div class="mb-caution" role="status" data-mb-caution><span class="mb-caution-i" aria-hidden="true">!</span><div><b>${esc(brief.mood.headline || (brief.ideas.length ? 'Choppy market: take it slow' : 'No clean setups today'))}</b>${brief.mood.note ? `<p>${esc(brief.mood.note)}</p>` : ''}</div></div>` : '';
  const staleBox = stale ? `<div class="mb-stale" role="status" data-mb-stale><b>This brief is out of date.</b> It is refreshed on weekday mornings and has not updated since ${esc(etLabel(Date.parse(brief.asOf)))}. Treat every number as old.</div>` : '';
  const offline = status === 'offline' ? `<p class="note mb-off" data-mb-offline>Showing the last saved brief. You may be offline.</p>` : '';
  return `<section class="mb" aria-label="Today's market and stock ideas">${head(sub)}${staleBox}${offline}${banner}${pulseHtml(brief)}${macroHtml(brief, now)}${ideasHtml(brief, watch, only)}${moreHtml(brief)}${footHtml(brief)}</section>`;
}

// Small card for Money moves: one line, links into the full view.
export function marketEntryHtml(brief) {
  if (!brief) return `<button type="button" class="card mb-entry" data-grow-seg="today"><span class="mb-ent-t"><b>Today's market and stock ideas</b><small>Market pulse, 3 to 5 stocks to research, your watchlist</small></span><span class="mb-ent-go" aria-hidden="true">›</span></button>`;
  const sp = brief.pulse.find((p) => p.id === 'sp500');
  const bits = [sp && sp.changePct != null ? `S&P 500 ${fmtPct(sp.changePct)}` : '', brief.ideas.length ? `${brief.ideas.length} ideas to research` : 'no clean setups today'].filter(Boolean);
  return `<button type="button" class="card mb-entry${isCautious(brief) ? ' caution' : ''}" data-grow-seg="today" data-mb-entry><span class="mb-ent-t"><b>Today's market and stock ideas</b><small>${esc(bits.join(' · '))}${isCautious(brief) ? ' · choppy' : ''}</small></span><span class="mb-ent-go" aria-hidden="true">›</span></button>`;
}
