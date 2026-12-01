// Time Machine: compounding, DCA vs lump sum, fee drag and the behavior gap.
// Rates come from data/returns.json (Damodaran, 1928-2025 yearly returns) or
// from cited figures; nothing here makes up a return. History, not a forecast.

export const ASSETS = Object.freeze(['sp500', 'baa', 'tbond', 'tbill', 'gold', 'realestate', 'smallcap']);
// Morningstar Mind the Gap 2025: the average fund dollar earned 7.0%/yr vs
// funds' 8.2% over the 10 years to 2024, a 1.2-point gap.
export const BEHAVIOR_GAP = Object.freeze({ gap: 0.012, investor: 0.07, fund: 0.082, source: 'Morningstar, Mind the Gap 2025 (10 years to 2024)', url: 'https://www.morningstar.com/content/cs-assets/v3/assets/blt9415ea4cc4157833/blt2c5c4d9171638c42/689b424311f3880edc4b4813/US%5FMind%5Fthe%5FGap%5F2025.pdf' });
// Vanguard: lump sum beat a 3-month DCA plan 68% of the time.
export const VANGUARD_LUMP = Object.freeze({ share: 0.68, source: 'Vanguard, Cost averaging: invest now or temporarily hold your cash?', url: 'https://corporate.vanguard.com/content/dam/corp/research/pdf/cost_averaging_invest_now_or_temporarily_hold_your_cash.pdf' });

// Effective monthly rate for an annual rate.
export const monthlyRate = (annual) => (1 + annual) ** (1 / 12) - 1;

// Start amount plus a monthly deposit at the end of each month, compounded
// monthly at the effective rate. Same convention as the study's
// "$200/month for 30 years at 10.02% is about $414k".
export function futureValue({ start = 0, monthly = 0, years = 30, rate = 0.07 } = {}) {
  const n = Math.round(years * 12);
  const m = monthlyRate(rate);
  const grow = (1 + m) ** n;
  const annuity = m === 0 ? n : (grow - 1) / m;
  const value = start * grow + monthly * annuity;
  const paidIn = start + monthly * n;
  return { value, paidIn, growth: value - paidIn, months: n };
}

// Year-by-year path for a chart: value at each year end.
export function growthPath({ start = 0, monthly = 0, years = 30, rate = 0.07 } = {}) {
  const out = [];
  for (let y = 0; y <= years; y++) out.push({ year: y, value: futureValue({ start, monthly, years: y, rate }).value, paidIn: start + monthly * 12 * y });
  return out;
}

// One-time amount after an annual fee taken from the return: (1 + r - f)^years.
export function feeDrag({ amount = 10000, years = 30, gross = 0.07, fees = [0.0003, 0.0025, 0.01] } = {}) {
  return fees.map((f) => ({ fee: f, value: amount * (1 + gross - f) ** years, lost: amount * ((1 + gross) ** years - (1 + gross - f) ** years) }));
}

export function behaviorGap({ amount = 10000, years = 30, fund = BEHAVIOR_GAP.fund, gap = BEHAVIOR_GAP.gap } = {}) {
  const fundValue = amount * (1 + fund) ** years;
  const investorValue = amount * (1 + fund - gap) ** years;
  return { fundValue, investorValue, lost: fundValue - investorValue };
}

// ---- the yearly dataset ------------------------------------------------------
export function seriesOf(doc, key) {
  const s = doc?.series?.[key];
  return Array.isArray(s) ? s : [];
}
export function yearsOf(doc) {
  const n = seriesOf(doc, 'sp500').length;
  return Array.from({ length: n }, (_, i) => doc.start + i);
}
// Geometric (compound) average over [from, to] inclusive.
export function geoMean(doc, key, from = doc?.start, to = doc?.end) {
  const s = seriesOf(doc, key);
  let v = 1, n = 0;
  for (let y = from; y <= to; y++) { const r = s[y - doc.start]; if (!Number.isFinite(r)) continue; v *= 1 + r; n += 1; }
  return n ? v ** (1 / n) - 1 : null;
}
export function assetStats(doc, key) {
  const s = seriesOf(doc, key);
  if (!s.length) return null;
  const mean = s.reduce((a, r) => a + r, 0) / s.length;
  const sd = Math.sqrt(s.reduce((a, r) => a + (r - mean) ** 2, 0) / (s.length - 1));
  let worst = Infinity, worstYear = null;
  s.forEach((r, i) => { if (r < worst) { worst = r; worstYear = doc.start + i; } });
  return { geo: geoMean(doc, key), sd, worst, worstYear, negShare: s.filter((r) => r < 0).length / s.length, n: s.length };
}

// A real path: `amount` invested at the start of `from`, held `years` years.
export function historyPath(doc, key, from, years, amount = 1) {
  const s = seriesOf(doc, key);
  const out = [{ year: from, value: amount }];
  let v = amount;
  for (let i = 0; i < years; i++) {
    const r = s[from - doc.start + i];
    if (!Number.isFinite(r)) break;
    v *= 1 + r;
    out.push({ year: from + i + 1, value: v });
  }
  return out;
}

// Lump sum vs spreading the same amount evenly over `spread` years (start of
// each year); the money waiting earns T-bills. Both are valued after `years`.
export function lumpVsDca(doc, key, from, years, amount = 10000, spread = 3) {
  const s = seriesOf(doc, key);
  const bill = seriesOf(doc, 'tbill');
  const at = (arr, y) => arr[y - doc.start];
  if (from < doc.start || from + years - 1 > doc.end || spread > years) return null;
  let lump = amount;
  for (let i = 0; i < years; i++) lump *= 1 + at(s, from + i);
  let invested = 0, cash = amount;
  const slice = amount / spread;
  for (let i = 0; i < years; i++) {
    if (i < spread) { invested += slice; cash -= slice; }
    invested *= 1 + at(s, from + i);
    cash *= 1 + at(bill, from + i);
  }
  const dca = invested + cash;
  return { lump, dca, lumpWins: lump > dca, diff: lump - dca };
}

// Every start year with a full window: how often the lump sum won.
export function lumpWinShare(doc, key, years = 10, spread = 3) {
  let n = 0, wins = 0;
  for (let y = doc.start; y + years - 1 <= doc.end; y++) {
    const r = lumpVsDca(doc, key, y, years, 1, spread);
    if (!r) continue;
    n += 1; wins += r.lumpWins ? 1 : 0;
  }
  return { n, wins, share: n ? wins / n : null };
}
