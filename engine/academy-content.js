// Questpenny Academy: new bite-sized lessons (R11). Each lesson has 3 short
// cards and a 2-question quiz with a "why". Facts come from the cited
// official source (CFPB, Investor.gov/SEC, FINRA, IRS) or the exchange's own
// fee schedule; numbers are as of the date shown. Educational, not advice.
const S = {
  cfpbBudget: { name: 'CFPB: How to create a budget', url: 'https://www.consumerfinance.gov/about-us/blog/budgeting-how-to-create-a-budget-and-stick-with-it/', asOf: '2026-12' },
  cfpbEmergency: { name: 'CFPB: An essential guide to building an emergency fund', url: 'https://www.consumerfinance.gov/an-essential-guide-to-building-an-emergency-fund/', asOf: '2026-12' },
  cfpbCredit: { name: 'CFPB: Credit reports and scores', url: 'https://www.consumerfinance.gov/consumer-tools/credit-reports-and-scores/', asOf: '2026-12' },
  cfpbScore: { name: 'CFPB: What is a credit score?', url: 'https://www.consumerfinance.gov/ask-cfpb/what-is-a-credit-score-en-315/', asOf: '2026-12' },
  acr: { name: 'AnnualCreditReport.com (free weekly reports)', url: 'https://www.annualcreditreport.com/index.action', asOf: '2026-12' },
  cfpbDebt: { name: 'CFPB: How to reduce your debt', url: 'https://www.consumerfinance.gov/about-us/blog/how-reduce-your-debt/', asOf: '2026-12' },
  cfpbDti: { name: 'CFPB: What is a debt-to-income ratio?', url: 'https://www.consumerfinance.gov/ask-cfpb/what-is-a-debt-to-income-ratio-en-1791/', asOf: '2026-12' },
  invAlloc: { name: 'Investor.gov (SEC): Asset allocation', url: 'https://www.investor.gov/introduction-investing/getting-started/asset-allocation', asOf: '2026-12' },
  invRisk: { name: 'Investor.gov (SEC): Assessing your risk tolerance', url: 'https://www.investor.gov/introduction-investing/getting-started/assessing-your-risk-tolerance', asOf: '2026-12' },
  invIndex: { name: 'Investor.gov (SEC): Index funds', url: 'https://www.investor.gov/introduction-investing/investing-basics/glossary/index-funds', asOf: '2026-12' },
  invEtf: { name: 'Investor.gov (SEC): Exchange-traded funds', url: 'https://www.investor.gov/introduction-investing/investing-basics/investment-products/mutual-funds-and-exchange-traded-2', asOf: '2026-12' },
  invFees: { name: 'Investor.gov (SEC): How fees and expenses affect your portfolio', url: 'https://www.investor.gov/introduction-investing/general-resources/news-alerts/alerts-bulletins/investor-bulletins/updated', asOf: '2026-12' },
  invCompound: { name: 'Investor.gov (SEC): Compound interest calculator', url: 'https://www.investor.gov/financial-tools-calculators/calculators/compound-interest-calculator', asOf: '2026-12' },
  irsLimits: { name: 'IRS: 401(k) limit $24,500 for 2026, IRA $7,500', url: 'https://www.irs.gov/newsroom/401k-limit-increases-to-24500-for-2026-ira-limit-increases-to-7500', asOf: '2025-11-13' },
  irsRoth: { name: 'IRS: Roth IRAs', url: 'https://www.irs.gov/retirement-plans/roth-iras', asOf: '2026-12' },
  irs2026: { name: 'IRS: Tax inflation adjustments for tax year 2026', url: 'https://www.irs.gov/newsroom/irs-releases-tax-inflation-adjustments-for-tax-year-2026-including-amendments-from-the-one-big-beautiful-bill', asOf: '2025-10' },
  irs409: { name: 'IRS Topic 409: Capital gains and losses', url: 'https://www.irs.gov/taxtopics/tc409', asOf: '2026-12' },
  finraFlags: { name: 'FINRA: Watch for red flags', url: 'https://www.finra.org/investors/protect-your-money/watch-red-flags', asOf: '2026-12' },
  secCrypto: { name: 'Investor.gov (SEC): 5 ways fraudsters lure victims into crypto scams', url: 'https://www.investor.gov/introduction-investing/general-resources/news-alerts/alerts-bulletins/investor-alerts/crypto-scams', asOf: '2026-12' },
  invPonzi: { name: 'Investor.gov (SEC): Ponzi schemes', url: 'https://www.investor.gov/protect-your-investments/fraud/types-fraud/ponzi-scheme', asOf: '2026-12' },
  finraDay: { name: 'FINRA: Day trading', url: 'https://www.finra.org/investors/investing/investment-products/stocks/day-trading', asOf: '2026-12' },
  kalshiFees: { name: 'Kalshi fee schedule', url: 'https://kalshi.com/docs/kalshi-fee-schedule.pdf', asOf: '2026-12' },
};
export const ACADEMY_SOURCES = S;

const L = (id, title, icon, cards, quiz, source, mins = 2) => ({ id, title, icon, points: cards, quiz, q: quiz[0].q, options: quiz[0].options, answer: quiz[0].answer, source, mins });
const Q = (q, options, answer, why) => ({ q, options, answer, why });

export const NEW_LESSONS = Object.freeze([
  L('budget-basics', 'Money in, money out', '▦', [
    'Start from take-home pay: what actually lands in your account after taxes and deductions.',
    'List fixed bills first (rent, phone, insurance), then flexible spending (food, fun).',
    'A budget is a plan you adjust every month, not a test you pass or fail.',
  ], [
    Q('A budget should start from…', ['Your gross salary', 'Your take-home pay', 'Last month\'s card bill'], 1, 'You can only spend what reaches your account, so plan from take-home pay.'),
    Q('You go over on groceries one month. Best move?', ['Quit budgeting', 'Move money from another category and adjust next month', 'Put it on a card and ignore it'], 1, 'Budgets bend. Rebalance categories and learn from the month.'),
  ], S.cfpbBudget),
  L('budget-503020', '50/30/20 and paying yourself first', '◔', [
    'A popular rough guide: about 50% needs, 30% wants, 20% savings and extra debt payments.',
    'It is a starting point, not a rule. In a high-rent city the split will look different.',
    '"Pay yourself first": move savings out on payday, automatically, before you spend.',
  ], [
    Q('In 50/30/20, the 20 is for…', ['Wants', 'Savings and extra debt payments', 'Taxes'], 1, 'The 20% bucket builds savings and pays debt down faster.'),
    Q('"Pay yourself first" means…', ['Save the moment you are paid', 'Save whatever is left at month end', 'Buy yourself a treat'], 0, 'Saving first, ideally automatically, makes it happen before spending eats it.'),
  ], S.cfpbBudget),
  L('credit-score', 'How credit scores work', '◎', [
    'A credit score is a number lenders use to judge how likely you are to repay.',
    'Paying on time and keeping card balances low compared with your limits are among the biggest factors.',
    'You can get free credit reports from all three bureaus every week at AnnualCreditReport.com.',
  ], [
    Q('Where can you get free reports from all three credit bureaus?', ['Only from a paid app', 'AnnualCreditReport.com', 'Only from your bank'], 1, 'AnnualCreditReport.com is the official free source.'),
    Q('Which habit helps a score most reliably?', ['Paying every bill on time', 'Opening many cards at once', 'Carrying a balance on purpose'], 0, 'On-time payment history matters most. Carrying a balance only costs interest.'),
  ], S.cfpbScore),
  L('credit-report', 'Read and fix your credit report', '☰', [
    'Your report lists accounts, balances, payment history and inquiries. Your score is built from it.',
    'Checking your own report does not hurt your score.',
    'If something is wrong, dispute it with the credit bureau and the company that reported it.',
  ], [
    Q('Checking your own credit report…', ['Lowers your score', 'Does not affect your score', 'Costs $20 each time'], 1, 'Your own checks are soft inquiries and do not count against you.'),
    Q('You spot an account that is not yours. First step?', ['Ignore it', 'Dispute it with the credit bureau', 'Pay it off to be safe'], 1, 'Dispute errors. An unknown account can also be a sign of identity theft.'),
  ], S.cfpbCredit),
  L('debt-payoff', 'Avalanche or snowball', '⛰', [
    'Always pay the minimum on every debt, then aim extra money at one debt at a time.',
    'Avalanche: extra goes to the highest interest rate first. It usually saves the most interest.',
    'Snowball: extra goes to the smallest balance first. Quick wins keep some people going.',
  ], [
    Q('Which method usually saves the most interest?', ['Snowball', 'Avalanche', 'Minimums only'], 1, 'Killing the highest rate first cuts interest fastest.'),
    Q('Debt-to-income ratio is…', ['Monthly debt payments ÷ gross monthly income', 'Your credit score', 'Total debt ÷ savings'], 0, 'Lenders use DTI to see how much of your income already goes to debt.'),
  ], S.cfpbDebt),
  L('emergency-build', 'Build the cushion', '☂', [
    'Set a goal from your own past surprises: car repairs, medical bills, a slow month.',
    'Automatic transfers on payday are one of the easiest ways to build it.',
    'Keep it safe and easy to reach, like a savings account. Using it for a real emergency is a success.',
  ], [
    Q('Where should an emergency fund live?', ['In stocks', 'A safe, easy-to-reach savings account', 'In crypto'], 1, 'It has to be there, at full value, the day you need it.'),
    Q('Using it for a surprise car repair is…', ['A failure', 'Exactly what it is for', 'Only OK once'], 1, 'That is its job. Refill it afterwards.'),
  ], S.cfpbEmergency),
  L('invest-basics', 'Stocks, bonds and cash', '◆', [
    'Stocks are slices of ownership: more growth, bigger swings.',
    'Bonds are loans to a company or government: usually steadier. Cash is the safest and grows the least.',
    'Mixing them by goal, time and risk tolerance is asset allocation. Diversifying spreads risk but cannot remove it.',
  ], [
    Q('A bond is…', ['Ownership in a company', 'A loan you make to a company or government', 'A bank account'], 1, 'Bondholders are lenders; stockholders are owners.'),
    Q('Diversification…', ['Guarantees a profit', 'Spreads risk but cannot remove it', 'Means owning one great stock'], 1, 'It lowers the damage any one holding can do. It does not protect against all loss.'),
  ], S.invAlloc),
  L('etf-vs-mutual', 'Funds: ETFs and mutual funds', '▣', [
    'Both pool money to own many securities at once.',
    'ETF shares trade all day like a stock; mutual funds price once a day after the close.',
    'An index fund follows a market index instead of picking winners, which usually keeps costs low.',
  ], [
    Q('An index fund tries to…', ['Beat the market', 'Match a market index', 'Pick hot stocks'], 1, 'It owns what the index owns and aims to track it.'),
    Q('ETF shares trade…', ['Once a day', 'Throughout the trading day', 'Once a month'], 1, 'That is the main mechanical difference from a mutual fund.'),
  ], S.invEtf),
  L('retire-accounts', '401(k), IRA, Roth', '⌂', [
    'A 401(k) comes through work. An employer match is part of your pay.',
    '2026 limits: 401(k) $24,500 (+$8,000 catch-up at 50+); IRA $7,500 (+$1,100 catch-up).',
    'Traditional: tax break now, taxed later. Roth: taxed now, qualified withdrawals are tax-free.',
  ], [
    Q('Your employer matches up to 4%. Putting in less than 4% means…', ['Leaving part of your pay on the table', 'Saving on taxes', 'Nothing changes'], 0, 'The match is free money only if you contribute enough to get it.'),
    Q('Qualified Roth IRA withdrawals are…', ['Taxed as income', 'Tax-free', 'Always penalized'], 1, 'You paid tax going in, so qualified withdrawals come out tax-free.'),
  ], S.irsLimits),
  L('tax-brackets', 'How tax brackets really work', '%', [
    'US income tax is progressive: each rate applies only to the dollars inside its bracket.',
    '2026, single: 10% up to $12,400, 12% to $50,400, 22% to $105,700, up to 37% at the top.',
    'The 2026 standard deduction is $16,100 single and $32,200 married filing jointly.',
  ], [
    Q('A raise pushes you into the 22% bracket. Is all your income now taxed at 22%?', ['Yes', 'No, only the dollars above the line', 'It doubles'], 1, 'Only the dollars in the higher bracket pay the higher rate. A raise never lowers take-home pay because of brackets.'),
    Q('The 2026 standard deduction for a single filer is…', ['$12,400', '$16,100', '$32,200'], 1, '$32,200 is for married filing jointly; $12,400 is the top of the 10% bracket.'),
  ], S.irs2026),
  L('cap-gains', 'Taxes on investments', '⧗', [
    'Sell something held more than a year: long-term gain, taxed at 0%, 15% or 20%.',
    'Held a year or less: short-term gain, taxed like your paycheck. Frequent trading usually means short-term.',
    'Losses offset gains, and up to $3,000 of net loss a year can offset other income.',
  ], [
    Q('A gain on a stock held 8 months is…', ['Long-term', 'Short-term (ordinary income rates)', 'Tax-free'], 1, 'One year or less is short-term.'),
    Q('Net capital loss you can deduct against other income each year (single)?', ['$300', '$3,000', 'Unlimited'], 1, 'Anything beyond $3,000 carries over to later years.'),
  ], S.irs409),
  L('scam-flags', 'Spot the red flags', '⚑', [
    '"Guaranteed" high returns with little risk, and pressure to act now, are classic warning signs.',
    'Be wary of strangers in social media or chat groups pitching investments, especially crypto.',
    'Being told to pay a "fee" or "tax" before you can withdraw is a red flag. Check who you deal with on FINRA BrokerCheck.',
  ], [
    Q('A new online friend shows "guaranteed" 3% weekly crypto returns. This is…', ['A great deal', 'A classic scam red flag', 'Normal for crypto'], 1, 'Guaranteed, steady, high returns are the signature of fraud.'),
    Q('The app says you must pay a "tax" to unlock your withdrawal. You…', ['Pay it', 'Stop and verify: this is a fraud red flag', 'Send more crypto first'], 1, 'Unlock fees are a common way these scams take more money.'),
  ], S.finraFlags),
  L('ponzi', 'How Ponzi schemes work', '◌', [
    'Early "returns" are paid with newer investors\' money, not real profits.',
    'They need a steady flow of new money and collapse when it slows.',
    'Overly consistent returns, secret strategies and trouble cashing out are the tells.',
  ], [
    Q('In a Ponzi scheme, early payouts come from…', ['Real trading profits', 'New investors\' money', 'Government insurance'], 1, 'That is why they collapse when new money stops.'),
    Q('Which is a warning sign?', ['Returns that swing with the market', 'Returns that are suspiciously smooth every month', 'Clear, audited reports'], 1, 'Real investments go up and down.'),
  ], S.invPonzi),
  L('predict-pricing', 'Prices are probabilities', '◑', [
    'A $1 contract trading at 62¢ implies roughly a 62% chance.',
    'Kalshi\'s fee is 0.07 × contracts × P × (1 − P), rounded up. It is biggest near 50¢: 100 contracts at 50¢ pay $1.75.',
    'You only profit if your edge beats the price and the fee, which is why this desk is so strict.',
  ], [
    Q('Buying YES at 62¢, you break even if you are right more than about…', ['38% of the time', '62% of the time, plus the fee', '50% of the time'], 1, 'The price is the break-even win rate before fees; the fee pushes it higher.'),
    Q('Kalshi\'s fee per contract is highest near a price of…', ['1¢', '50¢', '99¢'], 1, 'P × (1 − P) peaks at 0.5.'),
  ], S.kalshiFees),
  L('fees-hidden', 'Find every fee', '✂', [
    'Fees hide in fund expense ratios, trading spreads, account fees and advisory fees (often around 1% a year).',
    'Investor.gov example: $100,000 at 4% for 20 years ends near $208k at a 0.25% fee and $179k at 1%.',
    'Here, every paper coin trade costs 1.25% each way plus slippage, so a round trip starts at 2.5%.',
  ], [
    Q('In that example, a 1% fee versus 0.25% costs about…', ['$2,900', '$29,000', '$290'], 1, '$208,000 − $179,000 ≈ $29,000 over 20 years.'),
    Q('A paper coin round trip on this desk costs at least…', ['0.25%', '2.5% plus slippage', 'Nothing'], 1, '1.25% to get in and 1.25% to get out, before slippage.'),
  ], S.invFees),
  L('daytrade-rules', 'Day trading, honestly', '⚡', [
    'Day traders buy and sell the same security within a day, trying to catch small moves.',
    'Costs and taxes stack up fast, and short-term gains are taxed as ordinary income.',
    'Only trade money you can afford to lose. Study after study finds most day traders lose.',
  ], [
    Q('Profits from day trades are usually taxed as…', ['Long-term gains', 'Ordinary income', 'Tax-free'], 1, 'Held under a year means short-term rates.'),
    Q('The safest money to day trade with is…', ['Rent money', 'Money you can afford to lose', 'Borrowed money'], 1, 'Never risk money you need.'),
  ], S.finraDay),
]);

// Course map: existing lessons (lessons.js) plus the new ones above.
export const COURSES = Object.freeze([
  { id: 'budgeting', title: 'Budgeting', icon: '▦', color: '#3dff9a', blurb: 'Plan every dollar without the guilt.', lessons: ['budget-basics', 'budget-503020'] },
  { id: 'emergency', title: 'Emergency fund', icon: '☂', color: '#9ec5ff', blurb: 'Your shock absorber.', lessons: ['emergency-build', 'emergency'] },
  { id: 'credit', title: 'Credit', icon: '◎', color: '#ffd56a', blurb: 'Scores, reports and fixing errors.', lessons: ['credit-score', 'credit-report'] },
  { id: 'debt', title: 'Debt payoff', icon: '⛰', color: '#ff9f6b', blurb: 'Pay less interest, get free faster.', lessons: ['debt', 'debt-payoff'] },
  { id: 'investing', title: 'Investing basics', icon: '◆', color: '#a78bfa', blurb: 'Stocks, bonds, cash, time.', lessons: ['invest-basics', 'compounding', 'risk'] },
  { id: 'index', title: 'Index funds', icon: '▲', color: '#38e1ff', blurb: 'Own the market, cheaply.', lessons: ['index', 'etf-vs-mutual'] },
  { id: 'retirement', title: 'Retirement accounts', icon: '⌂', color: '#7dffb2', blurb: '401(k), IRA, Roth, the match.', lessons: ['retire-accounts', 'taxes'] },
  { id: 'taxes', title: 'Taxes basics', icon: '%', color: '#ffe08a', blurb: 'Brackets and investment taxes.', lessons: ['tax-brackets', 'cap-gains'] },
  { id: 'scams', title: 'Risk and scams', icon: '⚑', color: '#ff6b7d', blurb: 'Spot the hook before it bites.', lessons: ['scam-flags', 'ponzi', 'daytrade', 'daytrade-rules', 'memes'] },
  { id: 'predict', title: 'Prediction markets', icon: '◑', color: '#ff6bd5', blurb: 'Prices, probabilities, fees.', lessons: ['predict-pricing', 'predict'] },
  { id: 'fees', title: 'How fees work', icon: '✂', color: '#d0d7e2', blurb: 'The quiet drag on every return.', lessons: ['fees', 'fees-hidden'] },
]);
