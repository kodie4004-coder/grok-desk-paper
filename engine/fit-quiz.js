// "Which avenue fits me": the same impersonal rules for everyone, mapped to
// avenue TYPES and lessons, never to a specific security or a "buy X" call.
// Order follows the study's core principles: debt, cash buffer, match, time.

export const FIT_QUESTIONS = Object.freeze([
  { id: 'debt', q: 'Any credit card or loan balance above ~8% interest?', a: [['yes', 'Yes'], ['no', 'No']] },
  { id: 'buffer', q: 'Could you cover 3 months of bills from savings?', a: [['no', 'Not yet'], ['some', 'About 1 month'], ['yes', 'Yes']] },
  { id: 'match', q: 'Does your job offer a 401(k) match you are not fully getting?', a: [['yes', 'Yes'], ['no', 'No / getting it'], ['na', 'No 401(k)']] },
  { id: 'horizon', q: 'When will you need this money?', a: [['short', 'Under 3 years'], ['mid', '3-10 years'], ['long', '10+ years']] },
  { id: 'drop', q: 'Your balance drops 30% in a year. You…', a: [['sell', 'Sell'], ['hold', 'Hold, nervous'], ['buy', 'Add more']] },
  { id: 'time', q: 'Time you want to spend each week?', a: [['none', 'None'], ['some', '1-2 hours'], ['lots', 'A lot']] },
  { id: 'fun', q: 'Want a small "play money" slice for speculation?', a: [['no', 'No'], ['yes', 'Yes, small']] },
]);

const has = (ans, id, v) => ans?.[id] === v;

// Returns { steps: [{type, avenues, lesson, why}], lottery } in priority order.
export function fitResult(ans = {}) {
  const steps = [];
  const add = (type, avenues, lesson, why) => steps.push({ type, avenues, lesson, why });
  if (has(ans, 'debt', 'yes')) add('Pay down debt', ['debt'], 'debt', 'A 22.36% card APR (Fed G.19) beats any avenue here.');
  if (has(ans, 'match', 'yes')) add('Get the full match', ['match'], 'taxes', 'Matched dollars are an instant 100% return.');
  if (!has(ans, 'buffer', 'yes')) add('Build a cash buffer', ['hysa', 'tbills'], 'emergency', 'A cushion means a bad month never forces a sale at a loss.');
  const short = has(ans, 'horizon', 'short');
  if (short) add('Keep it in cash', ['tbills', 'hysa', 'cds', 'ibonds'], 'risk', 'Stocks fell in 27% of years since 1928; under 3 years is too short to wait one out.');
  else {
    const cautious = has(ans, 'drop', 'sell');
    if (cautious) add('Mostly bonds and cash, some index', ['bonds', 'tbills', 'index'], 'risk', 'A mix you can hold through a drop beats one you sell at the bottom.');
    else add('Broad index funds', ['index', has(ans, 'time', 'none') ? 'robo' : 'retire'], 'index', 'The whole market at low cost: 10.02%/yr since 1928, with drops.');
    if (has(ans, 'horizon', 'long')) add('Use the tax accounts', ['retire'], 'taxes', 'Wrappers that cut taxes on long-term money.');
    if (has(ans, 'time', 'lots') && !cautious) add('Learn before going active', ['dividends', 'reits', 'side'], 'daytrade', 'More time can go to income ideas; most active traders lose.');
    else if (has(ans, 'time', 'some')) add('Side income', ['side'], 'compounding', 'Time and skill earn without risking savings.');
  }
  const lottery = has(ans, 'fun', 'yes') && !has(ans, 'debt', 'yes') && has(ans, 'buffer', 'yes')
    ? { avenues: ['memes', 'predict', 'daytrade'], cap: '≤5% of investable money, an amount you can lose', why: 'Lottery money only: 98.6% of Pump.fun tokens collapsed; 69.2% of retail prediction traders finished below break-even.' }
    : null;
  return { steps, lottery, complete: FIT_QUESTIONS.every((q) => ans[q.id] != null) };
}
