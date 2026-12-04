// Freedom roadmap views: the Home hero, next move, money-move ladder, the
// net-worth path chart and the profile sheet. Pure HTML; app.js binds.
import { FREEDOM_NOTICE, FI_MULTIPLE } from './freedom.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const usd = (n) => (n < 0 ? '−' : '') + '$' + Math.round(Math.abs(n)).toLocaleString('en-US');
const short = (n) => { const a = Math.abs(n); const s = a >= 1e6 ? `${(a / 1e6).toFixed(a >= 1e7 ? 0 : 2)}M` : a >= 1e3 ? `${Math.round(a / 1e3)}K` : String(Math.round(a)); return (n < 0 ? '−$' : '$') + s; };
const yrs = (y) => (y == null ? '60+ years' : y < 1 ? `${Math.max(1, Math.round(y * 12))} months` : `${y < 10 ? y.toFixed(1) : Math.round(y)} years`);
const srcLink = (s) => (s ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)}</a>` : '');

export function pathSvg(path = [], fi = 0, { w = 420, h = 190 } = {}) {
  if (!path.length) return '';
  const maxV = Math.max(fi * 1.08, ...path.map((p) => p.v), 1);
  const n = path.length - 1 || 1;
  const x = (i) => (i / n) * (w - 8) + 4;
  const y = (v) => h - 22 - (v / maxV) * (h - 34);
  const d = path.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join('');
  const area = `${d}L${x(n).toFixed(1)},${h - 22}L${x(0).toFixed(1)},${h - 22}Z`;
  const cross = path.findIndex((p) => p.v >= fi);
  const fiY = y(fi).toFixed(1);
  const ticks = [0, Math.round(n / 2), n].map((i) => `<text x="${x(i).toFixed(1)}" y="${h - 6}" text-anchor="${i === 0 ? 'start' : i === n ? 'end' : 'middle'}">${i === 0 ? 'Now' : `+${path[i].y}y`}</text>`).join('');
  return `<svg class="fr-chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="Projected net worth path toward your FI number"><defs><linearGradient id="frg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#3dff9a" stop-opacity=".35"/><stop offset="1" stop-color="#3dff9a" stop-opacity="0"/></linearGradient></defs>
<line x1="4" x2="${w - 4}" y1="${fiY}" y2="${fiY}" class="fr-fi-line"/><text x="${w - 6}" y="${Number(fiY) - 6}" text-anchor="end" class="fr-fi-t">FI ${short(fi)}</text>
<path d="${area}" fill="url(#frg)"/><path d="${d}" class="fr-line" pathLength="1"/>${cross > 0 ? `<circle cx="${x(cross).toFixed(1)}" cy="${fiY}" r="6" class="fr-dot"/>` : ''}${ticks}</svg>`;
}

function ring(p, size = 132) {
  const r = (size - 14) / 2, c = 2 * Math.PI * r;
  return `<svg class="fr-ring" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true"><defs><linearGradient id="frr" x1="0" x2="1"><stop offset="0" stop-color="#3dff9a"/><stop offset="1" stop-color="#38e1ff"/></linearGradient></defs><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="#ffffff12" stroke-width="12"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="url(#frr)" stroke-width="12" stroke-linecap="round" stroke-dasharray="${(c * Math.max(0.01, p)).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 ${size / 2} ${size / 2})" class="fr-ring-arc"/></svg>`;
}

export function freedomHeroHtml(plan, { reduced = false } = {}) {
  const art = `<picture><source srcset="brand/freedom-sm.webp" media="(max-width:600px)"><img class="fr-art" src="brand/freedom.webp" alt="" width="1280" height="720" decoding="async" fetchpriority="high"></picture>`;
  if (!plan.ready) {
    return `<section class="fr-hero is-setup" aria-label="Freedom roadmap">${art}<div class="fr-hero-t"><p class="eyebrow">Your freedom roadmap</p><h2>Find your way to financial freedom</h2><p class="fr-sub">Two numbers, take-home pay and spending, give you an FI number, a savings rate, a path and your next best money move.</p><div class="fr-cta"><button type="button" class="btn pri" data-fr="setup">Build my roadmap</button><button type="button" class="btn" data-fr="example">Try example numbers</button></div><p class="fr-priv">Stays on this device. No bank links.</p></div></section>`;
  }
  const p = plan.profile;
  const pct = Math.round(plan.progress * 100);
  const rate = Math.round(plan.savingsRate * 100);
  return `<section class="fr-hero" aria-label="Freedom roadmap">${art}<div class="fr-hero-t">
<p class="eyebrow">Your freedom roadmap${plan.example ? ' <i class="fr-ex">Example numbers</i>' : ''}</p>
<div class="fr-hero-row"><div class="fr-ringbox">${ring(plan.progress)}<span><b>${pct}%</b><small>to FI</small></span></div>
<dl class="fr-stats"><div><dt>FI number</dt><dd>${short(plan.fi)}</dd><small>${FI_MULTIPLE}× yearly spending</small></div><div><dt>Time to FI</dt><dd>${plan.monthlySave <= 0 ? '—' : yrs(plan.years)}</dd><small>${plan.fiAge ? `around age ${Math.round(plan.fiAge)}` : 'at 5% after inflation'}</small></div><div><dt>Savings rate</dt><dd class="${rate >= 20 ? 'g' : rate < 0 ? 'r' : ''}">${rate}%</dd><small>${usd(plan.monthlySave)}/mo</small></div></dl></div>
<div class="fr-cta"><button type="button" class="btn sm" data-fr="setup">Edit numbers</button>${plan.example ? '<button type="button" class="btn sm" data-fr="clear">Clear example</button>' : ''}</div></div></section>`;
}

export function nextMoveHtml(m) {
  if (!m.next) return `<section class="card fr-next is-done"><p class="eyebrow">Next best money move</p><h3>Every rung on the ladder is checked</h3><p class="fr-why">Keep the savings rate up and let time do the work.</p></section>`;
  const n = m.next;
  const i = m.moves.indexOf(n) + 1;
  return `<section class="card fr-next" aria-label="Next best money move"><p class="eyebrow">Next best money move · step ${i} of ${m.moves.length}</p><h3>${esc(n.title)}</h3><p class="fr-why">${esc(n.why)}</p>${n.progress > 0 && n.progress < 1 ? `<div class="fr-bar"><i style="width:${Math.round(n.progress * 100)}%"></i></div>` : ''}<div class="fr-next-row"><button type="button" class="btn pri" data-fr-go="${esc(n.id)}">${n.go.tab === 'learn' ? 'Learn how' : 'Plan it'} ›</button><small>Source: ${srcLink(n.src)}</small></div></section>`;
}

export function ladderHtml(m) {
  const rows = m.moves.map((x, i) => `<li class="fr-step ${x.done ? 'is-done' : m.next === x ? 'is-now' : ''} ${x.skip ? 'is-skip' : ''}" style="--i:${i}"><button type="button" data-fr-go="${esc(x.id)}"><i>${x.done ? '✓' : i + 1}</i><span><b>${esc(x.title)}</b><small>${x.done ? (x.skip ? 'Not offered' : 'Done') : m.next === x ? 'Do this next' : 'Later'}</small></span>${!x.done && x.progress > 0 ? `<em>${Math.round(x.progress * 100)}%</em>` : ''}</button></li>`).join('');
  return `<section class="card fr-ladder" aria-label="Money move ladder"><h3>Money-move ladder <small>${m.doneCount}/${m.moves.length}</small></h3><ol>${rows}</ol><p class="sh-note">Order follows common CFPB and SEC guidance. Your situation may differ.</p></section>`;
}

export function pathCardHtml(plan) {
  if (!plan.ready) return '';
  const spread = plan.spread.map((s) => `<span><small>${Math.round(s.r * 100)}% return</small><b>${plan.monthlySave <= 0 ? '—' : yrs(s.years)}</b></span>`).join('');
  return `<section class="card fr-path" aria-label="Net worth path"><h3>Net-worth path</h3>${pathSvg(plan.path, plan.fi)}<div class="fr-spread">${spread}</div><p class="sh-note">${esc(FREEDOM_NOTICE)}</p></section>`;
}

export function quickNavHtml(items = []) {
  return `<section class="fr-quick" aria-label="Explore">${items.map(([go, img, t, s], i) => `<button type="button" class="fr-q" data-go="${esc(go)}" style="--i:${i}"><img src="${esc(img)}" alt="" width="480" height="270" loading="lazy" decoding="async"><span><b>${esc(t)}</b><small>${esc(s)}</small></span></button>`).join('')}</section>`;
}

export function profileSheetHtml(p = {}) {
  const v = (x) => (x == null || p.example ? '' : esc(x));
  return `<div class="mhs fr-sheet"><h2 id="sheetTitle" class="ctl-h">Your numbers</h2><p class="sh-note">Monthly, after tax. Rough is fine. Saved on this device only.</p>
<form data-fr-form class="fr-form">
<label>Take-home pay / month<input name="takeHome" type="number" inputmode="decimal" min="0" step="1" required value="${v(p.takeHome)}" placeholder="4200"></label>
<label>Spending / month<input name="spend" type="number" inputmode="decimal" min="0" step="1" required value="${v(p.spend)}" placeholder="3400"></label>
<label>Age <small>(optional)</small><input name="age" type="number" inputmode="numeric" min="14" max="100" value="${v(p.age)}" placeholder="30"></label>
<fieldset><legend>Does your job offer a 401(k) match?</legend>${['yes', 'no', 'unsure'].map((k) => `<label class="fr-radio"><input type="radio" name="match" value="${k}" ${(!p.example && p.match === k) || (k === 'unsure' && (p.example || !p.match)) ? 'checked' : ''}>${k === 'unsure' ? 'Not sure' : k[0].toUpperCase() + k.slice(1)}</label>`).join('')}</fieldset>
<label>Match up to (% of pay)<input name="matchPct" type="number" min="0" max="25" step="0.5" value="${v(p.matchPct)}" placeholder="4"></label>
<label>You contribute (% of pay)<input name="retirePct" type="number" min="0" max="100" step="0.5" value="${v(p.retirePct)}" placeholder="0"></label>
<button type="submit" class="btn pri wide">Save roadmap</button></form>
<p class="sh-note">Add cash, investments and debts under Accounts on Home so the roadmap can track progress.</p></div>`;
}
