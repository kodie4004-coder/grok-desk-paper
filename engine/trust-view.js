// "How Questpenny works / Why trust us" and the Data status page. Plain words,
// each promise paired with the reason it holds. Data status reads the same
// update times the freshness badges use; nothing here is estimated.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const REPO_URL = 'https://github.com/kodie4004-coder/grok-desk-paper';

export const PROMISES = Object.freeze([
  { id: 'paper', icon: '◎', title: 'Paper money only', body: 'Every amount in the app is paper. There is no deposit, no wallet and no card on file.', proof: 'Live trading is a constant false in engine/mode.js, and a test fails the build if order code appears.' },
  { id: 'custody', icon: '⌂', title: 'We never hold your money', body: 'Questpenny has no accounts to fund and keeps no keys. Your balances on Home are numbers you type in, saved only on this device.', proof: 'No exchange keys exist in the app, the repo or your browser.' },
  { id: 'fees', icon: '¢', title: 'After-fee honesty', body: 'Every result counts the real fee: Kalshi\'s 0.07 × C × P × (1 − P) taker fee, and 1.25% each way plus slippage on coins. Losses are shown as loudly as wins.', proof: 'The same fee function scores the bots, the tickets and your practice calls.' },
  { id: 'bots', icon: '▣', title: 'No fake traders', body: 'Every "trader" here is a labeled, rule-based paper bot with its full record. There are no made-up people, no influencer feeds and no copied trades.', proof: 'Bot records come straight from the runner\'s journal, losers included.' },
  { id: 'leverage', icon: '⚖', title: 'No leverage, small size', body: 'Bots record every line at $2. Nothing borrows, nothing is multiplied, and a loss never makes the next bet bigger.', proof: 'Size controls only re-scale the view; they never feed strategy logic or the edge gate.' },
  { id: 'gate', icon: '🔒', title: 'Live is earned, and still locked', body: 'A bot has to win every holdout window after fees on forward paper lines before it can even be considered. Backtests never promote a bot.', proof: 'Today 0 bots are live. The bot ladder shows exactly what each one still has to prove.' },
  { id: 'sources', icon: '◷', title: 'Sources and freshness on every number', body: 'Rates, prices and records show where they came from and how old they are. Stale data is marked, not hidden.', proof: 'See Data status for each feed\'s age right now.' },
  { id: 'advice', icon: 'ⓘ', title: 'Education, not advice', body: 'Everyone sees the same content. The fit quiz points to types of avenues and lessons, never a specific security. Past returns are history, not a forecast.', proof: 'Framed as impersonal publishing (SEC IA-6050). Make your own decisions.' },
]);

export const HOW_STEPS = Object.freeze([
  ['Public prices in', 'Kalshi 15-minute markets, coin prices and U.S. Treasury rates, all from public feeds.'],
  ['Bots bet paper', 'Each bot follows one written rule and records a $2 paper line, with the fee taken out.'],
  ['Results are scored', 'Every line settles on the real market result. Losing bots get benched.'],
  ['You learn and practice', 'Read the record, take a lesson, or make your own paper call. Nothing touches real money.'],
]);

export function trustHtml({ liveCount = 0, botCount = null } = {}) {
  return `<section class="tr-hero"><img src="office/trust.webp" alt="" width="1280" height="720" class="tr-art" decoding="async"><div><p class="eyebrow">How Questpenny works</p><h2>A practice desk you can check</h2><p>Questpenny is a free, open-source paper-trading desk and money guide. It shows what a strategy would really have earned after fees, so you can learn without risking a dollar.</p></div></section>
  <ol class="tr-steps">${HOW_STEPS.map(([t, b], i) => `<li><span class="tr-n">${i + 1}</span><b>${esc(t)}</b><p>${esc(b)}</p></li>`).join('')}</ol>
  <h2 class="sec">Why trust us</h2>
  <ul class="tr-list">${PROMISES.map((p) => `<li class="tr-item"><span class="tr-ic" aria-hidden="true">${p.icon}</span><div><b>${esc(p.title)}</b><p>${esc(p.body)}</p><small>${esc(p.proof)}</small></div></li>`).join('')}</ul>
  <section class="card tr-facts"><h3>Right now</h3><ul><li><b>${liveCount}</b> bots live</li>${botCount != null ? `<li><b>${botCount}</b> paper bots with public records</li>` : ''}<li><b>$0</b> of your money held</li><li><b>0</b> ads or affiliate links</li></ul></section>
  <section class="card tr-open"><h3>Read the code</h3><p>Every rule, fee formula and gate is public. If a number looks wrong, you can trace it.</p><a class="btn" href="${REPO_URL}" target="_blank" rel="noopener">Open the source on GitHub</a> <button type="button" class="btn ghost" data-tabjump="status">Data status</button></section>
  <p class="mh-notice">Not financial advice · educational · paper only. Questpenny is not a broker, exchange, bank or adviser.</p>`;
}

// One feed's freshness. freshMs / staleMs are per feed: the runner snapshot
// moves every few minutes; rates move daily; the hand-kept list monthly.
export function feedStatus({ id, name, at, freshMs, staleMs, source = '', note = '' }, now = Date.now()) {
  const t = typeof at === 'number' ? at : Date.parse(at || '');
  if (!Number.isFinite(t)) return { id, name, source, note, tone: 'r', word: 'Missing', age: 'no update time', at: null };
  const ms = Math.max(0, now - t);
  const tone = ms <= freshMs ? 'g' : ms <= staleMs ? 'y' : 'r';
  return { id, name, source, note, tone, word: tone === 'g' ? 'Fresh' : tone === 'y' ? 'Slow' : 'Stale', age: ageText(ms), at: new Date(t).toISOString() };
}
export function ageText(ms) {
  if (ms < 90e3) return 'just now';
  if (ms < 3600e3) return `${Math.round(ms / 60e3)} min ago`;
  if (ms < 48 * 3600e3) return `${Math.round(ms / 3600e3)} hr ago`;
  return `${Math.round(ms / 86400e3)} days ago`;
}
const M = 60e3, H = 3600e3, D = 86400e3;
export function dataFeeds(src = {}, now = Date.now()) {
  const list = [
    { id: 'kalshi', name: 'Kalshi 15-minute markets', at: src.kalshiLive || src.kalshi, freshMs: 20 * M, staleMs: 60 * M, source: 'Kalshi public API (runner snapshot, live in the browser when allowed)' },
    { id: 'coins', name: 'Coin prices and picks', at: src.coins, freshMs: 20 * M, staleMs: 60 * M, source: 'DexScreener and RugCheck via the runner' },
    { id: 'bets', name: 'Bot records (bets.json)', at: src.bets, freshMs: 20 * M, staleMs: 60 * M, source: 'The runner\'s paper journal' },
    { id: 'gate', name: 'Edge gate and benches (focus.json)', at: src.focus, freshMs: 3 * H, staleMs: 12 * H, source: 'Runner gate job' },
    { id: 'curve', name: 'Treasury yield curve', at: src.curve, freshMs: 4 * D, staleMs: 7 * D, source: 'U.S. Treasury daily par yield curve' },
    { id: 'cpi', name: 'Inflation (CPI-U)', at: src.cpi, freshMs: 45 * D, staleMs: 75 * D, source: 'BLS public API', note: 'Monthly; BLS skipped October 2025' },
    { id: 'curated', name: 'Bank, CD and money-fund rates', at: src.curated, freshMs: 7 * D, staleMs: 31 * D, source: 'Hand-kept list with a source per row' },
    { id: 'yields', name: 'Staking and stablecoin yields', at: src.yields, freshMs: 12 * H, staleMs: 3 * D, source: 'DefiLlama, trimmed by the runner' },
  ];
  return list.map((f) => feedStatus(f, now));
}
export function statusHtml(feeds = [], { now = Date.now() } = {}) {
  const bad = feeds.filter((f) => f.tone === 'r').length;
  const slow = feeds.filter((f) => f.tone === 'y').length;
  const head = bad ? `${bad} feed${bad === 1 ? '' : 's'} stale or missing` : slow ? `${slow} feed${slow === 1 ? '' : 's'} slow` : 'All feeds fresh';
  return `<section class="st-top is-${bad ? 'r' : slow ? 'y' : 'g'}"><p class="eyebrow">Data status</p><h2><i class="st-dot" aria-hidden="true"></i>${esc(head)}</h2><p class="note">Checked ${esc(new Date(now).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }))} on this device. Stale data stays visible with its age, never silently replaced.</p></section>
  <ul class="st-list">${feeds.map((f) => `<li class="st-row is-${f.tone}"><i class="st-dot" aria-hidden="true"></i><div><b>${esc(f.name)}</b><small>${esc(f.source)}${f.note ? ` · ${esc(f.note)}` : ''}</small></div><span><b>${esc(f.word)}</b><small>${esc(f.age)}</small></span></li>`).join('')}</ul>
  <p class="note">Green: fresh for that feed's normal pace. Amber: slower than usual. Red: stale or missing; numbers from it are marked.</p>`;
}
