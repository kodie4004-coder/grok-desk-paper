// Repair card for the Bots tab. PAPER ONLY, display only. It shows how close
// each benched bot is to the bench release rule in learn.js (benchRelease):
// 20+ $0 practice trades since the bench with a mean above zero after fees,
// and the last 30 also above zero, on train days only. The numbers come from
// today.json (benchRepair, written by the snapshot) and brain.json. Nothing
// here moves a weight, a bench, the gate, the holdout or the $2 size.
import { usd, sparkSvg, FAMILY, familyOf, isLossBenched } from './home-view.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const finite = (n) => typeof n === 'number' && Number.isFinite(n);
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const REPAIR_RULE = 'Back when 20+ $0 practice trades since the bench average above $0 after fees, and the last 30 do too. Train days only.';

export function shortDay(day) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(day || ''));
  return m ? `${MONTHS[Number(m[2]) - 1]} ${Number(m[3])}` : null;
}

// Rows to draw. Prefer the measured progress; fall back to the brain's bench
// list with dates only (no made-up progress) until the next snapshot writes it.
export function repairRows(today, brain) {
  const measured = Array.isArray(today?.benchRepair) ? today.benchRepair.filter((r) => r && r.id) : null;
  if (measured) return { measured: true, rows: measured };
  const ids = [...new Set(brain?.benched || [])];
  return { measured: false, rows: ids.map((id) => ({ id, since: brain?.benchedSince?.[id] || null })) };
}

export function repairStatus(row, measured = true) {
  const since = shortDay(row?.since);
  if (measured && row?.ready) return { label: 'Ready · next review', kind: 'ready' };
  if (!measured || !(row?.n > 0)) return { label: since ? `Benched · since ${since}` : 'Benched', kind: 'benched' };
  return { label: `Repair · ${row.checks}/${row.of}`, kind: row.checks >= row.of - 1 ? 'close' : 'repair' };
}

const rank = (r) => [r.ready ? 1 : 0, r.checks || 0, r.n >= r.need ? 1 : 0, finite(r.lastMean) ? r.lastMean : -99, finite(r.mean) ? r.mean : -99];
function byCloseness(a, b) {
  const x = rank(a), y = rank(b);
  for (let i = 0; i < x.length; i += 1) if (x[i] !== y[i]) return y[i] - x[i];
  return String(a.id).localeCompare(String(b.id));
}

function rowHtml(r, measured, focus) {
  const fam = familyOf({ id: r.id, family: r.family });
  const ac = (FAMILY[fam] || { color: '#8b97a6' }).color;
  const st = repairStatus(r, measured);
  const segs = measured ? `<span class="rpr-seg" role="img" aria-label="${r.checks} of ${r.of} repair checks passed">${Array.from({ length: r.of }, (_, i) => `<i class="${i < r.checks ? 'on' : ''}"></i>`).join('')}</span>` : '';
  const mini = measured ? sparkSvg(r.spark, { w: 64, h: 22, cls: 'rpr-spark' }) : '';
  const tick = (ok) => `<i class="rpr-ok ${ok ? 'y' : 'n'}" aria-label="${ok ? 'passed' : 'not yet'}">${ok ? '✓' : '○'}</i>`;
  const stat = (k, v, ok) => `<div class="rpr-stat"><small>${k}</small><b>${v}${ok == null ? '' : tick(ok)}</b></div>`;
  const notes = [];
  if (r.pinned) notes.push('Pinned at $0 until it clears every test window, even after repair.');
  if (isLossBenched(r.id, focus)) notes.push('Also on the focus loss bench.');
  const big = measured ? sparkSvg(r.spark, { w: 320, h: 64, cls: 'rpr-big', label: `${r.id}, practice since the bench, running total after fees` }) : '';
  const body = measured
    ? `<div class="rpr-stats">${stat('Practice trades', `${Number(r.n).toLocaleString('en-US')}/${r.need}`, r.n >= r.need)}${stat('Avg / trade', usd(r.mean), r.mean > 0)}${stat(`Last ${r.lastNeed}`, r.lastN >= r.lastNeed ? usd(r.lastMean) : `${r.lastN}/${r.lastNeed}`, r.lastN >= r.lastNeed && r.lastMean > 0)}${stat('Benched', shortDay(r.since) || 'not dated', null)}</div>${big ? `<div class="rpr-chart">${big}<span>practice since the bench, after fees</span></div>` : '<p class="rpr-note">No settled practice since the bench yet.</p>'}`
    : '<p class="rpr-note">Progress shows after the next snapshot.</p>';
  return `<li style="--ac:${ac}"><details class="rpr-row" data-fold="rpr-${esc(r.id)}"><summary aria-label="${esc(r.id)}, ${esc(st.label)}">
    <span class="rpr-id"><b class="rpr-name">${esc(r.id)}</b>${segs}</span>${mini || '<span class="rpr-spark" aria-hidden="true"></span>'}<span class="rpr-pill is-${st.kind}">${esc(st.label)}</span>
  </summary><div class="rpr-body">${body}${notes.map((n) => `<p class="rpr-note">${esc(n)}</p>`).join('')}</div></details></li>`;
}

export function repairCardHtml({ today, brain, focus, top = 5 } = {}) {
  const { measured, rows } = repairRows(today, brain);
  if (!rows.length) return '';
  const list = measured ? rows.slice().sort(byCloseness) : rows;
  const ready = measured ? list.filter((r) => r.ready).length : 0;
  const head = list.slice(0, top).map((r) => rowHtml(r, measured, focus)).join('');
  const rest = list.slice(top).map((r) => rowHtml(r, measured, focus)).join('');
  return `<section class="rpr" aria-label="Repair progress for benched bots">
    <div class="sec-row"><h2 class="sec">Repair</h2><span class="sec-note">${list.length} benched · ${ready} ready</span></div>
    <ul class="rpr-list">${head}</ul>
    ${rest ? `<details class="more" data-fold="rpr-all"><summary>All ${list.length} benched</summary><ul class="rpr-list">${rest}</ul></details>` : ''}
    <p class="rpr-rule">${esc(REPAIR_RULE)}</p>
  </section>`;
}
