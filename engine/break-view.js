// Take a break views. Pure HTML; app.js runs timers and the runner canvas.
import { arcadeTopHtml, leaderboardHtml, hudHtml } from './arcade-view.js';
import { BREAK_NOTICE, SORT_BUCKETS, SORT_ROUND, SCAM_ROUND, HILO_ROUNDS, HILO_SOURCE, RUNNER_YEARS, RUNNER_RATE, breathTotal } from './break.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pct = (x) => `${x >= 0 ? '+' : '−'}${Math.abs(x * 100).toFixed(1)}%`;
const money = (x) => `$${Math.round(x).toLocaleString('en-US')}`;
export const GAMES = Object.freeze([
  { id: 'ride', title: 'Ride the chart', blurb: 'A real price chart prints live. Hold to ride, let go to cash out. Can you beat buy-and-hold?', art: 'ride', isNew: true, best: (b) => (b == null ? '' : `Best ${money(b)}`) },
  { id: 'catch', title: 'Coin catcher', blurb: 'Catch savings, dodge fee bombs and impulse buys. Three hearts, one minute.', art: 'catch', isNew: true, best: (b) => (b == null ? '' : `Best ${money(b)} saved`) },
  { id: 'freedom', title: 'Freedom Run', blurb: 'Live from 22 to financial freedom through real market years.', art: 'run', best: (b) => (b == null ? '' : `Best ${b.toLocaleString('en-US')} pts`) },
  { id: 'tycoon', title: 'Side-hustle Tycoon', blurb: 'Grow a lemonade stand into a food truck. Reinvest or cash out?', art: 'tycoon', lock: 2, best: (b) => (b == null ? '' : `Best ${money(b)}`) },
  { id: 'runner', title: 'Compound runner', blurb: 'Grab savings, dodge fees, watch 30 years of growth.', art: 'runner', best: (b) => (b == null ? '' : `Best ${money(b)}`) },
  { id: 'sort', title: 'Budget sort', blurb: 'Need, want or save? Sort ten real expenses.', art: 'sort', best: (b) => (b == null ? '' : `Best ${b}/${SORT_ROUND}`) },
  { id: 'scam', title: 'Spot the scam', blurb: 'Real red flags from the CFPB, IRS and SEC.', art: 'scam', best: (b) => (b == null ? '' : `Best ${b}/${SCAM_ROUND}`) },
  { id: 'hilo', title: 'Higher or lower', blurb: 'Guess next year\'s S&P 500 from real history.', art: 'hilo', best: (b) => (b == null ? '' : `Best ${b}/${HILO_ROUNDS}`) },
]);

export function breakHtml({ store, badges = [], reduced = false, nudge = null, arcade = null, day = '', streak = 0, level = 1, lb = 'freedom' } = {}) {
  const media = reduced ? '<img class="bk-art" src="brand/break.webp" alt="" width="1280" height="714" decoding="async">'
    : '<video class="bk-art" poster="brand/break.webp" muted autoplay loop playsinline preload="none" aria-hidden="true"><source src="brand/break.webm" type="video/webm"><source src="brand/break.mp4" type="video/mp4"></video>';
  const played = Object.values(store.plays || {}).reduce((a, b) => a + b, 0);
  const hero = `<section class="bk-hero">${media}<div class="bk-hero-t"><p class="eyebrow">Take a break</p><h2>Rest your eyes. Reset your head.</h2><p class="bk-sub">Breathing and ${GAMES.length} money games with levels, combos and a daily challenge. Nothing here touches money, bots or trades.</p><div class="ac-stats"><span class="ac-stat"><b>${store.xp}</b>break XP</span><span class="ac-stat"><b>${played}</b>plays</span><span class="ac-stat"><b>${badges.filter((b) => b.earned).length}<small>/${badges.length}</small></b>badges</span></div>
    <button type="button" class="bk-breathe-cta" data-brk="breathe"><span class="bk-orb-mini" aria-hidden="true"></span><span><b>Breathe with me</b><small>${Math.round(breathTotal() / 60 * 10) / 10} minutes · 4 in, 4 hold, 6 out</small></span><span aria-hidden="true">›</span></button></div></section>`;
  const nudgeHtml = nudge ? `<section class="bk-nudge" role="status"><img src="nova/nova-calm.webp" alt="" width="56" height="56"><div><b>${esc(nudge.title)}</b><p>${esc(nudge.text)}</p></div></section>` : '';
  const best = (g) => (arcade?.hi?.[g.id]?.[0]?.s ?? store.best?.[g.id]);
  const games = `<h3 class="cx-h3">Money games</h3><section class="bk-games" aria-label="Mini games">${GAMES.map((g, i) => { const locked = g.lock && level < g.lock; return `<button type="button" class="bk-game ${locked ? 'is-locked' : ''}" data-brk="${g.id}" style="--i:${i}" ${locked ? `aria-disabled="true" data-locked="${g.lock}"` : ''}><img src="brand/games/${g.art}.webp" alt="" width="640" height="360" loading="lazy" decoding="async">${g.isNew && !locked ? '<em class="bk-new">New</em>' : ''}${locked ? `<span class="bk-lock" aria-hidden="true">🔒 Level ${g.lock}</span>` : ''}<span class="bk-g-t"><b>${esc(g.title)}</b><small>${esc(locked ? `Reach level ${g.lock} to unlock.` : g.blurb)}</small>${!locked && g.best(best(g)) ? `<em>${esc(g.best(best(g)))}</em>` : ''}</span></button>`; }).join('')}</section>`;
  const shelf = `<section class="ac-badges" aria-label="Break badges"><h3>Badges</h3><ul>${badges.map((b) => `<li class="${b.earned ? 'is-earned' : ''}" title="${esc(b.hint)}"><img src="brand/badges/${b.art}.webp" alt="" width="64" height="64" loading="lazy" decoding="async"><span>${esc(b.title)}</span>${b.earned ? '' : `<small>${esc(b.hint)}</small>`}</li>`).join('')}</ul></section>`;
  const top = arcade ? arcadeTopHtml({ xp: store.xp, arcade, day, streak }) : '';
  return `${nudgeHtml}${hero}${top}${games}${arcade ? leaderboardHtml(arcade, lb) : ''}${shelf}<p class="mh-notice">${esc(BREAK_NOTICE)} Break XP is separate from trading practice XP.</p>`;
}

const head = (title, sub = '') => `<header class="bk-h"><h2 id="sheetTitle" class="ctl-h">${esc(title)}</h2>${sub ? `<p class="cx-sub">${esc(sub)}</p>` : ''}</header>`;
const quit = '<button type="button" class="linkbtn bk-quit" data-brk-close>Quit game</button>';
const bar = (i, n) => `<div class="lp-segs" aria-hidden="true">${Array.from({ length: n }, (_, k) => `<i class="${k < i ? 'is-on' : k === i ? 'is-now' : ''}"></i>`).join('')}</div>`;

export function breatheHtml(b, { reduced = false } = {}) {
  if (b.done) return `<div class="mhs bk">${head('Nice. That was a reset.')}<div class="bk-end"><img src="nova/nova-calm.webp" alt="" width="140" height="140" class="lp-cele ${reduced ? '' : 'is-pop'}"><b>+${b.xp} XP</b><p>Your heart rate is likely lower than two minutes ago. Decide your next move from here, not from the last trade.</p></div><div class="lp-act"><button type="button" class="btn" data-brk-again>Again</button><button type="button" class="btn ok" data-brk-close>Done</button></div></div>`;
  const ph = b.phase?.id || 'in';
  return `<div class="mhs bk">${head('Breathe', `Cycle ${b.cycle || 1} of ${b.cycles}`)}<div class="br-stage is-${ph} ${reduced ? 'is-still' : ''}" style="--dur:${b.phase?.s || 4}s"><div class="br-orb" aria-hidden="true"><span></span></div><p class="br-label" aria-live="polite"><b>${esc(b.phase?.label || 'Breathe in')}</b><span>${b.left ?? ''}</span></p></div><div class="ac-bar"><i style="width:${Math.round((b.progress || 0) * 100)}%"></i></div><div class="lp-act"><button type="button" class="btn ghost" data-brk-close>Stop</button></div></div>`;
}

export function runnerHtml(r) {
  if (r.done) return endHtml('runner', r);
  return `<div class="mhs bk">${head('Compound runner', `Each second is a year. ${Math.round(RUNNER_RATE * 100)}% growth. Tap, click or press space to jump.`)}
    <div class="rn-hud" aria-live="polite"><span>Year <b data-rn-year>${r.year || 0}</b>/${RUNNER_YEARS}</span><span>Balance <b data-rn-bal>${money(r.balance || 0)}</b></span><span>Fees <b data-rn-fee class="is-dn">${money(r.fees || 0)}</b></span></div>
    <div class="rn-wrap"><canvas class="rn-canvas" data-rn-canvas width="640" height="280" aria-label="Runner game. Jump to grab green savings coins and avoid red fee blocks."></canvas>${r.started ? '' : '<button type="button" class="rn-start" data-rn-start><b>Start</b><small>Green coins are savings. Red blocks are fees.</small></button>'}</div>
    <div class="lp-act"><button type="button" class="btn ghost" data-brk-close>Quit</button><button type="button" class="btn ok rn-jump" data-rn-jump>Jump</button></div></div>`;
}

export function sortHtml(s) {
  if (s.done) return endHtml('sort', s);
  const it = s.deck[s.i];
  const fb = s.last;
  return `<div class="mhs bk">${head('Budget sort', `${s.i + 1} of ${s.deck.length} · ${s.score} right`)}${bar(s.i, s.deck.length)}${hudHtml(s)}
    <div class="so-card ${fb ? (fb.right ? 'is-right' : 'is-wrong') : ''}" data-so-card><span class="so-ic" aria-hidden="true">${it.i}</span><b>${esc(it.t)}</b>${fb ? `<p role="status">${fb.right ? 'Right.' : `It's a ${SORT_BUCKETS.find((b) => b.id === fb.answer).label.toLowerCase()}.`} ${esc(fb.why)}</p>` : '<p>Where does this go?</p>'}</div>
    ${fb ? '<div class="lp-act"><button type="button" class="btn ok" data-so-next>Next</button></div>' : `<div class="so-buckets">${SORT_BUCKETS.map((b) => `<button type="button" class="so-b is-${b.id}" data-so-pick="${b.id}"><b>${esc(b.label)}</b><small>${esc(b.hint)}</small></button>`).join('')}</div>`}
    <p class="sh-note">Based on the 50/30/20 rule of thumb. Your own split can differ.</p>${quit}</div>`;
}

export function scamHtml(s) {
  if (s.done) return endHtml('scam', s);
  const c = s.deck[s.i];
  const fb = s.last;
  return `<div class="mhs bk">${head('Spot the scam', `${s.i + 1} of ${s.deck.length} · ${s.score} right`)}${bar(s.i, s.deck.length)}${hudHtml(s)}
    <div class="sc-msg ${fb ? (fb.right ? 'is-right' : 'is-wrong') : ''}"><small>${esc(c.from)}</small><p>${esc(c.msg)}</p></div>
    ${fb ? `<div class="sc-fb" role="status"><b>${fb.right ? 'Right' : 'Not quite'}: ${fb.scam ? 'scam' : 'looks legit'}.</b><p>${esc(fb.why)}</p><a href="${esc(fb.src.url)}" target="_blank" rel="noopener">${esc(fb.src.name)}</a></div><div class="lp-act"><button type="button" class="btn ok" data-sc-next>Next</button></div>`
      : '<div class="sc-acts"><button type="button" class="btn sc-scam" data-sc-pick="1">🚩 Scam</button><button type="button" class="btn sc-ok" data-sc-pick="0">✓ Looks legit</button></div>'}${quit}</div>`;
}

export function hiloHtml(h) {
  if (h.done) return endHtml('hilo', h);
  const r = h.deck[h.i];
  const fb = h.last;
  return `<div class="mhs bk">${head('Higher or lower', `${h.i + 1} of ${h.deck.length} · ${h.score} right`)}${bar(h.i, h.deck.length)}${hudHtml(h)}
    <div class="hl-card"><small>S&amp;P 500 in ${r.year}, with dividends</small><b class="is-${r.ret >= 0 ? 'up' : 'dn'}">${pct(r.ret)}</b><p>Was ${r.nextYear} higher or lower?</p>${fb ? `<div class="hl-reveal ${fb.right ? 'is-right' : 'is-wrong'}" role="status"><small>${r.nextYear}</small><b class="is-${fb.next >= 0 ? 'up' : 'dn'}">${pct(fb.next)}</b><span>${fb.right ? 'Right' : 'Missed'}: ${fb.higher ? 'higher' : 'lower'}</span></div>` : ''}</div>
    ${fb ? '<div class="lp-act"><button type="button" class="btn ok" data-hl-next>Next</button></div>' : '<div class="sc-acts"><button type="button" class="btn" data-hl-pick="1">▲ Higher</button><button type="button" class="btn" data-hl-pick="0">▼ Lower</button></div>'}
    <p class="sh-note">Real annual returns, 1928 to 2025. Source: <a href="${esc(HILO_SOURCE.url)}" target="_blank" rel="noopener">${esc(HILO_SOURCE.name)}</a>.</p>${quit}</div>`;
}

// Ride the chart: you vs. a plain buy-and-hold, then reveal what the chart was.
function rideRevealHtml(s) {
  if (!s.win) return '';
  const top = Math.max(s.you, s.hold, 1);
  const when = (x) => (typeof x === 'number' ? new Date(x).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : new Date(`${x}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }));
  return `<div class="rd-vs" role="group" aria-label="You versus buy and hold">
    <div class="rd-bar ${s.beat ? 'is-win' : ''}"><span>You</span><i style="width:${Math.max(4, Math.round((s.you / top) * 100))}%"></i><b>${money(s.you)}</b></div>
    <div class="rd-bar ${s.beat ? '' : 'is-win'}"><span>Buy &amp; hold</span><i style="width:${Math.max(4, Math.round((s.hold / top) * 100))}%"></i><b>${money(s.hold)}</b></div>
  </div>
  <p class="rd-reveal">The chart was <b>${esc(s.win.ticker)}</b>, ${esc(when(s.win.from))} to ${esc(when(s.win.to))}, ${esc(s.win.every)} closes from ${esc(s.win.source)}.</p>
  <p class="rd-stats">${s.rides} ride${s.rides === 1 ? '' : 's'} · ${s.wins} paid off · game fees ${'$' + (s.fees || 0).toFixed(2)}${s.maxCombo > 1 ? ` · best combo ×${s.maxCombo}` : ''}</p>`;
}
function catchStatsHtml(s) {
  return `<p class="rd-stats">${s.caught || 0} caught · best combo ×${s.maxCombo || 0} · ${s.fees || 0} fee${s.fees === 1 ? '' : 's'} · ${s.impulse || 0} impulse buy${s.impulse === 1 ? '' : 's'}</p>`;
}
export function rideHtml(g) {
  if (g.done) return endHtml('ride', g);
  return `<div class="mhs bk">${head('Ride the chart', 'A real chart from a hidden ticker prints live. Hold anywhere on it (or the button, or space) to be invested. Let go to cash out.')}
    <div class="rn-wrap rd-wrap"><canvas class="rd-canvas" data-rd-canvas aria-label="Ride the chart. Press and hold to be invested; release to move to cash."></canvas>${g.started ? '' : `<button type="button" class="rn-start" data-rd-start><b>Start</b><small>Paper $1,000 · each jump in or out costs a 0.1% game fee</small></button>`}</div>
    <p class="rd-hint" aria-live="polite" data-rd-hud>Start in cash. The race is against buy-and-hold of the same chart.</p>
    <div class="lp-act"><button type="button" class="btn ghost" data-brk-close>Quit</button><button type="button" class="btn pri rd-hold" data-rd-hold aria-pressed="false">Hold to ride</button></div></div>`;
}
export function catchHtml(g) {
  if (g.done) return endHtml('catch', g);
  return `<div class="mhs bk">${head('Coin catcher', 'Drag to move your jar (or use the arrow keys). Catch coins, cash and gold stars. Red FEE bombs cost a heart and $5; pink impulse buys drain $10. A blue shield blocks one hit; the magnet pulls coins in.')}
    <div class="rn-wrap cc-wrap"><canvas class="cc-canvas" data-cc-canvas aria-label="Coin catcher. Move the jar left and right to catch coins and avoid fee bombs."></canvas>${g.started ? '' : '<button type="button" class="rn-start" data-cc-start><b>Start</b><small>3 hearts · 60 seconds · combos multiply</small></button>'}</div>
    <div class="lp-act"><button type="button" class="btn ghost" data-brk-close>Quit</button><button type="button" class="btn ghost" data-cc-left aria-label="Move left">◀</button><button type="button" class="btn ghost" data-cc-right aria-label="Move right">▶</button></div></div>`;
}
export function endHtml(game, s) {
  const g = GAMES.find((x) => x.id === game);
  const quiz = ['sort', 'scam', 'hilo'].includes(game);
  const big = game === 'ride' ? money(s.you ?? 0) : game === 'catch' ? money(s.saved ?? 0) : game === 'runner' || game === 'tycoon' ? money(s.balance ?? s.worth ?? 0) : game === 'freedom' ? `${(s.pts || 0).toLocaleString('en-US')} pts` : `${(s.pts || 0).toLocaleString('en-US')} pts`;
  const sub = quiz ? `<span class="bk-sub2">${s.score}/${s.max} right · best combo ×${[1, 1, 1.5, 2, 2.5, 3][Math.min(s.maxCombo || 0, 5)]}</span>` : '';
  const extras = [s.rank ? `<span class="bk-rank">#${s.rank} on your hall of fame</span>` : '', s.daily ? `<span class="bk-daily">Daily challenge done · +40 XP${s.dstreak > 1 ? ` · 🔥 ${s.dstreak}-day streak` : ''}</span>` : '', s.levelUp ? `<span class="bk-lvlup">Level up! Level ${s.levelUp.level}: ${esc(s.levelUp.title)}${s.unlocks?.length ? ` · unlocked ${s.unlocks.map((u) => esc(u.title)).join(', ')}` : ''}</span>` : ''].join('');
  return `<div class="mhs bk">${head(g.title)}<div class="bk-end" role="status"><img src="brand/games/${g.art}.webp" alt="" width="320" height="180" class="bk-end-art"><b class="bk-big" data-count="${Math.round(game === 'ride' ? s.you ?? 0 : game === 'catch' ? s.saved ?? 0 : s.pts ?? s.balance ?? s.worth ?? 0)}">${big}</b>${sub}${game === 'ride' ? rideRevealHtml(s) : game === 'catch' ? catchStatsHtml(s) : ''}${s.isBest ? '<span class="bk-best">New best</span>' : ''}${extras}<p>${esc(s.text || '')}</p>${s.lesson ? `<p class="bk-lesson">${esc(s.lesson)}</p>` : ''}<em>+${s.xp} break XP${s.newBadges?.length ? ` · badge: ${s.newBadges.map(esc).join(', ')}` : ''}</em></div>
    <div class="lp-act"><button type="button" class="btn" data-brk-again>Play again</button><button type="button" class="btn ok" data-brk-close>Done</button></div></div>`;
}
