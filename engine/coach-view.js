// Trade coach views. Pure HTML; app.js binds. Paper only.
import { ticketHtml } from './ticket.js';
import { COACH_NOTICE, ACKS, MOODS } from './coach.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (x, d = 2) => (typeof x === 'number' && Number.isFinite(x) ? `${x > 0.004 ? '+' : x < -0.004 ? '−' : ''}$${Math.abs(x).toFixed(d)}` : '–');
const KIND = { kalshi: 'Kalshi', coin: 'Coin', etf: 'ETF' };

export function confMeter(c) {
  const steps = ['None', 'Low', 'Moderate'];
  const on = c.level === 'moderate' ? 3 : c.level === 'low' ? 2 : c.level === 'none' ? 1 : 0;
  return `<span class="cx-conf is-${esc(c.level)}" title="${esc(c.why)}"><span class="cx-dots" aria-hidden="true">${steps.map((_, i) => `<i class="${i < on ? 'on' : ''}"></i>`).join('')}</span><span>Confidence: <b>${esc(c.label)}</b></span></span>`;
}

function ideaCard(x, i) {
  const ev = x.ev;
  return `<article class="cx-idea is-${x.kind} ${x.edge ? 'has-edge' : ''}" style="--i:${i}">
    <header class="cx-ih"><span class="cx-kind">${KIND[x.kind]}</span>${x.edge ? '<span class="cx-edge">Proven paper edge</span>' : '<span class="cx-noedge">No proven edge</span>'}</header>
    <h3>${esc(x.title)}</h3><p class="cx-sub">${esc(x.sub)}</p>
    <p class="cx-thesis"><b>Thesis.</b> ${esc(x.thesis)}</p>
    <div class="cx-nums"><div><small>EV after fees</small><b class="is-${ev == null ? 'flat' : ev > 0.004 ? 'up' : ev < -0.004 ? 'dn' : 'flat'}">${ev == null ? 'No edge' : money(ev)}</b><em>${esc(x.evNote)}</em></div><div><small>Track record</small><p>${esc(x.recordLine)}</p></div></div>
    ${confMeter(x.confidence)}<p class="cx-why">${esc(x.confidence.why)}</p>
    <dl class="cx-dl"><dt>Risk</dt><dd>${esc(x.risk)}</dd><dt>Wrong if</dt><dd>${esc(x.wrongIf)}</dd></dl>
    <div class="cx-act"><button type="button" class="btn ${x.edge ? 'ok' : ''} cx-go" data-coach-trade="${esc(x.id)}">${x.kind === 'etf' ? 'Paper portfolio with this' : x.kind === 'coin' ? 'Paper watch this' : 'Paper trade this'}</button></div>
  </article>`;
}

export function coachHtml({ feed, journal = [], stats = null, reduced = false, loading = false } = {}) {
  const hero = `<section class="cx-hero"><img class="cx-art" src="brand/coach.webp" alt="" width="1280" height="714" decoding="async"><div class="cx-hero-t"><p class="eyebrow">Trade coach</p><h2>Ideas with the math shown</h2><p>Every idea shows its thesis, the after-fee expected value, the risk, what would make it wrong, and a confidence based on the desk's real paper record.</p><span class="cx-badge">Educational · not financial advice · paper only</span></div></section>`;
  if (loading || !feed) return `${hero}<div class="cx-list" aria-busy="true">${'<div class="skel cx-skel"></div>'.repeat(3)}</div>`;
  const h = feed.headline;
  const verdict = `<section class="cx-verdict is-${h.tone}" role="status"><span class="cx-v-ic" aria-hidden="true">${h.tone === 'ok' ? '◆' : '◌'}</span><div><b>${esc(h.title)}</b><p>${esc(h.text)}</p></div></section>`;
  const trades = feed.trades.length ? `<section class="cx-list" aria-label="Trade ideas">${feed.trades.map(ideaCard).join('')}</section>${feed.hidden ? `<p class="cx-more">${feed.hidden} weaker idea${feed.hidden > 1 ? 's' : ''} hidden. They scored lower on the same checks.</p>` : ''}` : `<div class="empty-state cx-empty"><img src="nova/nova-calm.webp" alt="" width="96" height="96"><b>No trade is a position too</b><p>Nothing to suggest right now. The desk checks again every few minutes.</p></div>`;
  const etfs = feed.etfs.length ? `<h3 class="cx-h3">Long-run building blocks</h3><section class="cx-list cx-etfs" aria-label="Index fund ideas">${feed.etfs.map(ideaCard).join('')}</section>` : '';
  return `${hero}${verdict}${trades}${etfs}${journalHtml(journal, stats)}<p class="mh-notice">${esc(COACH_NOTICE)} Confidence only reads the edge gate; nothing here changes it.</p>`;
}

export function journalHtml(rows = [], stats = null) {
  if (!rows.length) return '<section class="cx-journal"><h3 class="cx-h3">Trade journal</h3><p class="cx-empty-j">Your paper trades from the coach land here with your mood and reason, so you can see which moods cost you.</p></section>';
  const mood = (id) => MOODS.find((m) => m.id === id);
  const by = stats?.byMood || {};
  const moodLine = Object.entries(by).filter(([, v]) => v.n).map(([k, v]) => `<span class="cx-mchip is-${mood(k)?.tone || 'flat'}">${esc(mood(k)?.label || 'No mood')}: ${v.n} · ${money(v.net)}</span>`).join('');
  return `<section class="cx-journal"><h3 class="cx-h3">Trade journal</h3>${moodLine ? `<div class="cx-moods">${moodLine}</div>` : ''}<ul>${rows.slice(0, 12).map((r) => `<li class="is-${r.status}"><span class="cx-j-k">${KIND[r.kind]}</span><span class="cx-j-t"><b>${esc(r.title)}</b><small>${new Date(r.at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}${r.mood ? ` · ${esc(mood(r.mood)?.label)}` : ''}${r.why ? ` · “${esc(r.why)}”` : ''}</small></span><span class="cx-j-r">${r.pnl != null ? money(r.pnl) : r.status === 'open' ? 'open' : r.status === 'watch' ? 'watching' : '–'}</span></li>`).join('')}</ul></section>`;
}

export function coachTicketHtml(x, { nudges = [], acks = {}, confirmed = false, entryId = '', mood = '', why = '' } = {}) {
  const head = `<h2 id="sheetTitle" class="ctl-h">${x.kind === 'coin' ? 'Paper watch' : 'Paper trade'} <small class="tk-mode">PAPER · LIVE OFF</small></h2><p class="cx-t-title"><b>${esc(x.title)}</b><span>${esc(x.sub)}</span></p>`;
  const tk = ticketHtml(x.ticket, { title: x.kind === 'coin' ? 'Coin ticket at the pick price' : `${x.side === 'yes' ? 'YES' : 'NO'} ticket` });
  if (confirmed) {
    return `<div class="mhs cx-t">${head}<div class="cx-done" role="status"><b>${x.kind === 'coin' ? 'Watching on paper' : 'Logged on paper'}</b><p>${x.kind === 'coin' ? 'You follow this pick now. Its 15 min, 1 hr and 4 hr results after fees land in Alerts › Following.' : 'A $2 paper practice call. It settles on the real result and shows up in Call it and your journal.'}</p></div>
      <h3 class="cx-h3">Journal it</h3><p class="cx-sub">How do you feel about this trade? Naming the mood is how you catch tilt.</p>
      <div class="cx-mood" role="radiogroup" aria-label="Mood">${MOODS.map((m) => `<button type="button" role="radio" aria-checked="${mood === m.id}" class="chip ${mood === m.id ? 'on' : ''} is-${m.tone}" data-coach-mood="${m.id}">${esc(m.label)}</button>`).join('')}</div>
      ${mood === 'revenge' ? '<p class="cx-nudge is-stop">Trading to win back a loss is the most expensive habit there is. Consider a break before the next one.</p>' : ''}
      <label class="cx-why-l">Why did you take it?<textarea data-coach-why maxlength="280" rows="2" placeholder="One line is enough">${esc(why)}</textarea></label>
      <div class="dr-acts"><button type="button" class="btn ghost" data-coach-break>Take a break</button><button type="button" class="btn ok" data-coach-save="${esc(entryId)}">Save to journal</button></div></div>`;
  }
  const all = ACKS.every((a) => acks[a.id]);
  const nudgeHtml = `<ul class="cx-checks">${nudges.map((n) => `<li class="is-${n.tone}"><span aria-hidden="true">${n.tone === 'ok' ? '✓' : n.tone === 'stop' ? '!' : '•'}</span><div><b>${esc(n.title)}</b><p>${esc(n.text)}</p>${n.breakLink ? '<button type="button" class="linkbtn" data-coach-break>Take a break first</button>' : ''}</div></li>`).join('')}</ul>`;
  const ackHtml = `<fieldset class="cx-acks"><legend>Before you confirm</legend>${ACKS.map((a) => `<label><input type="checkbox" data-coach-ack="${a.id}" ${acks[a.id] ? 'checked' : ''}> ${esc(a.text)}</label>`).join('')}</fieldset>`;
  return `<div class="mhs cx-t">${head}${tk}<h3 class="cx-h3">Pre-trade checklist</h3>${nudgeHtml}${ackHtml}
    <div class="dr-acts"><button type="button" class="btn ghost" data-coach-cancel>Skip it</button><button type="button" class="btn ${x.edge ? 'ok' : ''}" data-coach-confirm="${esc(x.id)}" ${all ? '' : 'disabled aria-disabled="true"'}>Confirm paper ${x.kind === 'coin' ? 'watch' : 'call'}</button></div>
    <p class="sh-note">${esc(COACH_NOTICE)}</p></div>`;
}
