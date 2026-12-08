// Savings challenges view: streak, XP, a Duolingo-style path per challenge,
// a catalog to start new ones and a custom goal form. Pure HTML; app.js binds.
import { CATALOG, CH_NOTICE, findChallenge, progressOf, summary, totalOf, MILESTONES } from './challenges.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const usd = (n) => '$' + Math.round(n).toLocaleString('en-US');
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export function chHeroHtml(sum) {
  const stat = (ic, v, l, cls = '') => `<div class="ch-stat ${cls}"><span aria-hidden="true">${ic}</span><b>${v}</b><small>${l}</small></div>`;
  return `<section class="sv-hero ch-hero"><picture><source srcset="brand/challenges-sm.webp" media="(max-width:600px)"><img src="brand/challenges.webp" alt="" width="1280" height="716" decoding="async"></picture><div><p class="eyebrow">Savings challenges</p><h2>Small wins, every day</h2><p class="fr-sub">Pick a challenge, check in when you move the money, and keep your streak alive.</p>
<div class="ch-stats">${stat('🔥', sum.streak, sum.streak === 1 ? 'day streak' : 'day streak', sum.streak ? 'is-hot' : '')}${stat('⚡', sum.xp, `XP · level ${sum.level}`)}${stat('💰', usd(sum.saved), 'checked in')}${stat('❄️', sum.freezes, sum.freezes === 1 ? 'streak freeze' : 'streak freezes')}</div></div></section>`;
}

export function todayHtml(sum, runs) {
  if (!sum.rows.length) return `<section class="card ch-today is-empty"><b>Start your first challenge</b><p>Pick one below. Most people start with <b>$5 a day</b> or the <b>52-week challenge</b>.</p></section>`;
  if (!sum.open.length) return `<section class="card ch-today is-done"><span class="ch-today-ic" aria-hidden="true">🏆</span><div><b>Every challenge finished</b><p>Start another below, or set your own goal.</p></div></section>`;
  const top = sum.open[0]; const run = runs[top.id];
  const amt = top.c.amount ? top.c.amount(top.next, run) : null;
  if (sum.checkedToday) return `<section class="card ch-today is-done"><span class="ch-today-ic" aria-hidden="true">🔥</span><div><b>Done for today</b><p>${sum.streak}-day streak. Come back tomorrow to keep it going${sum.freezes ? `. You have ${sum.freezes} streak freeze${sum.freezes > 1 ? 's' : ''} if life happens` : ''}.</p></div></section>`;
  return `<section class="card ch-today"><div><p class="eyebrow">Today</p><b>${esc(top.c.title)}: ${esc(cap(top.c.unit))} ${top.next + 1}</b><p>${amt != null ? `Move <b>${usd(amt)}</b> to savings, then check in.` : 'Do it, then log what you kept.'}${sum.streak ? ` Keeps your ${sum.streak}-day streak.` : ' Starts your streak.'}</p></div><button type="button" class="btn pri" data-ch-go="${esc(top.id)}">${amt != null ? `I moved ${usd(amt)}` : 'Check in'}</button></section>`;
}

// A short window of the path: two done, the current node, then what is next,
// with a chest wherever a milestone falls.
function pathHtml(id, run, p) {
  const cur = p.next ?? p.steps - 1;
  const from = Math.max(0, Math.min(cur - 2, p.steps - 7)); const to = Math.min(p.steps, from + 7);
  const chestAt = new Set(MILESTONES.map((m) => Math.ceil(m * p.steps) - 1));
  const nodes = [];
  for (let i = from; i < to; i++) {
    const done = run.done.includes(i); const isCur = i === p.next;
    const amt = p.c.amount ? p.c.amount(i, run) : null;
    const label = `${cap(p.c.unit)} ${i + 1}${amt != null ? `, ${usd(amt)}` : ''}${done ? ', done' : ''}`;
    nodes.push(`<li class="ch-node ${done ? 'is-done' : ''} ${isCur ? 'is-cur' : ''} ${chestAt.has(i) ? 'is-chest' : ''}" style="--k:${i % 4}"><button type="button" data-ch-step="${esc(id)}:${i}" aria-label="${esc(label)}" ${!done && !isCur ? 'aria-disabled="true"' : ''}>${done ? '✓' : chestAt.has(i) ? '🎁' : isCur ? (amt != null ? usd(amt) : '★') : i + 1}</button>${isCur ? `<span class="ch-node-tip">${amt != null ? `Move ${usd(amt)}` : 'Check in'}</span>` : ''}</li>`);
  }
  return `<ol class="ch-path" aria-label="${esc(p.c.title)} path">${nodes.join('')}</ol>`;
}

function ring(pct) {
  const r = 22, c = 2 * Math.PI * r;
  return `<svg class="ch-ring" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="${r}" class="ch-ring-bg"/><circle cx="26" cy="26" r="${r}" class="ch-ring-fg" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${(c * (1 - pct)).toFixed(1)}"/></svg>`;
}

export function activeHtml(store, logFor = null) {
  const ids = Object.keys(store.active);
  if (!ids.length) return '';
  const cards = ids.map((id) => {
    const run = store.active[id]; const p = progressOf(id, run); if (!p) return '';
    const log = logFor === id && !p.c.amount && p.next != null ? `<form class="ch-log" data-ch-log="${esc(id)}"><label>What did you keep this ${esc(p.c.unit)}? <span>$<input name="v" type="number" min="0" step="1" inputmode="decimal" placeholder="0" aria-label="Dollars kept"></span></label><button class="btn pri sm" type="submit">Check in</button><button class="btn sm" type="button" data-ch-logcancel>Not yet</button></form>` : '';
    const all = `<details class="ch-all"><summary>All ${p.steps} ${esc(p.c.unit)}s</summary><div class="sv-cells ${p.steps > 20 ? 'is-dense' : ''}">${Array.from({ length: p.steps }, (_, i) => `<button type="button" class="sv-cell ${run.done.includes(i) ? 'on' : ''}" data-ch-step="${esc(id)}:${i}" data-ch-any aria-pressed="${run.done.includes(i)}" aria-label="${esc(p.c.unit)} ${i + 1}">${p.c.id === 'week52' || p.c.id === 'week52r' ? (p.c.amount(i, run)) : ''}</button>`).join('')}</div><p class="sh-note">Tap any square to check it in or undo it.</p></details>`;
    return `<article class="card ch-card ${p.done ? 'is-done' : ''}"><header>${ring(p.pct)}<span class="ch-ic" aria-hidden="true">${p.c.icon}</span><div><b>${esc(p.c.title)}</b><small>${p.n}/${p.steps} ${esc(p.c.unit)}s · ${usd(p.saved)}${p.total ? ` of ${usd(p.total)}` : ' kept'}</small></div><button type="button" class="ch-quit" data-ch-quit="${esc(id)}" aria-label="Stop ${esc(p.c.title)}">✕</button></header>${p.done ? `<p class="ch-won">🏆 Finished. ${usd(p.saved)} saved, one habit built.</p>` : pathHtml(id, run, p)}${log}${all}</article>`;
  }).join('');
  return `<h3 class="cx-h3">Your challenges</h3><section class="ch-list">${cards}</section>`;
}

export function catalogHtml(store) {
  const avail = CATALOG.filter((c) => !store.active[c.id]);
  const cards = avail.map((c, i) => {
    const total = totalOf(c, { seed: 1, per: 0 });
    return `<article class="ch-pick" style="--i:${i}"><span class="ch-ic" aria-hidden="true">${c.icon}</span><div><b>${esc(c.title)}</b><small>${esc(c.blurb)}</small><em>${c.steps} ${esc(c.unit)}s${total ? ` · ${usd(total)}` : ''} · ${esc(c.tag)}</em></div>${c.needsPer ? `<form class="ch-per" data-ch-startper="${c.id}"><span>$<input name="per" type="number" min="1" step="1" inputmode="decimal" placeholder="50" aria-label="Dollars per paycheck" required></span><button class="btn sm" type="submit">Start</button></form>` : `<button type="button" class="btn sm" data-ch-start="${c.id}">Start</button>`}</article>`;
  }).join('');
  const custom = `<form class="card ch-custom" data-ch-custom><b>Set your own goal</b><p>Pick a target and a pace. We split it into even steps.</p><div class="ch-custom-row"><label>Goal<input name="name" maxlength="40" placeholder="Car repair fund" required></label><label>Target ($)<input name="target" type="number" min="10" step="1" inputmode="decimal" placeholder="1000" required></label></div><div class="ch-custom-row"><label>Steps<input name="steps" type="number" min="2" max="365" step="1" value="12" required></label><label>Every<select name="unit"><option value="week">week</option><option value="day">day</option><option value="paycheck">paycheck</option></select></label></div><button class="btn pri" type="submit">Start my goal</button></form>`;
  return `<h3 class="cx-h3">Start a challenge</h3><section class="ch-catalog">${cards}</section>${custom}`;
}

export function challengesPageHtml(store, { logFor = null, today } = {}) {
  const sum = summary(store, today);
  return { hero: chHeroHtml(sum), body: `${todayHtml(sum, store.active)}${activeHtml(store, logFor)}${catalogHtml(store)}<p class="sh-note ch-note">${esc(CH_NOTICE)} Totals add up the amounts in each challenge; your bank shows what really moved.</p>` };
}

// Full-screen celebration (milestone or finish). Motion is CSS-only and off
// under reduced motion; the numbers carry the moment either way.
export function celebrateHtml(ev, p) {
  const big = ev.kind === 'complete';
  return `<div class="ch-cele ${big ? 'is-big' : ''}" role="dialog" aria-modal="true" aria-labelledby="chCeleT"><div class="ch-cele-fx" aria-hidden="true">${Array.from({ length: 24 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</div><div class="ch-cele-card"><span class="ch-cele-ic" aria-hidden="true">${big ? '🏆' : '🎁'}</span><p class="eyebrow">${big ? 'Challenge complete' : `${Math.round(ev.pct * 100)}% milestone`}</p><h2 id="chCeleT">${big ? esc(p.c.title) : `${usd(p.saved)} saved so far`}</h2><p>${big ? `${usd(p.saved)} checked in over ${p.steps} ${esc(p.c.unit)}s. That habit is yours now.` : `${p.n} of ${p.steps} ${esc(p.c.unit)}s done in ${esc(p.c.title)}.`}</p><p class="ch-cele-xp">+${ev.xp} XP</p><button type="button" class="btn pri wide" data-ch-celeok>${big ? 'Pick the next one' : 'Keep going'}</button></div></div>`;
}
export { findChallenge };
