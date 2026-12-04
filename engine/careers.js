// Career explorer: real BLS pay and outlook rows from data/careers.json
// (Employment Projections 2025–35, May 2025 median pay; trades from the
// Occupational Outlook Handbook). Pure filters and ranking.
export const CAREER_CATS = Object.freeze([
  ['all', 'All', '✦'], ['trades', 'Skilled trades', '⚒'], ['tech', 'Tech', '⌘'], ['health', 'Health', '✚'], ['business', 'Business & finance', '◆'],
  ['engineering', 'Engineering', '⚙'], ['education', 'Education', '✎'], ['legal', 'Legal', '§'], ['creative', 'Creative', '✺'], ['service', 'Service & safety', '☗'],
]);
export const EDU_FILTERS = Object.freeze([['any', 'Any education'], ['nodegree', 'No degree needed'], ['assoc', 'Up to associate\'s'], ['bach', 'Up to bachelor\'s'], ['adv', 'Advanced degree']]);
export const SORTS = Object.freeze([['pay', 'Top pay'], ['growth', 'Fastest growth'], ['openings', 'Most openings']]);

export function eduRank(edu = '') {
  const e = String(edu).toLowerCase();
  if (/no formal|high school/.test(e)) return 1;
  if (/postsecondary nondegree|some college/.test(e)) return 2;
  if (/associate/.test(e)) return 3;
  if (/bachelor/.test(e)) return 4;
  if (/master/.test(e)) return 5;
  if (/doctoral|professional/.test(e)) return 6;
  return 0;
}
const EDU_MAX = { any: 9, nodegree: 2, assoc: 3, bach: 4 };

export function validCareers(doc) {
  return !!doc && Array.isArray(doc.rows) && doc.rows.length > 10 && doc.rows.every((r) => r.soc && r.title && Number.isFinite(r.pay) && Number.isFinite(r.growth));
}

export function filterCareers(rows = [], { cat = 'all', edu = 'any', sort = 'pay', q = '' } = {}) {
  const needle = String(q || '').trim().toLowerCase();
  const out = rows.filter((r) => (cat === 'all' || r.cat === cat)
    && (edu === 'adv' ? eduRank(r.edu) >= 5 : eduRank(r.edu) <= (EDU_MAX[edu] ?? 9))
    && (!needle || r.title.toLowerCase().includes(needle)));
  const key = sort === 'growth' ? 'growth' : sort === 'openings' ? 'openings' : 'pay';
  return out.sort((a, b) => b[key] - a[key] || b.pay - a.pay);
}

// BLS Occupational Outlook Handbook wording for 2025–35 projections.
export function growthLabel(g) {
  if (g >= 7) return { k: 'hot', t: 'Much faster than average' };
  if (g >= 5) return { k: 'up', t: 'Faster than average' };
  if (g >= 2) return { k: 'flat', t: 'As fast as average' };
  if (g >= 0) return { k: 'slow', t: 'Slower than average' };
  return { k: 'down', t: 'Decline' };
}
export const vsMedian = (pay, median) => (median > 0 ? pay / median : null);
export const onetUrl = (soc) => `https://www.onetonline.org/link/summary/${encodeURIComponent(soc)}.00`;

// "What a raise does": years to FI now vs saving all of an extra amount a month.
export function raiseEffect(plan, extraMonthly, yearsFn) {
  if (!plan?.ready) return null;
  const start = Math.max(0, plan.nw.net);
  const yearly = Math.max(0, plan.monthlySave * 12);
  const now = yearsFn(start, yearly, plan.fi, plan.r);
  const next = yearsFn(start, yearly + extraMonthly * 12, plan.fi, plan.r);
  return { now, next, saved: now != null && next != null ? now - next : null };
}

// Side-income ideas. No income figures: pay varies too much to state honestly.
export const SIDE_PATHS = Object.freeze([
  { id: 'tutor', icon: '✎', title: 'Tutoring or teaching a skill', blurb: 'Teach what you know: a school subject, an instrument, software. Low startup cost.' },
  { id: 'freelance', icon: '⌘', title: 'Freelance work', blurb: 'Design, writing, editing, web or bookkeeping projects for small businesses.' },
  { id: 'trade', icon: '⚒', title: 'Handy or trade side jobs', blurb: 'Assembly, small repairs, yard work. Some work needs a license in your state.' },
  { id: 'resell', icon: '♻', title: 'Reselling and crafts', blurb: 'Sell things you make or flip. Track your costs so you know real profit.' },
  { id: 'drive', icon: '⇢', title: 'Rides and deliveries', blurb: 'Flexible hours, but fuel, insurance and wear on your car eat into pay.' },
  { id: 'care', icon: '♥', title: 'Pet sitting and child care', blurb: 'Steady local demand. Check rules and insurance where you live.' },
]);
