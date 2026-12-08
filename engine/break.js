// Take a break: a breathing timer, step-away nudges and four finance mini
// games. Pure logic only; app.js runs the timers and the canvas. Games earn
// break XP and badges stored on this device. Nothing here touches money,
// tickets, bots, sizes or the gates, and no score can unlock a trade.
const finite = (n) => typeof n === 'number' && Number.isFinite(n);
export const BREAK_KEY = 'gd.break';
export const BREAK_NOTICE = 'Games are for learning and resting. They never touch money, bots, sizes or trades.';

// ---------- breathing ----------
// 4 in, 4 hold, 6 out: a longer exhale is the usual calming pattern.
export const BREATH = Object.freeze([
  { id: 'in', label: 'Breathe in', s: 4 },
  { id: 'hold', label: 'Hold', s: 4 },
  { id: 'out', label: 'Breathe out', s: 6 },
]);
export const BREATH_CYCLES = 5;
export const breathTotal = (cycles = BREATH_CYCLES) => cycles * BREATH.reduce((a, p) => a + p.s, 0);
export function breathAt(t, cycles = BREATH_CYCLES) {
  const per = BREATH.reduce((a, p) => a + p.s, 0);
  if (!(t >= 0)) t = 0;
  if (t >= per * cycles) return { done: true, cycle: cycles, phase: BREATH[2], left: 0, progress: 1 };
  const cycle = Math.floor(t / per);
  let r = t - cycle * per;
  for (const p of BREATH) {
    if (r < p.s) return { done: false, cycle: cycle + 1, phase: p, left: Math.ceil(p.s - r), within: r / p.s, progress: t / (per * cycles) };
    r -= p.s;
  }
  return { done: true, cycle: cycles, phase: BREATH[2], left: 0, progress: 1 };
}

// ---------- step-away nudges ----------
export const NUDGE_GAP_MS = 30 * 60e3;
export const LONG_SESSION_MS = 45 * 60e3;
export function stepAwayNudge({ closed = [], sessionStart = 0, now = Date.now(), lastNudgeAt = 0 } = {}) {
  if (now - (lastNudgeAt || 0) < NUDGE_GAP_MS) return null;
  const recent = (closed || []).filter((r) => r && finite(r.pnl) && now - (r.settledAt || 0) < 2 * 3600e3).slice(-3);
  const losses = recent.filter((r) => r.pnl < 0).length;
  if (recent.length >= 2 && losses >= 2) return { kind: 'losses', title: 'Rough run. Step away?', text: `${losses} of your last ${recent.length} paper calls lost. Losses make the next call feel urgent. That feeling is the tilt, not a signal.` };
  if (sessionStart && now - sessionStart >= LONG_SESSION_MS) return { kind: 'long', title: 'Long session', text: `You have been on the desk for ${Math.round((now - sessionStart) / 60e3)} minutes. Decisions get worse when you are tired. Two minutes of breathing helps.` };
  return null;
}

// ---------- store ----------
export function cleanBreak(x) {
  const o = x && typeof x === 'object' ? x : {};
  const best = {};
  for (const k of ['runner', 'sort', 'scam', 'hilo', 'freedom', 'tycoon', 'ride', 'catch']) if (finite(o.best?.[k])) best[k] = o.best[k];
  const plays = {};
  for (const k of ['runner', 'sort', 'scam', 'hilo', 'breathe', 'freedom', 'tycoon', 'ride', 'catch']) plays[k] = finite(o.plays?.[k]) ? Math.max(0, Math.floor(o.plays[k])) : 0;
  return { xp: finite(o.xp) ? Math.max(0, Math.floor(o.xp)) : 0, best, plays, perfectSort: !!o.perfectSort, lastNudgeAt: finite(o.lastNudgeAt) ? o.lastNudgeAt : 0 };
}
export const GAME_XP_MAX = 30;
export function recordPlay(store, game, { score = 0, max = 1, perfect = false } = {}) {
  const s = cleanBreak(store);
  const frac = max > 0 ? Math.max(0, Math.min(1, score / max)) : 0;
  const xp = game === 'breathe' ? 15 : Math.max(5, Math.round(frac * GAME_XP_MAX));
  s.xp += xp;
  s.plays[game] = (s.plays[game] || 0) + 1;
  const prevBest = s.best[game];
  const isBest = game !== 'breathe' && (!finite(prevBest) || score > prevBest);
  if (isBest) s.best[game] = score;
  if (game === 'sort' && perfect) s.perfectSort = true;
  return { store: s, xp, isBest };
}
export const BREAK_BADGES = Object.freeze([
  { id: 'calm', title: 'Calm hands', art: 'calm', test: (s) => s.plays.breathe >= 3, hint: 'Finish 3 breathing sessions' },
  { id: 'saver', title: 'Budget pro', art: 'saver', test: (s) => s.perfectSort, hint: 'Sort a full budget with no misses' },
  { id: 'scam', title: 'Scam spotter', art: 'scam', test: (s) => (s.best.scam || 0) >= 7, hint: 'Score 7 of 8 in Spot the scam' },
  { id: 'compound', title: 'Compounder', art: 'compound', test: (s) => (s.best.runner || 0) >= 25000, hint: 'Finish the runner above $25,000' },
  { id: 'chart', title: 'Chart humble', art: 'chart', test: (s) => (s.plays.hilo || 0) >= 1, hint: 'Play Higher or lower once' },
  { id: 'free', title: 'Free at last', art: 'streak', test: (s) => (s.best.freedom || 0) >= 1000, hint: 'Reach financial freedom in Freedom Run' },
  { id: 'mogul', title: 'Mini mogul', art: 'lesson', test: (s) => (s.best.tycoon || 0) >= 6500, hint: 'Finish Tycoon worth $6,500 or more' },
  { id: 'trophy', title: 'Well rested', art: 'trophy', test: (s) => ['runner', 'sort', 'scam', 'hilo', 'breathe'].every((k) => s.plays[k] >= 1), hint: 'Try every break activity' },
]);
export const breakBadges = (store) => { const s = cleanBreak(store); return BREAK_BADGES.map((b) => ({ id: b.id, title: b.title, art: b.art, hint: b.hint, earned: !!b.test(s) })); };

// ---------- seeded shuffle (tests can fix the order) ----------
export function rng(seed = 1) { let a = seed >>> 0 || 1; return () => { a ^= a << 13; a ^= a >>> 17; a ^= a << 5; return ((a >>> 0) % 1e9) / 1e9; }; }
export function shuffle(list, r = Math.random) { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// ---------- 1. compound runner ----------
// Each second of play is one year. Coins you grab are contributions; fee
// blocks you hit cost 1% of the balance. The balance grows at RUNNER_RATE.
export const RUNNER_YEARS = 30;
export const RUNNER_RATE = 0.07;
export const RUNNER_COIN = 500;
export const RUNNER_FEE = 0.01;
export function runnerYear(st) {
  const growth = st.balance * RUNNER_RATE;
  return { ...st, year: st.year + 1, balance: st.balance + growth, growth: st.growth + growth };
}
export function runnerCoin(st, amt = RUNNER_COIN) { return { ...st, balance: st.balance + amt, saved: st.saved + amt, coins: st.coins + 1 }; }
export function runnerFee(st) { const f = st.balance * RUNNER_FEE; return { ...st, balance: st.balance - f, fees: st.fees + f, hits: st.hits + 1 }; }
export const runnerStart = () => ({ year: 0, balance: 0, saved: 0, growth: 0, fees: 0, coins: 0, hits: 0 });
export function runnerSummary(st) {
  const lesson = st.growth > st.saved ? 'Compounding earned more than you put in. Time did most of the work.' : 'Most of the balance is what you saved. Compounding needs more years to take over.';
  return { ...st, lesson, text: `You saved $${Math.round(st.saved).toLocaleString('en-US')}. Growth at ${Math.round(RUNNER_RATE * 100)}% a year added $${Math.round(st.growth).toLocaleString('en-US')}. Fees took $${Math.round(st.fees).toLocaleString('en-US')}.` };
}

// ---------- 2. budget sort ----------
export const SORT_BUCKETS = Object.freeze([
  { id: 'need', label: 'Need', hint: 'Rent, food, basics' },
  { id: 'want', label: 'Want', hint: 'Nice, not required' },
  { id: 'save', label: 'Save / debt', hint: 'Future you' },
]);
export const SORT_ITEMS = Object.freeze([
  { t: 'Rent', i: '🏠', c: 'need', why: 'Housing is the biggest need for most budgets.' },
  { t: 'Groceries', i: '🥕', c: 'need', why: 'Basic food is a need. Takeout is usually a want.' },
  { t: 'Electric bill', i: '💡', c: 'need', why: 'Utilities keep the lights on.' },
  { t: 'Car insurance', i: '🚗', c: 'need', why: 'Required by law in most states if you drive.' },
  { t: 'Minimum loan payment', i: '📄', c: 'need', why: 'Minimums are required. Paying extra is the save/debt bucket.' },
  { t: 'Bus pass', i: '🚌', c: 'need', why: 'Getting to work is a need.' },
  { t: 'Prescription', i: '💊', c: 'need', why: 'Health costs are needs.' },
  { t: 'Phone plan (basic)', i: '📱', c: 'need', why: 'A basic plan is a need for most jobs today.' },
  { t: 'Streaming bundle', i: '📺', c: 'want', why: 'Fun, but you can live without it.' },
  { t: 'Concert tickets', i: '🎸', c: 'want', why: 'A great want. Plan for it.' },
  { t: 'Takeout dinner', i: '🍜', c: 'want', why: 'Cooking covers the need; takeout is the want.' },
  { t: 'New sneakers', i: '👟', c: 'want', why: 'Unless the old pair is falling apart.' },
  { t: 'Game skins', i: '🎮', c: 'want', why: 'Pure want. Fine inside a budget.' },
  { t: 'Daily latte', i: '☕', c: 'want', why: 'Small, but it adds up over a month.' },
  { t: 'Weekend trip', i: '🧳', c: 'want', why: 'A want worth saving toward.' },
  { t: 'Phone upgrade', i: '✨', c: 'want', why: 'The basic plan is the need; the new model is a want.' },
  { t: 'Emergency fund', i: '🛟', c: 'save', why: 'The first savings goal for most people.' },
  { t: 'Extra card payment', i: '💳', c: 'save', why: 'Paying above the minimum cuts interest.' },
  { t: 'Roth IRA deposit', i: '🌱', c: 'save', why: 'Retirement saving belongs in the future bucket.' },
  { t: '401(k) to the match', i: '🏦', c: 'save', why: 'An employer match is part of your pay. Get all of it.' },
  { t: 'Sinking fund for car repairs', i: '🔧', c: 'save', why: 'Saving ahead turns a surprise into a plan.' },
]);
export const SORT_ROUND = 10;
export function sortDeal(r = Math.random) {
  const by = (c) => shuffle(SORT_ITEMS.filter((x) => x.c === c), r);
  return shuffle([...by('need').slice(0, 4), ...by('want').slice(0, 3), ...by('save').slice(0, 3)], r);
}
export function sortPick(item, bucket) { return { right: item.c === bucket, answer: item.c, why: item.why }; }

// ---------- 3. spot the scam ----------
// Red flags from the CFPB, IRS, FINRA and SEC (Investor.gov) fraud pages.
const CFPB = { name: 'CFPB: Fraud and scams', url: 'https://www.consumerfinance.gov/consumer-tools/fraud/' };
const CFPB_TYPES = { name: 'CFPB: Common types of scams', url: 'https://www.consumerfinance.gov/ask-cfpb/what-are-some-common-types-of-scams-en-2092/' };
const IRS = { name: 'IRS: Tax scams and consumer alerts', url: 'https://www.irs.gov/newsroom/tax-scams-consumer-alerts' };
const FINRA = { name: 'FINRA: Protect your money', url: 'https://www.finra.org/investors/protect-your-money' };
const SEC = { name: 'Investor.gov (SEC): Ponzi schemes', url: 'https://www.investor.gov/protect-your-investments/fraud/types-fraud/ponzi-scheme' };
const SEC_CRYPTO = { name: 'Investor.gov (SEC): Crypto scams', url: 'https://www.investor.gov/introduction-investing/general-resources/news-alerts/alerts-bulletins/investor-alerts/crypto-scams' };
const SEC_ROMANCE = { name: 'Investor.gov (SEC): Relationship investment scams', url: 'https://www.investor.gov/protect-your-investments/fraud/types-fraud/relationship-investment-scams' };
const SEC_PUMP = { name: 'Investor.gov (SEC): Pump and dump schemes', url: 'https://www.investor.gov/protect-your-investments/fraud/types-fraud/pump-and-dump-schemes' };
const SEC_IMP = { name: 'Investor.gov (SEC): Impersonation schemes', url: 'https://www.investor.gov/protect-your-investments/fraud/types-fraud/impersonation-schemes' };
const SEC_SOCIAL = { name: 'Investor.gov (SEC): Internet and social media fraud', url: 'https://www.investor.gov/protect-your-investments/fraud/types-fraud/internet-and-social-media-fraud' };
export const SCAM_CARDS = Object.freeze([
  { from: 'Text from 555-0142', msg: 'USPS: your package is on hold. Pay a $1.99 redelivery fee within 12 hours: usps-redeliver-help.co', scam: true, why: 'A surprise fee, a deadline and a look-alike link. The real USPS does not text you a payment link.', src: CFPB_TYPES },
  { from: 'DM from "Crypto Mentor Ava"', msg: 'I turned $500 into $9,000 in two weeks with my AI bot. Guaranteed 3% a day. Want in? Only 5 spots.', scam: true, why: 'Guaranteed high returns, a stranger reaching out, and fake scarcity. Classic investment fraud.', src: SEC_SOCIAL },
  { from: 'Email from your bank', msg: 'Your monthly statement is ready. Sign in through our app or the website you normally use to view it.', scam: false, why: 'No link to click, no urgency, no request for info. It sends you to the channel you already trust.', src: CFPB },
  { from: 'Call from "IRS Agent Smith"', msg: 'You owe back taxes. Pay today with gift cards or a warrant goes out for your arrest.', scam: true, why: 'The IRS does not demand gift cards or threaten arrest by phone. Gift card payment is a scam every time.', src: IRS },
  { from: 'Text from your boss?', msg: 'Hey it\'s me, in a meeting. Can you grab 4 Apple gift cards for a client and send me the codes? I\'ll pay you back.', scam: true, why: 'An impersonated boss, secrecy, and gift card codes. Call your boss on a number you know.', src: SEC_IMP },
  { from: 'App notification', msg: 'Your 401(k) contribution of $250 posted today. View details in your account.', scam: false, why: 'A routine notice with nothing to pay and no link to an unknown site.', src: CFPB },
  { from: 'Facebook message', msg: 'Congrats! You won a $1,000 Walmart card. Just pay $9.95 shipping to claim it.', scam: true, why: 'You cannot win a prize you never entered, and real prizes never charge a fee to claim them.', src: CFPB },
  { from: 'Investment newsletter', msg: 'Our fund returned exactly 1% every month for 12 years, even in 2008. No down months ever.', scam: true, why: 'Returns that are too smooth and never fall are a Ponzi red flag (Madoff ran this playbook).', src: SEC },
  { from: 'Email: "Account locked"', msg: 'Unusual sign-in detected. Verify your password and SSN within 24 hours here or your account will be closed.', scam: true, why: 'A deadline plus a request for your password and SSN. Real companies never ask for these by email.', src: CFPB },
  { from: 'Text from your card company', msg: 'Did you make a $42.10 purchase at Target? Reply YES or NO. We will never ask for your PIN.', scam: false, why: 'A fraud alert that only asks yes or no and asks for no info. If in doubt, call the number on your card.', src: CFPB },
  { from: 'Dating app match', msg: 'I want to help us build a future. My uncle trades crypto on a private exchange. Deposit there and I\'ll show you.', scam: true, why: 'Romance plus investing is the "pig butchering" scam. The private exchange is fake.', src: SEC_ROMANCE },
  { from: 'Brokerage firm (BrokerCheck listed)', msg: 'Reminder: our fee schedule changed. The new schedule is posted in your account documents.', scam: false, why: 'A disclosure with no link and nothing to pay. You can confirm a firm on FINRA BrokerCheck.', src: FINRA },
  { from: 'Telegram group "Moon Pump"', msg: 'Next coin pumps at 8 pm sharp. Buy at 7:59, sell at 8:05. 10x guaranteed for members.', scam: true, why: 'A coordinated pump and dump. The organizers sell into your buy.', src: SEC_PUMP },
  { from: 'Text from a stranger', msg: 'Sorry, wrong number! Anyway, you seem nice. I work in gold trading, want some tips?', scam: true, why: 'The "wrong number" opener is how many investment scams start.', src: SEC_ROMANCE },
  { from: 'Your employer HR portal', msg: 'Open enrollment ends Friday. Review your benefits in the HR portal you normally use.', scam: false, why: 'A real deadline, but no link, no payment and no personal info asked for.', src: CFPB },
  { from: 'Pop-up on a website', msg: 'VIRUS DETECTED! Call Microsoft Support at 1-888-555-0199 now. Do not close this window.', scam: true, why: 'Tech support pop-ups with a phone number are scams. Microsoft does not do this.', src: CFPB_TYPES },
]);
export const SCAM_ROUND = 8;
export function scamDeal(r = Math.random) {
  const scams = shuffle(SCAM_CARDS.filter((c) => c.scam), r).slice(0, 5);
  const legit = shuffle(SCAM_CARDS.filter((c) => !c.scam), r).slice(0, 3);
  return shuffle([...scams, ...legit], r);
}
export const scamPick = (card, saysScam) => ({ right: card.scam === !!saysScam, scam: card.scam, why: card.why, src: card.src });

// ---------- 4. higher or lower (real S&P 500 years) ----------
export const HILO_ROUNDS = 10;
export function hiloDeal(returnsDoc, r = Math.random, n = HILO_ROUNDS) {
  const s = returnsDoc?.series?.sp500;
  const start = Number(returnsDoc?.start);
  if (!Array.isArray(s) || s.length < 3 || !finite(start)) return [];
  const idx = shuffle(Array.from({ length: s.length - 1 }, (_, i) => i), r).slice(0, n);
  return idx.map((i) => ({ year: start + i, ret: s[i], nextYear: start + i + 1, next: s[i + 1] }));
}
export function hiloPick(round, saysHigher) {
  const higher = round.next > round.ret;
  return { right: higher === !!saysHigher, higher, next: round.next };
}
export function hiloLesson(score, n = HILO_ROUNDS) {
  return score >= Math.ceil(n * 0.7)
    ? `${score} of ${n}. Nice run, but with yearly returns a run like this happens to coin flippers too. Past returns barely predict the next year.`
    : `${score} of ${n}. About what a coin flip gets. That is the point: next year's return is close to unpredictable, which is why time in the market beats timing it.`;
}
export const HILO_SOURCE = { name: 'NYU Stern (Damodaran): historical returns, 1928 to 2025', url: 'https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/histretSP.html' };
