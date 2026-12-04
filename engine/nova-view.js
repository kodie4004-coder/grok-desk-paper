// Nova's screens: pure HTML strings, tested in node. Big numbers, short text,
// details behind taps. Every card says what changes before anything does.
import { ringSvg } from './money.js';
import { money, MANAGER_NAME } from './manager.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const LIVE_READINESS_URL = 'https://github.com/kodie4004-coder/grok-desk-paper/blob/main/docs/LIVE_READINESS.md';
export const MOODS = Object.freeze({ idle: 'nova/nova.webp', think: 'nova/nova-think.webp', happy: 'nova/nova-happy.webp', caution: 'nova/nova-caution.webp' });
const face = (mood, size = 36) => `<img class="nv-face" src="${MOODS[mood] || MOODS.idle}" width="${size}" height="${size}" alt="" decoding="async">`;

export const SUGGESTIONS = Object.freeze([
  'Plan for today', 'What career fits me', 'Build my resume', 'How am I doing', 'Save $3,000 for an emergency fund', 'Budget $400 a month for groceries',
  'Build a three-fund portfolio with $1,000', 'Alert me when BTC is above 100k', 'Weekly check-in Sunday 6pm',
  'What if I invest $200 a month for 30 years', 'Explain break-even', 'Draft a bet',
]);

export function greeting(now = Date.now()) {
  const h = new Date(now).getHours();
  return h < 5 ? 'Up late' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

export function novaHeroHtml({ net = null, sub = '', now = Date.now(), reduced = false } = {}) {
  const media = reduced
    ? `<img class="nv-still" src="nova/nova.webp" width="168" height="168" alt="">`
    : `<video class="nv-vid" data-nv-vid autoplay muted loop playsinline preload="auto" poster="nova/nova-poster.webp" width="168" height="168" aria-hidden="true"><source src="nova/nova-idle.webm" type="video/webm"><source src="nova/nova-idle.mp4" type="video/mp4"></video>`;
  return `<section class="nv-hero" aria-label="${MANAGER_NAME}">
    <div class="nv-av" aria-hidden="true"><span class="nv-halo"></span>${media}</div>
    <div class="nv-hi"><p class="nv-k">${esc(MANAGER_NAME)} · your money manager</p>
      <h2 id="novaTitle">${esc(greeting(now))}</h2>
      ${net != null ? `<p class="nv-big ${net < 0 ? 'r' : ''}">${esc(money(net))}</p><p class="nv-sub">${esc(sub || 'Net worth, from the balances you entered')}</p>` : `<p class="nv-big nv-big-s">Let's set you up</p><p class="nv-sub">${esc(sub || 'Tell me a goal, a budget or a plan. I show you the change first.')}</p>`}
    </div></section>`;
}

const btn = (label, attr, cls = '') => `<button type="button" class="btn ${cls}" ${attr}>${esc(label)}</button>`;

function itemHtml(i) {
  return `<li class="nv-it ${i.tone ? `t-${esc(i.tone)}` : ''}"><span class="nv-ic" aria-hidden="true">${esc(i.icon)}</span><div><b>${esc(i.title)}</b><p>${esc(i.body)}</p></div>${i.cmd ? `<button type="button" class="nv-do" data-nv-cmd="${esc(i.cmd)}" aria-label="${esc(i.cmd)}">›</button>` : ''}</li>`;
}

export function briefHtml(items = []) {
  if (!items.length) return `<div class="nv-card">${face('think')}<p>Nothing to plan yet. Data is still loading.</p></div>`;
  return `<article class="nv-card nv-brief"><header>${face('idle')}<h3>Plan for today</h3><span class="nv-tag">${items.length} items · real data</span></header><ul class="nv-list">${items.map(itemHtml).join('')}</ul><p class="nv-foot">Built from your balances, goals and the desk's own records. When something is missing, it says so.</p></article>`;
}

function visualHtml(p) {
  if (p.ring) return `<div class="nv-ring">${ringSvg(p.ring.pct, { size: 76, stroke: 8, color: p.ring.tone === 'r' ? 'var(--r)' : p.ring.tone === 'y' ? 'var(--y)' : 'var(--g)' })}<b>${Math.round((p.ring.pct || 0) * 100)}%</b></div>`;
  if (p.alloc) return `<div class="nv-alloc" role="img" aria-label="Allocation">${p.alloc.map((a, i) => `<i style="flex:${Math.max(0.01, a.w)};--c:var(--pf${i % 6})" title="${esc(a.t)}"></i>`).join('')}</div>`;
  if (p.hero) return `<p class="nv-hero-n">${esc(p.hero)}</p>`;
  return '';
}

// A change preview. state: 'pending' | 'done' | 'cancelled' | 'undone'.
export function previewHtml(id, p, state = 'pending') {
  const done = state === 'done';
  const tags = { pending: 'Preview · nothing changed yet', done: 'Done · saved on this device', cancelled: 'Cancelled · nothing changed', undone: 'Undone · put back' };
  const actions = state === 'pending'
    ? `${btn('Cancel', `data-nv-cancel="${id}"`)}${btn(p.nav && !p.ops.length ? 'Open' : 'Confirm', `data-nv-confirm="${id}"`, 'pri')}`
    : done ? `${p.ops.length ? btn('Undo', `data-nv-undo="${id}"`) : ''}${p.exportSettings ? btn('Export settings.json', 'data-nv-export') : ''}${p.ics ? btn('Add to calendar', 'data-nv-ics') : ''}` : '';
  return `<article class="nv-card nv-prev is-${state} ${esc(p.tone || '')}" data-nv-card="${id}"><header>${face(done ? 'happy' : 'idle')}<h3>${esc(p.title)}</h3><span class="nv-tag">${esc(tags[state])}</span>${p.via === 'model' ? '<span class="nv-tag nv-ai" title="Understood by the AI model, checked by the app">AI</span>' : ''}</header>
    <div class="nv-prev-b">${visualHtml(p)}<ul class="nv-lines">${(p.lines || []).map((l) => `<li>${esc(l)}</li>`).join('')}</ul></div>
    ${p.note ? `<p class="nv-foot">${esc(p.note)}</p>` : ''}${actions ? `<div class="nv-act">${actions}</div>` : ''}</article>`;
}

export function blockedHtml(p) {
  return `<article class="nv-card nv-block" role="alert"><header>${face('caution')}<h3>${esc(p.title)}</h3><span class="nv-tag">Paper only</span></header><p>${esc(p.lines[0])}</p><a class="btn" href="${LIVE_READINESS_URL}" target="_blank" rel="noopener">Read LIVE_READINESS</a></article>`;
}
export function careerChatHtml(e) {
  const usd = (n) => '$' + Math.round(n).toLocaleString('en-US');
  return `<article class="nv-card nv-career"><header>${face('idle')}<h3>${esc(e.title)}</h3><span class="nv-tag">on this device</span></header><p>${esc(e.text)}</p>${(e.top || []).length ? `<ul class="nv-list">${e.top.map((m) => `<li class="nv-it"><span class="nv-ic" aria-hidden="true">${m.score}</span><div><b>${esc(m.title)}</b><p>${usd(m.pay)} median pay (BLS) · ${m.growth > 0 ? '+' : ''}${m.growth}% by 2035</p></div></li>`).join('')}</ul>` : ''}<div class="nv-acts">${(e.actions || []).map(([id, label], i) => `<button type="button" class="btn ${i ? '' : 'pri'} sm" data-nv-rs="${esc(id)}">${esc(label)}</button>`).join('')}</div>${e.top?.length ? '<p class="nv-foot">Fit is a keyword match with O*NET job profiles, not a prediction. Educational, not career advice.</p>' : ''}</article>`;
}
export function needHtml(text) {
  return `<article class="nv-card nv-need">${face('think')}<p>${esc(text)}</p></article>`;
}
export function explainHtml(e) {
  return `<article class="nv-card nv-exp"><header>${face('idle')}<h3>${esc(e.title)}</h3></header><p class="nv-hero-n">${esc(e.value)}</p><p>${esc(e.how)}</p>${e.source ? `<p class="nv-src"><span>Source</span> ${esc(e.source)}</p>` : ''}</article>`;
}
export function summaryHtml(s) {
  const goals = s.goals.length ? `<div class="nv-rings">${s.goals.slice(0, 6).map((g) => `<figure>${ringSvg(g.pct, { size: 58, stroke: 7, color: g.done ? 'var(--y)' : 'var(--g)' })}<figcaption><b>${Math.round(g.pct * 100)}%</b>${esc(g.name)}</figcaption></figure>`).join('')}</div>` : '<p class="nv-mut">No goals yet.</p>';
  const budgets = s.budgets.length ? `<ul class="nv-bars">${s.budgets.map((b) => `<li><span>${esc(b.cat)}</span><i class="${b.over ? 'r' : b.pct > 0.8 ? 'y' : ''}"><em style="width:${Math.min(100, Math.round(b.pct * 100))}%"></em></i><b>${esc(money(b.spent))} / ${esc(money(b.monthly))}</b></li>`).join('')}</ul>` : '';
  return `<article class="nv-card nv-sum"><header>${face('happy')}<h3>Where you stand</h3><span class="nv-tag">on this device</span></header>
    <p class="nv-hero-n ${s.net != null && s.net < 0 ? 'r' : ''}">${s.net != null ? esc(money(s.net)) : 'No accounts yet'}</p>
    ${s.net != null ? `<p class="nv-mut">${esc(money(s.assets))} assets − ${esc(money(s.debts))} debts</p>` : '<p class="nv-mut">Add balances in Home > Net worth, or tell me a goal.</p>'}
    ${goals}${budgets}${s.income?.length ? `<ul class="nv-bars nv-inc">${s.income.map((x) => `<li><span>${esc(x.src)}</span><i><em style="width:${Math.min(100, Math.round((x.month / Math.max(...s.income.map((y) => y.month), 1)) * 100))}%"></em></i><b>${esc(money(x.month))} this month</b></li>`).join('')}</ul>` : ''}${s.portfolios ? `<p class="nv-mut">Paper portfolios ${esc(money(s.portfolios.value))} (${esc(money(s.portfolios.change, true))})</p>` : ''}</article>`;
}
export function helpHtml(p) {
  return `<article class="nv-card nv-help"><header>${face(p.title.startsWith('I didn') ? 'think' : 'idle')}<h3>${esc(p.title)}</h3></header><p>${esc(p.lines[0])}</p><ul class="nv-hgrid">${(p.help || []).map(([k, ex]) => `<li><b>${esc(k)}</b><button type="button" class="linkish" data-nv-cmd="${esc(ex.split(' · ')[0])}">${esc(ex)}</button></li>`).join('')}</ul><p class="nv-foot">I can't move real money or place orders. Everything is paper.</p></article>`;
}

export function entryHtml(e) {
  if (e.kind === 'me') return `<p class="nv-me">${esc(e.text)}</p>`;
  if (e.kind === 'brief') return briefHtml(e.items);
  if (e.kind === 'blocked') return blockedHtml(e.plan);
  if (e.kind === 'need') return needHtml(e.text);
  if (e.kind === 'explain') return explainHtml(e.explain);
  if (e.kind === 'summary') return summaryHtml(e.summary);
  if (e.kind === 'help') return helpHtml(e.plan);
  if (e.kind === 'career') return careerChatHtml(e);
  if (e.kind === 'note') return `<p class="nv-note">${esc(e.text)}</p>`;
  if (e.kind === 'preview') return previewHtml(e.id, e.plan, e.state);
  return '';
}

export function novaHtml({ hero = {}, feed = [], chips = SUGGESTIONS, busy = false, ai = '' } = {}) {
  return `<div class="nv-wrap ${feed.length > 1 ? 'nv-compact' : ''}">
  <header class="nv-bar"><span class="badge paper">PAPER · LIVE OFF</span><button type="button" class="nv-x" data-nova-close aria-label="Close ${MANAGER_NAME}">✕</button></header>
  ${novaHeroHtml(hero)}
  <div class="nv-feed" id="novaFeed" aria-live="polite">${feed.map(entryHtml).join('')}${busy ? `<p class="nv-typing" aria-label="${MANAGER_NAME} is thinking"><i></i><i></i><i></i></p>` : ''}</div>
  <div class="nv-dock">
    <div class="nv-chips" role="list">${chips.map((c) => `<button type="button" class="chip" role="listitem" data-nv-cmd="${esc(c)}">${esc(c)}</button>`).join('')}</div>
    <form class="nv-ask" data-nv-ask><label class="sr" for="novaIn">Ask ${MANAGER_NAME}</label><input id="novaIn" name="q" autocomplete="off" enterkeyhint="send" maxlength="300" placeholder="Tell ${MANAGER_NAME} what you want…"><button type="submit" class="btn pri" aria-label="Send">↑</button></form>
    <p class="nv-fine">${ai ? `AI helps read your words; the app checks every change. <button type="button" class="linkish" data-nv-ai>${ai === 'on' ? 'Turn AI off' : 'Turn AI on'}</button> No keys in the app.` : 'Rule-based, in your browser. No AI keys.'} Paper only · not financial advice.</p>
  </div></div>`;
}

// Home entry card: the first item of today's plan, one tap to Nova.
export function novaHomeCardHtml(items = []) {
  const top = items.find((i) => i.tone !== 'muted') || items[0];
  return `<button type="button" class="nv-home" data-nova-open aria-label="Open ${MANAGER_NAME}, plan for today"><p class="nv-k">${MANAGER_NAME} · plan for today</p><h2>${esc(top ? top.title : 'Your money manager')}</h2><p>${esc(top ? top.body : 'Goals, budgets, paper portfolios and alerts. You confirm every change.')}</p><span class="nv-go">${items.length > 1 ? `See all ${items.length}` : 'Open Nova'} ›</span></button>`;
}
