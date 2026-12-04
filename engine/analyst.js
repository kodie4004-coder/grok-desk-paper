// Analyst view and money moves, in plain English, from data already in the
// repo: daily ETF closes (portfolio-prices.json), Treasury curve and CPI
// (live, cached), curated cash rates and Damodaran's 1928–2025 returns.
// Pure functions. General education, never personal advice.
import { seriesFor, TICKERS } from './portfolio.js';

const finite = (n) => typeof n === 'number' && Number.isFinite(n);
const pct = (x, d = 1) => `${x >= 0 ? '+' : '−'}${Math.abs(x * 100).toFixed(d)}%`;
export const ANALYST_NOTICE = 'Plain-English reads of public data. History and today\'s numbers, not forecasts. General education, not personal financial advice.';
export const MOVES_NOTICE = 'General money moves people often consider, with the math shown. Not personal advice: your goals, taxes and timeline matter. Paper only for anything market-based.';

export function tickerStats(doc, t) {
  const rows = seriesFor(doc, t);
  if (rows.length < 40) return null;
  const last = rows[rows.length - 1];
  const back = (n) => (rows.length > n ? last.c / rows[rows.length - 1 - n].c - 1 : null);
  const yearAgoDay = new Date(Date.parse(last.d) - 365 * 86400e3).toISOString().slice(0, 10);
  const ya = rows.find((r) => r.d >= yearAgoDay);
  const yr = rows.filter((r) => r.d >= yearAgoDay);
  const hi = Math.max(...yr.map((r) => r.c));
  const rets = rows.slice(1).map((r, i) => Math.log(r.c / rows[i].c));
  const sd = (a) => { if (a.length < 10) return null; const m = a.reduce((x, y) => x + y, 0) / a.length; return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / (a.length - 1) * 252); };
  return { t, last: last.c, asOf: last.d, r1m: back(21), r3m: back(63), r12: ya ? last.c / ya.c - 1 : null, fromHigh: last.c / hi - 1, vol30: sd(rets.slice(-30)), volAll: sd(rets), source: doc.tickers[t].source };
}

export function longRun(returnsDoc) {
  const s = returnsDoc?.series;
  if (!s?.sp500?.length) return null;
  const geo = (a) => Math.exp(a.reduce((x, y) => x + Math.log(1 + y), 0) / a.length) - 1;
  const out = {};
  for (const k of ['sp500', 'tbond', 'tbill', 'gold', 'cpi']) if (Array.isArray(s[k]) && s[k].length > 20) out[k] = geo(s[k]);
  const sp = s.sp500;
  const worst = Math.min(...sp);
  return { ...out, years: sp.length, start: returnsDoc.start, end: returnsDoc.end, down: sp.filter((x) => x < 0).length, worst, worstYear: returnsDoc.start + sp.indexOf(worst), source: returnsDoc.source, url: returnsDoc.url };
}

// Market brief: each line is a fact with its tone and source.
export function marketBrief({ priceDoc, t3m = null, t10y = null, cpiYoy = null, hysa = null } = {}) {
  const out = [];
  const vti = tickerStats(priceDoc, 'VTI');
  if (vti && finite(vti.r12)) {
    const near = vti.fromHigh > -0.03;
    out.push({ id: 'stocks', icon: '▲', k: 'US stocks', tone: vti.r12 >= 0 ? 'up' : 'dn', head: `${pct(vti.r12)} over 12 months`, text: `The total US market (VTI) is ${pct(vti.r12)} on price over the past year and ${near ? 'near its 52-week high' : `${Math.abs(vti.fromHigh * 100).toFixed(1)}% below its 52-week high`}. Past month: ${finite(vti.r1m) ? pct(vti.r1m) : '–'}.`, src: `${vti.source}, close ${vti.asOf}` });
    if (finite(vti.vol30) && finite(vti.volAll)) {
      const calm = vti.vol30 < vti.volAll * 0.85, rough = vti.vol30 > vti.volAll * 1.2;
      out.push({ id: 'vol', icon: '≈', k: 'Swings', tone: rough ? 'dn' : calm ? 'up' : 'flat', head: rough ? 'Choppier than usual' : calm ? 'Calmer than usual' : 'Normal swings', text: `Daily moves over the last 30 trading days work out to about ${(vti.vol30 * 100).toFixed(0)}% a year, versus ${(vti.volAll * 100).toFixed(0)}% over the full ${Math.round(seriesFor(priceDoc, 'VTI').length / 252 * 10) / 10}-year window.`, src: `${vti.source}, close ${vti.asOf}` });
    }
  }
  const qqq = tickerStats(priceDoc, 'QQQ');
  if (vti && qqq && finite(qqq.r12) && finite(vti.r12)) {
    const gap = qqq.r12 - vti.r12;
    out.push({ id: 'tech', icon: '⌘', k: 'Big tech', tone: 'flat', head: `${gap >= 0 ? 'Led' : 'Lagged'} by ${Math.abs(gap * 100).toFixed(1)} pts`, text: `The Nasdaq-100 (QQQ) is ${pct(qqq.r12)} over 12 months versus ${pct(vti.r12)} for the whole market. ${Math.abs(gap) > 0.05 ? 'A gap this big means a handful of giant companies are driving results.' : 'Close together: gains are broad, not just a few giants.'}`, src: `${qqq.source}, close ${qqq.asOf}` });
  }
  const vx = tickerStats(priceDoc, 'VXUS');
  if (vti && vx && finite(vx.r12)) out.push({ id: 'intl', icon: '◍', k: 'International', tone: vx.r12 >= vti.r12 ? 'up' : 'flat', head: `${pct(vx.r12)} over 12 months`, text: `Stocks outside the US (VXUS) ${vx.r12 >= vti.r12 ? 'beat' : 'trailed'} US stocks over the past year. Leadership rotates; that is the case for owning both.`, src: `${vx.source}, close ${vx.asOf}` });
  const bnd = tickerStats(priceDoc, 'BND');
  if (bnd && finite(bnd.r12)) out.push({ id: 'bonds', icon: '▤', k: 'Bonds', tone: bnd.r12 >= 0 ? 'up' : 'dn', head: `${pct(bnd.r12)} on price`, text: `The total bond market (BND) is ${pct(bnd.r12)} on price over 12 months; interest paid comes on top.${finite(t10y) ? ` The 10-year Treasury yields ${t10y.toFixed(2)}%.` : ''}`, src: `${bnd.source}, close ${bnd.asOf}` });
  const gld = tickerStats(priceDoc, 'GLD');
  if (gld && finite(gld.r12)) out.push({ id: 'gold', icon: '◆', k: 'Gold', tone: gld.r12 >= 0 ? 'up' : 'dn', head: `${pct(gld.r12)} over 12 months`, text: `Gold (GLD) is ${pct(gld.r12)} over the past year. It pays no income and can swing hard both ways.`, src: `${gld.source}, close ${gld.asOf}` });
  if (finite(t3m) && finite(t10y)) {
    const sp = t10y - t3m;
    out.push({ id: 'curve', icon: '⌒', k: 'Yield curve', tone: sp < 0 ? 'dn' : 'flat', head: sp < 0 ? `Inverted by ${Math.abs(sp).toFixed(2)} pts` : `Normal, +${sp.toFixed(2)} pts`, text: sp < 0 ? `The 3-month bill (${t3m.toFixed(2)}%) pays more than the 10-year (${t10y.toFixed(2)}%). Inversions came before several past recessions, but they are a poor timing tool.` : `The 10-year (${t10y.toFixed(2)}%) pays more than the 3-month bill (${t3m.toFixed(2)}%), the usual shape.`, src: 'U.S. Treasury daily par yield curve' });
  }
  if (finite(hysa) && finite(cpiYoy)) {
    const real = hysa - cpiYoy;
    out.push({ id: 'cash', icon: '◎', k: 'Cash vs inflation', tone: real > 0 ? 'up' : 'dn', head: `${real >= 0 ? '+' : '−'}${Math.abs(real).toFixed(1)} pts real`, text: `A top high-yield savings account pays ${hysa.toFixed(2)}% while inflation runs ${cpiYoy.toFixed(1)}% a year, so cash there ${real > 0 ? 'is beating' : 'is losing to'} inflation before tax. The average savings account (0.39%) is not.`, src: 'Bankrate (Dec 1, 2026), BLS CPI, FDIC national rate' });
  }
  return out;
}

// Your money, analyzed from your own numbers on this device.
export function personalRead({ nw, profile, priciest, hysa = null, lr = null } = {}) {
  const out = [];
  const spend = profile?.spend || 0;
  if (nw?.count) {
    const months = spend ? nw.by.cash / spend : null;
    if (months != null) out.push({ id: 'cushion', tone: months >= 3 ? 'up' : 'dn', head: `${months.toFixed(1)} months of cash`, text: months >= 6 ? 'More than six months of spending in cash. Cash beyond your cushion may be doing little; compare its rate on the Save tab.' : months >= 3 ? 'Within the common 3 to 6 month range.' : 'Below the common 3-month cushion. Building it first protects every other plan.' });
    const inv = nw.by.investments + nw.by.crypto;
    if (nw.assets > 0) out.push({ id: 'mix', tone: 'flat', head: `${Math.round((inv / nw.assets) * 100)}% invested`, text: `${Math.round((nw.by.cash / nw.assets) * 100)}% cash, ${Math.round((inv / nw.assets) * 100)}% investments and crypto, ${Math.round((nw.by.asset / nw.assets) * 100)}% other assets.${nw.by.crypto > inv * 0.3 && nw.by.crypto > 0 ? ' Crypto is a large slice; it can drop 50% or more.' : ''}` });
  }
  if (priciest && (priciest.rate ?? 0) > 0) {
    const beat = lr?.sp500 ? priciest.rate / 100 > lr.sp500 : priciest.rate >= 8;
    out.push({ id: 'debt', tone: beat ? 'dn' : 'flat', head: `${priciest.name}: ${priciest.rate}% APR`, text: beat ? `That rate is above the long-run stock average (${(lr.sp500 * 100).toFixed(1)}% a year compounded, ${lr.start}–${lr.end}). Paying it down is a guaranteed return at that rate.` : 'A lower-rate debt. Paying it early is safe but may matter less than investing on schedule.' });
  }
  if (profile?.takeHome) {
    const r = (profile.takeHome - profile.spend) / profile.takeHome;
    out.push({ id: 'rate', tone: r >= 0.2 ? 'up' : r >= 0.1 ? 'flat' : 'dn', head: `Saving ${Math.round(r * 100)}%`, text: r >= 0.2 ? 'At or above the 20% line in the 50/30/20 guide.' : `The 50/30/20 guide puts saving at 20%. Each extra 5% cuts years off your FI date.` });
  }
  return out;
}

// Money moves with after-fee math and a plain risk label.
const ER = (t) => TICKERS.find((x) => x.t === t)?.er ?? null;
export function feeDrag(amount, years, gross, fee) {
  const a = amount * Math.pow(1 + gross - fee, years);
  return a;
}
export function moneyMovesList({ hysa = null, national = 0.39, t3m = null, cardApr = null, lr = null, priceDoc = null, debt = null } = {}) {
  const moves = [];
  if (finite(hysa)) moves.push({ id: 'hysa', title: 'Move idle cash to high-yield savings', risk: 'Very low', riskK: 1, horizon: 'Any time', math: `$10,000 earns about $${Math.round(10000 * hysa / 100).toLocaleString('en-US')} a year at ${hysa.toFixed(2)}% vs $${Math.round(10000 * national / 100)} at the ${national}% national average. No fees at most online banks; interest is taxed as income.`, why: 'FDIC insurance covers up to $250,000 per depositor, per bank, per ownership category.', src: { name: 'FDIC national rates; Bankrate top HYSA', url: 'https://www.fdic.gov/national-rates-and-rate-caps' }, go: { tab: 'save', seg: 'hysa', label: 'Plan it' } });
  if (finite(cardApr)) moves.push({ id: 'debt', title: debt ? `Pay down ${debt.name}` : 'Pay down credit card debt first', risk: 'None', riskK: 0, horizon: 'Now', math: `Every $1,000 paid off at ${Number(debt?.rate || cardApr).toFixed(2)}% APR saves about $${Math.round(10 * (debt?.rate || cardApr))} a year in interest. That is a guaranteed, after-tax "return".`, why: debt ? 'From your accounts on this device.' : `The average card that charges interest is at ${cardApr.toFixed(2)}% APR.`, src: { name: 'Federal Reserve G.19 consumer credit', url: 'https://www.federalreserve.gov/releases/g19/current/default.htm' }, go: { tab: 'save', seg: 'debt', label: 'Payoff planner' } });
  if (finite(t3m)) moves.push({ id: 'tbill', title: 'Short-term Treasury bills', risk: 'Very low', riskK: 1, horizon: '4 to 52 weeks', math: `The 3-month bill yields ${t3m.toFixed(2)}%. $10,000 for a year at that rate is about $${Math.round(10000 * t3m / 100).toLocaleString('en-US')} before federal tax. No fee buying direct at TreasuryDirect.`, why: 'Backed by the U.S. government. Interest is exempt from state and local income tax.', src: { name: 'TreasuryDirect: Treasury bills', url: 'https://www.treasurydirect.gov/marketable-securities/treasury-bills/' }, go: { tab: 'grow', seg: 'rates', label: 'See rates' } });
  const vti = tickerStats(priceDoc, 'VTI');
  if (lr?.sp500) {
    const g = lr.sp500, cheap = feeDrag(10000, 30, g, (ER('VTI') ?? 0.03) / 100), pricey = feeDrag(10000, 30, g, 0.01);
    moves.push({ id: 'index', title: 'Low-cost total-market index fund', risk: 'High short term, lower over decades', riskK: 3, horizon: '5+ years', math: `$10,000 for 30 years at the ${lr.start}–${lr.end} S&P 500 average (${(g * 100).toFixed(1)}% a year compounded, about ${(((1 + g) / (1 + (lr.cpi || 0)) - 1) * 100).toFixed(1)}% after inflation): about $${Math.round(cheap / 1000).toLocaleString('en-US')}K with a 0.03% fee vs $${Math.round(pricey / 1000).toLocaleString('en-US')}K with a 1% fee. History, not a promise.`, why: `${lr.down} of ${lr.years} years were down; the worst was ${(lr.worst * 100).toFixed(0)}% (${lr.worstYear}).${vti ? ` VTI: ${vti.r12 != null ? pct(vti.r12) : '–'} last 12 months.` : ''}`, src: { name: 'Damodaran, NYU Stern historical returns; Investor.gov on fees', url: lr.url }, go: { tab: 'grow', seg: 'portfolios', label: 'Practice on paper' } });
    if (lr.tbond) moves.push({ id: 'bonds', title: 'Bond index fund to steady a portfolio', risk: 'Low to medium', riskK: 2, horizon: '3+ years', math: `10-year Treasuries averaged ${(lr.tbond * 100).toFixed(1)}% a year compounded (${lr.start}–${lr.end}) vs ${(g * 100).toFixed(1)}% for stocks: lower return, smaller swings. A broad bond ETF costs about ${(ER('BND') ?? 0.03)}% a year.`, why: 'Bond prices fall when rates rise, as in 2022.', src: { name: 'Damodaran, NYU Stern historical returns', url: lr.url }, go: { tab: 'grow', seg: 'time', label: 'Time machine' } });
  }
  moves.push({ id: 'paper', title: 'Practice trades on paper first', risk: 'Speculative', riskK: 4, horizon: 'Practice', math: 'The Trade coach shows each idea after fees: Kalshi charges 0.07 × contracts × price × (1 − price); coin picks assume 1.25% each way plus slippage. Most ideas have no proven edge, and it says so.', why: 'Paper money only. Nothing in the app can place a real order.', src: { name: 'Kalshi fee schedule', url: 'https://kalshi.com/docs/kalshi-fee-schedule.pdf' }, go: { tab: 'coach', label: 'Open Trade coach' } });
  return moves.sort((a, b) => a.riskK - b.riskK);
}
