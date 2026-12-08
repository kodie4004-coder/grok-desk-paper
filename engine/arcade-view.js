// Arcade views: level card, daily challenge, leaderboard, and the Freedom Run
// and Side-hustle Tycoon screens. Pure HTML; app.js binds. Imports only the
// import-free arcade module, so no game screen can reach trading code.
import { levelInfo, UNLOCKS, dailyFor, ARCADE_GAMES, fiTarget, FR_TAKEHOME, FR_END_AGE, TY_SHOP, TY_MONTHS, tyIncome, tyPayback, tyWorth } from './arcade.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (x) => `${x < 0 ? '−' : ''}$${Math.round(Math.abs(x)).toLocaleString('en-US')}`;
const short = (n) => { const a = Math.abs(n); return (n < 0 ? '−$' : '$') + (a >= 1e6 ? `${(a / 1e6).toFixed(2)}M` : a >= 1e4 ? `${Math.round(a / 1e3)}K` : Math.round(a).toLocaleString('en-US')); };
export const GAME_NAMES = Object.freeze({ ride: 'Ride the chart', catch: 'Coin catcher', freedom: 'Freedom Run', tycoon: 'Side-hustle Tycoon', runner: 'Compound runner', sort: 'Budget sort', scam: 'Spot the scam', hilo: 'Higher or lower' });
const fmtScore = (g, s) => (g === 'runner' || g === 'tycoon' || g === 'ride' || g === 'catch' ? money(s) : `${Math.round(s).toLocaleString('en-US')} pts`);

export function arcadeTopHtml({ xp = 0, arcade, day, streak = 0 }) {
  const L = levelInfo(xp);
  const ch = dailyFor(day);
  const done = arcade.daily.day === day && arcade.daily.done;
  const nextU = UNLOCKS.find((u) => u.level > L.level);
  return `<section class="az-top" aria-label="Arcade progress">
<div class="az-lvl"><span class="az-badge" aria-hidden="true"><b>${L.level}</b></span><div><p class="eyebrow">Level ${L.level}</p><b class="az-title">${esc(L.title)}</b><div class="az-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(L.pct * 100)}"><i style="width:${Math.round(L.pct * 100)}%"></i></div><small>${L.next == null ? 'Max level' : `${L.toNext} XP to level ${L.level + 1}`}${nextU ? ` · unlocks ${esc(nextU.title)}` : ''}</small></div></div>
<div class="az-daily ${done ? 'is-done' : ''}"><p class="eyebrow">Daily challenge ${streak ? `<span class="az-flame">🔥 ${streak}-day streak</span>` : ''}</p><b>${esc(ch.text)}</b><div class="az-daily-row">${done ? '<span class="az-done">✓ Done today · +40 XP</span>' : `<button type="button" class="btn pri sm" data-brk="${esc(ch.game)}">Play ${esc(GAME_NAMES[ch.game])}</button><small>+40 bonus XP</small>`}</div></div>
<div class="az-toggles"><button type="button" class="az-tg ${arcade.sfx ? 'on' : ''}" data-az-sfx aria-pressed="${arcade.sfx}">${arcade.sfx ? '🔊 Sound on' : '🔇 Sound off'}</button><button type="button" class="az-tg ${arcade.relaxed ? 'on' : ''}" data-az-relaxed aria-pressed="${arcade.relaxed}">${arcade.relaxed ? '🐢 Relaxed: no timers' : '⏱ Timed rounds'}</button>${L.level >= 4 ? `<button type="button" class="az-tg ${arcade.hard ? 'on' : ''}" data-az-hard aria-pressed="${arcade.hard}">${arcade.hard ? '🔥 Hard mode on' : 'Hard mode'}</button>` : ''}${L.level >= 3 ? `<button type="button" class="az-tg on" data-az-skin>Runner skin: ${({ coin: 'Questpenny', nova: 'Nova', gold: 'Gold trail' })[arcade.skin] || 'Questpenny'}</button>` : ''}</div></section>`;
}

export function leaderboardHtml(arcade, sel = 'freedom') {
  const g = ARCADE_GAMES.includes(sel) ? sel : 'freedom';
  const rows = arcade.hi[g] || [];
  return `<section class="card az-lb" aria-label="Hall of fame"><h3>Hall of fame <small>on this device</small></h3><div class="chips az-lb-tabs">${ARCADE_GAMES.map((x) => `<button type="button" class="chip ${x === g ? 'on' : ''}" data-az-lb="${x}" aria-pressed="${x === g}">${esc(GAME_NAMES[x])}</button>`).join('')}</div>
<ol class="az-lb-l">${rows.length ? rows.map((r, i) => `<li class="${i === 0 ? 'is-top' : ''}"><i>${['🥇', '🥈', '🥉', '4', '5'][i]}</i><b>${fmtScore(g, r.s)}</b><small>${esc(r.n || '')}${r.n ? ' · ' : ''}${esc(r.d)}</small></li>`).join('') : '<li class="note">No scores yet. Play to set the first one.</li>'}</ol></section>`;
}

// Quiz HUD: points, combo and the card timer.
export function hudHtml(g) {
  return `<div class="jz-hud" aria-live="polite"><span class="jz-pts"><small>Score</small><b data-jz-pts>${(g.pts || 0).toLocaleString('en-US')}</b></span>${g.combo >= 2 ? `<span class="jz-combo" data-jz-combo>×${[1, 1, 1.5, 2, 2.5, 3][Math.min(g.combo, 5)]} combo</span>` : '<span class="jz-combo is-off" data-jz-combo></span>'}${g.limit && !g.last ? `<span class="jz-timer" style="--ms:${g.limit}ms"><i></i></span>` : ''}</div>`;
}

// ---------- Freedom Run ----------
const head = (title, sub = '') => `<header class="bk-h"><h2 id="sheetTitle" class="ctl-h">${esc(title)}</h2>${sub ? `<p class="cx-sub">${esc(sub)}</p>` : ''}</header>`;
const quit = '<button type="button" class="linkbtn bk-quit" data-brk-close>Quit game</button>';
export function freedomPickHtml(choices = [], source = null) {
  return `<div class="mhs bk fr-game">${head('Freedom Run', 'Live from age 22 to financial freedom. Every market year is a real year from S&P 500 history.')}
<img class="fg-art" src="brand/games/run.webp" alt="" width="720" height="403">
<p class="fg-k">Pick your first career <small>real BLS median pay, May 2025</small></p>
<div class="fg-pick">${choices.map((c, i) => `<button type="button" class="fg-c" data-fg-career="${i}"><b>${esc(c.title)}</b><span>${money(c.pay)}<small>/yr</small></span><em>${c.growth > 0 ? '+' : ''}${c.growth}% growth</em></button>`).join('')}</div>
<p class="sh-note">Game rules: take-home is ${Math.round(FR_TAKEHOME * 100)}% of pay; pay keeps up with inflation plus 1%; each turn is two years. Freedom = savings and investments worth 25 times yearly spending. ${source ? `Pay: <a href="${esc(source.url)}" target="_blank" rel="noopener">BLS</a>.` : ''}</p>${quit}</div>`;
}
export function freedomTurnHtml(st, ev) {
  const target = fiTarget(st);
  const have = Math.max(0, st.invest + st.cash - st.debt);
  const pct = Math.min(1, have / target);
  const le = st.lastEvent;
  const yrs = le ? le.years.map((y) => `<span class="${y.mk >= 0 ? 'up' : 'dn'}">${y.year ?? 'Year'}: ${y.mk >= 0 ? '+' : '−'}${Math.abs(y.mk * 100).toFixed(1)}%${y.sat ? ' (you sat out)' : ''}</span>`).join('') : '';
  return `<div class="mhs bk fr-game">${head('Freedom Run', `${st.career} · age ${st.age}`)}
<div class="fg-hud"><div><small>Net worth</small><b>${short(st.cash + st.invest - st.debt)}</b></div><div><small>Freedom target</small><b>${short(target)}</b></div><div><small>Debt</small><b class="${st.debt > 0 ? 'dn' : ''}">${short(st.debt)}</b></div><div><small>Joy</small><b>${Math.round(st.joy)}</b></div></div>
<div class="fg-track" aria-label="Progress to freedom"><i style="width:${Math.round(pct * 100)}%"></i><span>${Math.round(pct * 100)}% to freedom · age ${st.age} of ${FR_END_AGE}</span></div>
${le ? `<div class="fg-last" role="status"><b>${esc(le.choice)}</b><div class="fg-yrs">Market: ${yrs}</div>${le.notes.map((n) => `<p>${esc(n)}</p>`).join('')}</div>` : ''}
<article class="fg-ev"><span class="fg-ev-i" aria-hidden="true">${ev.icon}</span><b>${esc(ev.title)}</b><p>${esc(ev.text)}</p><div class="fg-ch"><button type="button" class="btn" data-fg-pick="a">${esc(ev.a.label)}</button><button type="button" class="btn" data-fg-pick="b">${esc(ev.b.label)}</button></div></article>
<p class="sh-note">Market years: real S&amp;P 500 total returns and CPI, 1928–2025 (NYU Stern, Damodaran), drawn at random. Everything else is a game simplification.</p>${quit}</div>`;
}

// ---------- Side-hustle Tycoon ----------
export function tycoonHtml(st) {
  const inc = tyIncome(st);
  const shop = TY_SHOP.map((it) => { const n = st.owned.filter((x) => x === it.id).length; const max = it.shield ? 1 : 3; const can = st.cash >= it.cost && n < max; const pb = tyPayback(it); return `<button type="button" class="ty-item ${can ? '' : 'is-off'}" data-ty-buy="${it.id}" ${can ? '' : 'aria-disabled="true"'}><span aria-hidden="true">${it.icon}</span><b>${esc(it.title)}${n ? ` ×${n}` : ''}</b><small>${money(it.cost)}${it.adds ? ` · +${money(it.adds)}/mo · pays back in ${pb} mo` : ' · covers repair bills'}</small></button>`; }).join('');
  const last = st.last ? `<div class="fg-last" role="status"><b>Month ${st.last.month}:</b> ${esc(st.last.ev)} Sales ${money(st.last.gross)}${st.last.cost ? `, costs ${money(st.last.cost)}` : ''}${st.last.saved ? ` (insurance saved ${money(st.last.saved)})` : ''}.</div>` : '<div class="fg-last"><b>You run a lemonade stand.</b> Reinvest profits in upgrades that pay for themselves, or pay yourself. Worth at the end = cash + pay taken + half of what you bought.</div>';
  return `<div class="mhs bk ty-game">${head('Side-hustle Tycoon', `Month ${st.month + 1} of ${TY_MONTHS}`)}
<div class="fg-hud"><div><small>Cash</small><b>${money(st.cash)}</b></div><div><small>Sales / month</small><b>${money(inc)}</b></div><div><small>Paid yourself</small><b>${money(st.paid)}</b></div><div><small>Worth</small><b>${money(tyWorth(st))}</b></div></div>
${last}<p class="fg-k">Shop <small>payback = cost ÷ extra monthly sales</small></p><div class="ty-shop">${shop}</div>
<div class="ty-next"><button type="button" class="btn" data-ty-next="200">Pay yourself $200, next month</button><button type="button" class="btn ok" data-ty-next="0">Reinvest all, next month ›</button></div>
<p class="sh-note">Made-up round numbers for a game. The lesson is real: upgrades that pay back fast compound.</p>${quit}</div>`;
}
