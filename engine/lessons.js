// Learn track: short lessons with a quiz, all from the money-hub study (sourced).
// Passing a quiz awards XP into the trainer book and counts as a streak day.

export const LESSON_XP = 10;
export const LESSONS = Object.freeze([
  { id: 'emergency', title: 'Emergency fund first', icon: '▤', points: ['Keep 3-6 months of bills in cash before taking risk.', 'Top savings paid 4.40% APY and 3-month T-bills 4.32% around Dec 1, 2026.', 'The buffer means a bad month never forces a sale at a loss.'],
    q: 'Why hold cash before investing?', options: ['It earns the most', 'So you never have to sell in a drop', 'Banks require it'], answer: 1, source: { name: 'Bankrate; Treasury yield curve (Nov 30)', url: 'https://www.bankrate.com/banking/savings/best-high-yield-interests-savings-accounts/', asOf: '2026-12-01' } },
  { id: 'debt', title: 'Debt first', icon: '✂', points: ['Cards charging interest averaged 22.36% APR in Q3 2026.', 'Paying one off is a guaranteed 22% "return".', 'No avenue in this app reliably beats that.'],
    q: 'A card charges 22% and an index fund averaged 10%. Better first move?', options: ['Invest in the fund', 'Pay off the card', 'Split 50/50'], answer: 1, source: { name: 'Federal Reserve G.19', url: 'https://www.federalreserve.gov/releases/g19/current/default.htm', asOf: '2026-11-06' } },
  { id: 'index', title: 'Index funds', icon: '▲', points: ['Own every company in one fund.', 'S&P 500: 10.02%/yr 1928-2025, but negative in 27% of years.', '89.93% of large-cap funds trailed the index over 15 years.'],
    q: 'Most active large-cap funds over 15 years…', options: ['Beat the index', 'Trailed the index', 'Matched it exactly'], answer: 1, source: { name: 'SPIVA U.S. YE2025; Damodaran', url: 'https://www.spglobal.com/spdji/en/documents/spiva/spiva-us-year-end-2025.pdf', asOf: '2025-12' } },
  { id: 'fees', title: 'Fees drag', icon: '%', points: ['$10,000 at 7% for 30 years:', '$75.5k at a 0.03% fee, $71.0k at 0.25%, $57.4k at 1%.', 'A 1% fee costs almost a quarter of the result.'],
    q: 'Over 30 years a 1% fee vs 0.03% costs roughly…', options: ['$1,000', '$18,000', 'Nothing'], answer: 1, source: { name: 'Our math, Time Machine', url: 'https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/histretSP.html', asOf: '2026-11-26' } },
  { id: 'compounding', title: 'Compounding needs time', icon: '↗', points: ['$200/month for 30 years is $72,000 put in.', 'At 10.02% it grows to about $414k; at 3.37% about $123k.', 'Time in the market does most of the work.'],
    q: '$200/month for 30 years at the S&P\'s 10.02% average ends near…', options: ['$72k', '$414k', '$1M'], answer: 1, source: { name: 'Damodaran 1928-2025; our math', url: 'https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/histretSP.html', asOf: '2026-01' } },
  { id: 'risk', title: 'Risk and horizon', icon: '≈', points: ['Stocks: worst year −43.8% (1931); 19.4% yearly swing.', 'T-bills never had a negative year since 1928.', 'Money needed within ~3 years belongs in cash.'],
    q: 'Money for a car in 2 years should sit in…', options: ['Stocks', 'T-bills or savings', 'Crypto'], answer: 1, source: { name: 'Damodaran 1928-2025', url: 'https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/histretSP.html', asOf: '2026-01' } },
  { id: 'daytrade', title: 'Day-trading odds', icon: '⚡', points: ['Taiwan: more than 80% of day traders lost money in a typical 6 months.', 'Brazil: 97% of persistent day traders lost; 0.4% out-earned a bank teller.', 'Easier rules (PDT removal) don\'t change the odds.'],
    q: 'Share of persistent Brazilian day traders who lost money?', options: ['About half', '97%', '20%'], answer: 1, source: { name: 'Chague, De-Losso, Giovannetti', url: 'https://r.jordan.im/download/investing/chague2019.pdf', asOf: '2019' } },
  { id: 'predict', title: 'Prediction markets', icon: '◐', points: ['Zero-sum $1 contracts with a fee on every fill: 0.07 × C × P × (1−P) on Kalshi.', '69.2% of retail Polymarket accounts finished below break-even.', 'Our desk: about −$2.7k paper after fees all-time.'],
    q: 'Why is a prediction market harder than a coin flip?', options: ['Fees come off every trade', 'Prices are random', 'You can\'t lose'], answer: 0, source: { name: 'Galaxy Research; Kalshi fees', url: 'https://www.galaxy.com/insights/research/polymarket-trader-behavior-onchain-analysis-retail-profit-loss-specialization', asOf: '2025' } },
  { id: 'memes', title: 'Memecoin odds', icon: '☄', points: ['98.6% of 7M+ Pump.fun tokens collapsed.', 'Only 0.63% graduated (Sep-Oct 2025).', 'Our desk: 33% right at 15 min, about −14% at 1h after costs. Lottery money only.'],
    q: 'Share of Pump.fun tokens that collapsed?', options: ['About 10%', 'About 50%', '98.6%'], answer: 2, source: { name: 'Solidus Labs via CoinDesk', url: 'https://www.coindesk.com/business/2025/05/07/98-of-tokens-on-pump-fun-have-been-rug-pulls-or-an-act-of-fraud-new-report-says', asOf: '2025-05-07' } },
  { id: 'taxes', title: 'Tax accounts', icon: '⛉', points: ['Common order: 401(k) to the match, pay off high-interest debt, HSA, Roth IRA, more 401(k), then taxable.', '2026 limits: 401(k) $24,500, IRA $7,500, HSA $4,400 / $8,750.', 'Accounts are wrappers; what you hold inside still matters.'],
    q: 'A Roth IRA is…', options: ['An investment', 'A tax wrapper you hold investments in', 'A savings account'], answer: 1, source: { name: 'IRS IR-2025-111', url: 'https://content.govdelivery.com/accounts/USIRS/bulletins/3fb3d4b', asOf: '2025-11' } },
]);
import { NEW_LESSONS } from './academy-content.js';
export const ALL_LESSONS = Object.freeze([...LESSONS, ...NEW_LESSONS]);
export const lessonById = (id) => ALL_LESSONS.find((l) => l.id === id) || null;

// Record a quiz answer. XP only the first time a lesson is passed; every pass
// logs a dated entry so a lesson day keeps the streak alive.
export function answerLesson(book, id, choice, now = Date.now()) {
  const lesson = lessonById(id);
  if (!lesson || !book) return { ok: false };
  book.learn ||= [];
  const right = Number(choice) === lesson.answer;
  if (!right) return { ok: true, right: false, xp: 0 };
  const first = !book.learn.some((l) => l.id === id);
  const xp = first ? LESSON_XP : 0;
  book.learn.push({ id, at: now, xp });
  book.xp = (book.xp || 0) + xp;
  return { ok: true, right: true, xp, first };
}
export function learnProgress(book) {
  const done = new Set((book?.learn || []).map((l) => l.id));
  const next = LESSONS.find((l) => !done.has(l.id)) || null;
  return { done: done.size, total: LESSONS.length, next, doneIds: done };
}
