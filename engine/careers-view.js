// Earn tab: career explorer, education pays, skills paths and side income.
// Pure HTML; app.js binds. Every number comes from data/careers.json.
import { CAREER_CATS, EDU_FILTERS, SORTS, filterCareers, growthLabel, vsMedian, onetUrl, SIDE_PATHS } from './careers.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const usd = (n) => '$' + Math.round(n).toLocaleString('en-US');
const k = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}K` : String(n));
export const EARN_SEGS = Object.freeze([['explore', 'Careers'], ['lifepath', 'Life path'], ['resume', 'Resume'], ['paths', 'Skills'], ['side', 'Side gigs']]);
export const EARN_NOTICE = 'Pay and outlook from the U.S. Bureau of Labor Statistics. National medians; pay in your area and job will differ. Educational, not career or financial advice.';
const IRS_GIG = { name: 'IRS: Gig economy tax center', url: 'https://www.irs.gov/businesses/gig-economy-tax-center' };
const IRS_SE = { name: 'IRS: Self-employment tax (Social Security and Medicare)', url: 'https://www.irs.gov/businesses/small-businesses-self-employed/self-employment-tax-social-security-and-medicare-taxes' };
const APPR = { name: 'Apprenticeship.gov job finder (U.S. Dept. of Labor)', url: 'https://www.apprenticeship.gov/apprenticeship-job-finder' };
const link = (s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)}</a>`;

function heroHtml(doc) {
  return `<section class="sv-hero er-hero"><picture><source srcset="brand/earn-sm.webp" media="(max-width:600px)"><img src="brand/earn.webp" alt="" width="1280" height="720" decoding="async"></picture><div><p class="eyebrow">Career paths</p><h2>Grow the biggest lever: your income</h2><p class="fr-sub">${doc ? `${doc.rows.length} careers with real BLS pay and 10-year outlook. The typical U.S. job pays ${usd(doc.allMedian)}.` : 'Real BLS pay and 10-year outlook for in-demand careers.'}</p></div></section>`;
}

export function careerCardHtml(r, median, i = 0) {
  const g = growthLabel(r.growth);
  const x = vsMedian(r.pay, median);
  return `<button type="button" class="er-card" data-career="${esc(r.soc)}" style="--i:${Math.min(i, 12)}"><span class="er-top"><b>${esc(r.title)}</b><em class="er-g is-${g.k}">${r.growth > 0 ? '+' : ''}${r.growth}%</em></span><span class="er-pay">${usd(r.pay)}<small>median pay${x ? ` · ${x.toFixed(1)}× typical` : ''}</small></span><span class="er-bar"><i style="width:${Math.min(100, Math.round((r.pay / 180000) * 100))}%"></i></span><span class="er-meta"><small>${esc(r.edu)}</small><small>${k(r.openings)} openings/yr</small></span></button>`;
}

function exploreHtml(doc, f) {
  if (!doc) return '<section class="card"><p class="note">Loading careers…</p></section>';
  const list = filterCareers(doc.rows, f);
  const cats = `<div class="chips er-cats">${CAREER_CATS.map(([id, l, ic]) => `<button type="button" class="chip ${f.cat === id ? 'on' : ''}" data-er-cat="${id}" aria-pressed="${f.cat === id}"><span aria-hidden="true">${ic}</span> ${esc(l)}</button>`).join('')}</div>`;
  const sel = (name, opts, cur) => `<select data-er-sel="${name}" aria-label="${name === 'edu' ? 'Education' : 'Sort'}">${opts.map(([v, l]) => `<option value="${v}" ${cur === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  return `${cats}<div class="er-tools"><input type="search" data-er-q placeholder="Search careers" value="${esc(f.q || '')}" aria-label="Search careers">${sel('edu', EDU_FILTERS, f.edu)}${sel('sort', SORTS, f.sort)}</div>
<p class="er-count">${list.length} career${list.length === 1 ? '' : 's'} · typical U.S. job ${usd(doc.allMedian)} · average growth ${doc.allGrowth}%</p>
<div class="er-grid">${list.map((r, i) => careerCardHtml(r, doc.allMedian, i)).join('') || '<p class="note">No careers match. Try another filter.</p>'}</div>
<p class="sh-note">Sources: ${link(doc.sources.table)}; trades from the ${link(doc.sources.ooh)}. ${esc(doc.note)}</p>`;
}

function pathsHtml(doc, raise) {
  if (!doc) return '';
  const max = Math.max(...doc.eduPays.map((e) => e[1]));
  const bars = doc.eduPays.map(([l, w, u]) => `<li><span>${esc(l)}</span><i style="--w:${Math.round((w / max) * 100)}%"><b>${usd(w)}/wk</b></i><em>${u}% unemployed</em></li>`).join('');
  const nodeg = doc.rows.filter((r) => r.edu && /high school|nondegree|no formal/i.test(r.edu)).sort((a, b) => b.pay - a.pay).slice(0, 5);
  const raiseCard = raise ? `<section class="card er-raise"><h3>What a raise does to your freedom date</h3><p class="sv-lead">If you save all of an extra $300 a month from a raise or side income:</p><div class="sv-vs"><div><small>Today</small><b>${raise.now == null ? '60+ yrs' : `${raise.now.toFixed(1)} yrs`}</b><span>to your FI number</span></div><div class="g"><small>With +$300/mo saved</small><b>${raise.next == null ? '60+ yrs' : `${raise.next.toFixed(1)} yrs`}</b><span>${raise.saved != null ? `${raise.saved.toFixed(1)} years sooner` : ''}</span></div></div><p class="sh-note">Uses your roadmap numbers and the same 5% after-inflation assumption. Illustration, not a forecast.</p></section>` : '<section class="card er-raise"><h3>What a raise does to your freedom date</h3><p class="sv-lead">Set up your roadmap on Home to see how extra income moves your FI date.</p><button type="button" class="btn sm" data-go="hub">Set up roadmap</button></section>';
  return `${raiseCard}<section class="card er-edu"><h3>Education pays, on average</h3><p class="sv-lead">Median weekly earnings and unemployment by highest degree, 2025, people 25 and over.</p><ol class="er-edu-l">${bars}</ol><p class="sh-note">Source: ${link(doc.sources.edu)}. Averages hide big differences by field; apprenticeships and certificates are not counted here.</p></section>
<section class="card er-noreq"><h3>High-paying paths without a 4-year degree</h3><ul class="sv-rates">${nodeg.map((r) => `<li><span><b>${esc(r.title)}</b><small>${esc(r.edu)} · ${esc(r.training)}</small></span><em>${usd(r.pay)}</em></li>`).join('')}</ul><p class="sh-note">Find paid apprenticeships near you: ${link(APPR)}. Pay: BLS median, May 2025.</p></section>
<section class="card er-skills"><h3>Ways to level up</h3><ul class="er-steps"><li><b>Earn while you learn.</b> Apprenticeships pay you during training (electricians, plumbers and more).</li><li><b>Stack a credential.</b> Short certificates lead to jobs like HVAC tech, CDL truck driving and medical assisting.</li><li><b>Ask with data.</b> Bring the BLS median for your job to a raise talk. O*NET lists the skills each job uses.</li><li><b>Move up inside your field.</b> Many top-paying roles here (managers, nurse practitioners) build on experience in a related job.</li></ul></section>`;
}

function sideHtml() {
  return `<section class="card er-side"><h3>Side-income paths</h3><p class="sv-lead">Extra income saved is the fastest way to move your freedom date. Pay varies a lot, so we show no income figures.</p><div class="er-side-g">${SIDE_PATHS.map((s, i) => `<article style="--i:${i}"><span aria-hidden="true">${s.icon}</span><b>${esc(s.title)}</b><small>${esc(s.blurb)}</small></article>`).join('')}</div>
<div class="sv-verdict"><b>Taxes:</b> side and gig income is taxable even without a 1099. If you net $400 or more from self-employment, self-employment tax (15.3% for Social Security and Medicare) usually applies. Setting aside part of each payment helps. ${link(IRS_GIG)} · ${link(IRS_SE)}</div></section>`;
}

export function careerSheetHtml(r, doc) {
  if (!r) return '<p class="note">Career not found.</p>';
  const g = growthLabel(r.growth);
  const src = r.src === 'ooh' ? { name: `BLS Occupational Outlook Handbook: ${r.title}`, url: r.url } : doc.sources.table;
  return `<div class="mhs er-sheet"><p class="eyebrow">SOC ${esc(r.soc)}</p><h2 id="sheetTitle" class="ctl-h">${esc(r.title)}</h2>
<div class="er-sheet-pay"><b>${usd(r.pay)}</b><small>median annual pay, May 2025 · ${(r.pay / doc.allMedian).toFixed(1)}× the typical U.S. job (${usd(doc.allMedian)})</small></div>
<dl class="er-dl"><div><dt>10-year growth</dt><dd class="is-${g.k}">${r.growth > 0 ? '+' : ''}${r.growth}%<small>${esc(g.t)}</small></dd></div><div><dt>Openings per year</dt><dd>${r.openings.toLocaleString('en-US')}</dd></div><div><dt>Jobs today</dt><dd>${r.jobs.toLocaleString('en-US')}</dd></div><div><dt>Entry education</dt><dd>${esc(r.edu)}</dd></div><div><dt>Training</dt><dd>${esc(r.training)}</dd></div><div><dt>Related experience</dt><dd>${esc(r.exp)}</dd></div></dl>
<p class="sh-note">Sources: ${link(src)} · <a href="${esc(onetUrl(r.soc))}" target="_blank" rel="noopener">O*NET OnLine: skills, tasks and training</a>${/apprenticeship/i.test(r.training) ? ` · ${link(APPR)}` : ''}</p>
<p class="sh-note">National median; half of workers earn more, half less. Educational, not career advice.</p></div>`;
}

export function earnHtml({ seg = 'explore', doc, filters = {}, raise = null, custom = null }) {
  const f = { cat: 'all', edu: 'any', sort: 'pay', q: '', ...filters };
  const tabs = `<div class="seg sv-tabs" role="tablist">${EARN_SEGS.map(([id, l]) => `<button type="button" role="tab" data-earn-seg="${id}" class="${seg === id ? 'on' : ''}" aria-selected="${seg === id}">${esc(l)}</button>`).join('')}</div>`;
  const body = custom != null ? custom : seg === 'paths' ? pathsHtml(doc, raise) : seg === 'side' ? sideHtml() : exploreHtml(doc, f);
  return `${custom != null ? '' : heroHtml(doc)}${tabs}${body}<p class="mh-notice">${esc(EARN_NOTICE)}</p>`;
}
