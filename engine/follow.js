// Follow paper bots and coin picks. Stored on this device only. A follow
// adds a "Following" feed to the in-app alert inbox built from records the
// runner already writes: settled paper lines in bets.json and the coin-pick
// marks (15 min / 1 hr / 4 hr, after fees) in coin-watch.json. Every bot is a
// rule-based paper bot with its real record. There are no people to follow
// and nothing is copied into a trade.
export const FOLLOW_KEY = 'gd.follow';
export const FOLLOW_MAX = 50;
const okBot = (s) => typeof s === 'string' && /^[A-Za-z0-9_.-]{1,48}$/.test(s);
const okCa = (s) => typeof s === 'string' && /^[A-Za-z0-9]{20,64}$/.test(s);
const money = (x) => `${x > 0.004 ? '+' : x < -0.004 ? '−' : ''}$${Math.abs(x).toFixed(2)}`;

export function cleanFollows(x) {
  const bots = [...new Set((Array.isArray(x?.bots) ? x.bots : []).filter(okBot))].slice(0, FOLLOW_MAX);
  const coins = [];
  for (const c of Array.isArray(x?.coins) ? x.coins : []) if (c && okCa(c.ca) && !coins.some((k) => k.ca === c.ca)) coins.push({ ca: c.ca, symbol: String(c.symbol || '').replace(/[^A-Za-z0-9$._-]/g, '').slice(0, 16) });
  return { bots, coins: coins.slice(0, FOLLOW_MAX) };
}
export function toggleBot(f, id) {
  const cur = cleanFollows(f);
  if (!okBot(id)) return cur;
  return cleanFollows({ ...cur, bots: cur.bots.includes(id) ? cur.bots.filter((b) => b !== id) : [...cur.bots, id] });
}
export function toggleCoin(f, ca, symbol = '') {
  const cur = cleanFollows(f);
  if (!okCa(ca)) return cur;
  return cleanFollows({ ...cur, coins: cur.coins.some((c) => c.ca === ca) ? cur.coins.filter((c) => c.ca !== ca) : [...cur.coins, { ca, symbol }] });
}
export const isFollowingBot = (f, id) => cleanFollows(f).bots.includes(id);
export const isFollowingCoin = (f, ca) => cleanFollows(f).coins.some((c) => c.ca === ca);
export function loadFollows(storage) {
  try { return cleanFollows(JSON.parse(storage?.getItem(FOLLOW_KEY) || 'null')); } catch { return cleanFollows(null); }
}
export function saveFollows(storage, f) {
  const v = cleanFollows(f);
  try { storage?.setItem(FOLLOW_KEY, JSON.stringify(v)); } catch {}
  return v;
}

// New inbox events since the last check. One event per followed bot per
// check (a summary of its newly settled lines, so a busy bot can't flood the
// inbox), and one per new coin-pick mark. The first check only records where
// things stand, so following never replays old history as "new".
export function followEvents(follows, { betsDoc = null, coinWatch = null } = {}, memory = {}, now = Date.now()) {
  const f = cleanFollows(follows);
  const mem = { bots: { ...(memory?.bots || {}) }, marks: [...(memory?.marks || [])] };
  const events = [];
  const rows = Array.isArray(betsDoc?.recent) ? betsDoc.recent : [];
  for (const id of f.bots) {
    const mine = rows.filter((r) => r && r.bot === id && r.settledAt && Number.isFinite(Number(r.pnl)));
    const newest = mine.reduce((m, r) => (r.settledAt > m ? r.settledAt : m), '');
    const seen = mem.bots[id];
    if (seen === undefined) { mem.bots[id] = newest || new Date(now).toISOString(); continue; }
    const fresh = mine.filter((r) => r.settledAt > seen);
    if (!fresh.length) continue;
    mem.bots[id] = newest;
    const net = fresh.reduce((s, r) => s + Number(r.pnl), 0);
    const wins = fresh.filter((r) => r.won).length;
    const fees = fresh.reduce((s, r) => s + (Number(r.fees) || 0), 0);
    events.push({ id: `follow:${id}:${newest}`, type: 'follow', rule: 'follow', at: now, read: false, notify: false, title: `${id}: ${fresh.length === 1 ? `${fresh[0].won ? 'won' : 'lost'} ${money(net)}` : `${fresh.length} lines settled, ${money(net)}`}`, body: `Paper bot, after ${money(fees).replace('+', '')} in fees. ${wins} of ${fresh.length} won. Real record, $2 paper size.` });
  }
  const seenMarks = new Set(mem.marks);
  const first = !memory?.marks;
  for (const c of f.coins) {
    for (const p of (coinWatch?.log || []).filter((x) => x && x.ca === c.ca)) {
      for (const k of ['m15', 'h1', 'h4']) {
        const m = p.marks?.[k];
        if (!m || !Number.isFinite(Number(m.net))) continue;
        const key = `${p.id}|${k}`;
        if (seenMarks.has(key)) continue;
        seenMarks.add(key);
        if (first) continue;
        const label = k === 'm15' ? '15 min' : k === 'h1' ? '1 hour' : '4 hours';
        events.push({ id: `follow:${key}`, type: 'follow', rule: 'follow', at: now, read: false, notify: false, title: `$${p.symbol || c.symbol || c.ca.slice(0, 4)} pick, ${label} later: ${(Number(m.net) * 100).toFixed(1)}%`, body: 'After the 1.25% fee each way and slippage. A paper watch idea, not advice.' });
      }
    }
  }
  mem.marks = [...seenMarks].slice(-600);
  return { events: events.slice(0, 20), memory: mem };
}
