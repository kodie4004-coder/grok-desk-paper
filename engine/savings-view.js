// Save tab: budget, emergency fund, high-yield savings, debt payoff and
// savings challenges. Pure HTML from engine/savings.js; app.js binds.
import { budgetSplit, emergencyPlan, hysaCompare, payoffCompare, CHALLENGES, challengeProgress, FDIC_SAVINGS } from './savings.js';
import { ACADEMY_SOURCES as S } from './academy-content.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const usd = (n) => (n < 0 ? '−' : '') + '$' + Math.round(Math.abs(n)).toLocaleString('en-US');
const srcLink = (s) => (s ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)}</a>` : '');
export const SAVE_SEGS = Object.freeze([['budget', 'Budget'], ['emergency', 'Emergency'], ['hysa', 'High-yield'], ['debt', 'Debt payoff'], ['challenges', 'Challenges']]);
export const SAVE_NOTICE = 'Planners use your numbers and simple math. Educational, not financial advice.';
const FDIC_INS = { name: 'FDIC: Deposit insurance, $250,000 per depositor, per bank, per category', url: 'https://www.fdic.gov/resources/deposit-insurance' };
const num = (name, val, label, { step = 1, min = 0, max = '' } = {}) => `<label class="sv-in"><span>${esc(label)}</span><input data-sv-in="${name}" type="number" inputmode="decimal" min="${min}" ${max !== '' ? `max="${max}"` : ''} step="${step}" value="${val == null ? '' : esc(Math.round(val * 100) / 100)}"></label>`;

function heroHtml() {
  return `<section class="sv-hero"><picture><source srcset="brand/save-sm.webp" media="(max-width:600px)"><img src="brand/save.webp" alt="" width="1280" height="720" decoding="async"></picture><div><p class="eyebrow">Smart savings</p><h2>Make every dollar a step forward</h2><p class="fr-sub">Plan a budget, build a cushion, earn more on cash and get out of debt faster.</p></div></section>`;
}
function bar(parts) {
  return `<div class="sv-stack">${parts.map(([v, cls, l]) => `<i class="${cls}" style="flex:${Math.max(0.0001, v)}" title="${esc(l)}"></i>`).join('')}</div>`;
}

function budgetHtml({ profile }) {
  const b = budgetSplit(profile.takeHome || 0, profile.spend);
  const has = b.takeHome > 0;
  const gap = has && b.spend != null ? b.save - b.saveNow : null;
  return `<section class="card sv-card"><h3>50/30/20 budget</h3><p class="sv-lead">A starting split: half for needs, 30% for wants, 20% for saving and debt payoff.</p>
<div class="sv-grid">${num('takeHome', profile.takeHome, 'Take-home / month')}${num('spend', profile.spend, 'Spending / month')}</div>
${has ? `${bar([[b.needs, 'n', 'Needs'], [b.wants, 'w', 'Wants'], [b.save, 's', 'Save']])}
<ul class="sv-legend"><li class="n"><b>${usd(b.needs)}</b> Needs <small>rent, groceries, insurance, minimum payments</small></li><li class="w"><b>${usd(b.wants)}</b> Wants <small>eating out, streaming, trips</small></li><li class="s"><b>${usd(b.save)}</b> Save <small>emergency fund, extra debt payments, investing</small></li></ul>
${gap != null ? `<p class="sv-verdict ${gap <= 0 ? 'g' : ''}">${gap <= 0 ? `You save ${usd(b.saveNow)} a month, at or above the 20% line. Nice.` : `You save ${usd(Math.max(0, b.saveNow))} a month. Finding ${usd(gap)} more reaches the 20% line.`}</p>` : ''}` : '<p class="note">Type your take-home pay to see the split.</p>'}
<p class="sh-note">The 50/30/20 split is a rule of thumb, not a law. Source: ${srcLink(S.cfpbBudget)}</p></section>`;
}

function emergencyHtml({ profile, cash, store }) {
  const months = store.months || 3;
  const monthly = Math.max(0, (profile.takeHome || 0) - (profile.spend || 0));
  const e = emergencyPlan({ spend: profile.spend || 0, cash, monthly: store.efMonthly ?? monthly, months });
  return `<section class="card sv-card"><h3>Emergency fund</h3><p class="sv-lead">A cash cushion for job loss, car repairs or medical bills, so a surprise does not become debt.</p>
<div class="sv-grid">${num('spend', profile.spend, 'Spending / month')}${num('cash', cash, 'Cash saved now')}${num('efMonthly', store.efMonthly ?? monthly, 'Add per month')}</div>
<div class="seg sv-seg" role="group" aria-label="Target">${[3, 6].map((m) => `<button type="button" data-sv-months="${m}" class="${months === m ? 'on' : ''}" aria-pressed="${months === m}">${m} months</button>`).join('')}</div>
${e.target > 0 ? `<div class="sv-big"><b>${usd(e.target)}</b><small>target · ${months} × ${usd(profile.spend)}</small></div><div class="fr-bar"><i style="width:${Math.round(e.pct * 100)}%"></i></div>
<p class="sv-verdict ${e.need <= 0 ? 'g' : ''}">${e.need <= 0 ? 'Fully funded. Keep it in a high-yield account.' : e.months == null ? `${usd(e.need)} to go. Set a monthly amount to see a date.` : `${usd(e.need)} to go: about ${e.months} month${e.months === 1 ? '' : 's'} at ${usd(store.efMonthly ?? monthly)} a month.`}</p>` : '<p class="note">Type your monthly spending to size the fund.</p>'}
<p class="sh-note">Three to six months of expenses is a common target. Source: ${srcLink(S.cfpbEmergency)}</p></section>`;
}

function hysaHtml({ store, rates }) {
  const hy = rates.hysa;
  const bal = store.hyBal ?? 5000;
  const add = store.hyAdd ?? 200;
  const c = hy ? hysaCompare(bal, { hysa: hy.rate, months: 12, monthly: add }) : null;
  const rows = rates.rows.map((r) => `<li><span><b>${esc(r.label)}</b><small>${esc(r.source)}</small></span><em>${r.rate.toFixed(2)}%</em></li>`).join('');
  return `<section class="card sv-card"><h3>High-yield savings</h3><p class="sv-lead">Where your cash sits matters. The average savings account pays a fraction of the best online banks.</p>
<div class="sv-grid">${num('hyBal', bal, 'Balance')}${num('hyAdd', add, 'Add per month')}</div>
${c ? `<div class="sv-vs"><div class="g"><small>Top high-yield ${hy.rate.toFixed(2)}% APY</small><b>+${usd(c.hysa.interest)}</b><span>interest in 12 months</span></div><div><small>National average ${FDIC_SAVINGS.rate.toFixed(2)}%</small><b>+${usd(c.national.interest)}</b><span>interest in 12 months</span></div></div>
<p class="sv-verdict g">Moving it could earn about <b>${usd(c.extra)}</b> more this year, if the rate holds. Rates change often.</p>` : '<p class="note">Loading today\'s rates…</p>'}
<ul class="sv-rates">${rows}<li><span><b>National average savings</b><small>${esc(FDIC_SAVINGS.name)}</small></span><em>${FDIC_SAVINGS.rate.toFixed(2)}%</em></li></ul>
<p class="sh-note">Check that a bank is FDIC insured (or NCUA for credit unions). ${srcLink(FDIC_INS)} · <a href="${esc(FDIC_SAVINGS.url)}" target="_blank" rel="noopener">FDIC national rates</a>. Not a recommendation of any bank.</p></section>`;
}

function debtHtml({ store, acctDebts }) {
  const debts = store.debts.length ? store.debts : acctDebts;
  const fromAccts = !store.debts.length && acctDebts.length;
  const c = debts.length ? payoffCompare(debts, store.extra) : null;
  const rows = debts.map((d, i) => `<li><span><b>${esc(d.name)}</b><small>${usd(d.balance)} · ${Number(d.apr).toFixed(1)}% APR · min ${usd(d.min || Math.max(25, d.balance * 0.02))}</small></span>${fromAccts ? '' : `<button type="button" class="linkish" data-sv-deldebt="${i}" aria-label="Remove ${esc(d.name)}">✕</button>`}</li>`).join('');
  const res = (r, name, blurb) => `<div class="${name === 'Avalanche' ? 'g' : ''}"><small>${name}</small><b>${r.ok ? `${r.months} mo` : '50+ yrs'}</b><span>${usd(r.interest)} interest</span><em>${esc(blurb)}</em></div>`;
  return `<section class="card sv-card"><h3>Debt payoff planner</h3><p class="sv-lead">Pay every minimum, then throw the extra at one debt at a time.</p>
<ul class="sv-debts">${rows || '<li class="note">No debts yet. Add one below, or add debts with an APR under Accounts.</li>'}</ul>${fromAccts ? '<p class="sh-note">From your Accounts. Minimums estimated at 2% of balance ($25 floor) until you add your own below.</p>' : ''}
<form class="sv-add" data-sv-adddebt><input name="name" placeholder="Name" maxlength="30" required aria-label="Debt name"><input name="balance" type="number" min="1" step="1" placeholder="Balance $" required aria-label="Balance"><input name="apr" type="number" min="0" max="99" step="0.01" placeholder="APR %" required aria-label="APR"><input name="min" type="number" min="0" step="1" placeholder="Min $/mo" aria-label="Minimum payment"><button class="btn sm" type="submit">Add</button></form>
<div class="sv-grid">${num('extra', store.extra, 'Extra per month')}</div>
${c ? `<div class="sv-vs">${res(c.avalanche, 'Avalanche', 'Highest APR first')}${res(c.snowball, 'Snowball', 'Smallest balance first')}</div>
<p class="sv-verdict">${c.saved > 0.5 ? `Avalanche saves about <b>${usd(c.saved)}</b> in interest. Snowball gives quicker early wins, which helps some people stick with it.` : 'Both orders cost about the same here. Pick the one you will stick with.'}</p>
<p class="sh-note">Payoff order (avalanche): ${c.avalanche.order.map(esc).join(' → ')}</p>` : ''}
<p class="sh-note">Assumes fixed APRs and no new charges. Source: ${srcLink(S.cfpbDebt)}</p></section>`;
}

function challengesHtml({ store }) {
  const cards = CHALLENGES.map((c) => {
    const p = challengeProgress(c, store.challenges[c.id]);
    const cells = Array.from({ length: c.steps }, (_, i) => `<button type="button" class="sv-cell ${store.challenges[c.id]?.done.includes(i) ? 'on' : ''}" data-sv-step="${c.id}:${i}" aria-pressed="${!!store.challenges[c.id]?.done.includes(i)}" aria-label="${esc(c.unit)} ${i + 1}">${c.id === 'week52' ? i + 1 : ''}</button>`).join('');
    return `<article class="sv-ch ${p.n === p.steps ? 'is-done' : ''}"><header><span class="sv-ch-i" aria-hidden="true">${c.icon}</span><div><b>${esc(c.title)}</b><small>${esc(c.blurb)}</small></div><em>${p.n}/${p.steps}</em></header><div class="fr-bar"><i style="width:${Math.round(p.pct * 100)}%"></i></div><div class="sv-cells ${c.steps > 20 ? 'is-dense' : ''}">${cells}</div>${c.id === 'week52' ? `<p class="sv-kept">Saved so far: <b>${usd(p.saved)}</b></p>` : `<form class="sv-kept" data-sv-kept="${c.id}"><span>Kept: <b>${usd(p.saved)}</b></span><input name="v" type="number" min="1" step="1" placeholder="+ $" aria-label="Add amount kept"><button class="btn sm" type="submit">Log</button></form>`}</article>`;
  }).join('');
  return `<section class="card sv-card"><h3>Savings challenges</h3><p class="sv-lead">Small, game-like habits. Tap a square when you finish a step. Progress stays on this device.</p><div class="sv-chs">${cards}</div></section>`;
}

export function saveHtml({ seg = 'budget', profile = {}, cash = 0, store, rates, acctDebts = [], challenges = null }) {
  const tabs = `<div class="seg sv-tabs" role="tablist">${SAVE_SEGS.map(([k, l]) => `<button type="button" role="tab" data-save-seg="${k}" class="${seg === k ? 'on' : ''}" aria-selected="${seg === k}">${esc(l)}</button>`).join('')}</div>`;
  if (seg === 'challenges' && challenges) return `${challenges.hero}${tabs}${challenges.body}<p class="mh-notice">${esc(SAVE_NOTICE)}</p>`;
  const body = seg === 'emergency' ? emergencyHtml({ profile, cash, store }) : seg === 'hysa' ? hysaHtml({ store, rates }) : seg === 'debt' ? debtHtml({ store, acctDebts }) : seg === 'challenges' ? challengesHtml({ store }) : budgetHtml({ profile });
  return `${heroHtml()}${tabs}${body}<p class="mh-notice">${esc(SAVE_NOTICE)}</p>`;
}
