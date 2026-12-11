// Today's picks: validation for data/market-brief.json, the on-device stock watchlist,
// and small formatters. Pure functions, no DOM. The feed schema is documented in docs/market-brief.md.

export const BRIEF_URL = 'data/market-brief.json';
export const WATCH_KEY = 'gd.stockwatch';
export const WATCH_MAX = 30;
export const STALE_HOURS = 96; // covers a weekend plus a market holiday between weekday 8:45 AM ET runs
export const KINDS = Object.freeze(['earnings', 'guidance', 'momentum', 'sector', 'event']);
export const MAX = Object.freeze({ pulse: 8, macro: 8, ideas: 5, more: 2, sources: 12 });
export const DISCLAIMER = 'Research ideas only, not financial advice. Nobody here knows what a stock will do next. Do not invest money you may need soon, and never risk more than you can afford to lose. Your watchlist stays on this device.';

const str = (x, n) => (typeof x === 'string' ? x.replace(/\s+/g, ' ').trim().slice(0, n) : '');
const num = (x) => (typeof x === 'number' && Number.isFinite(x) ? x : null);
export const safeUrl = (u) => { try { const x = new URL(String(u)); return x.protocol === 'https:' ? x.href : ''; } catch { return ''; } };
export const cleanTicker = (t) => { const s = String(t || '').trim().toUpperCase(); return /^[A-Z]{1,5}([.-][A-Z])?$/.test(s) ? s : ''; };
export const yahooUrl = (t) => `https://finance.yahoo.com/quote/${encodeURIComponent(cleanTicker(t) || String(t || '').toUpperCase())}`;

function cleanSource(s) {
  const url = safeUrl(s?.url); const name = str(s?.name, 70);
  return url && name ? { name, url } : null;
}
const list = (x, f, max) => (Array.isArray(x) ? x.map(f).filter(Boolean).slice(0, max) : []);

function cleanIdea(i) {
  const ticker = cleanTicker(i?.ticker); const name = str(i?.name, 50); const thesis = str(i?.thesis, 420);
  if (!ticker || !name || !thesis) return null;
  const kind = KINDS.includes(i.kind) ? i.kind : 'event';
  return {
    ticker, name, kind, badge: str(i.badge, 24) || kind[0].toUpperCase() + kind.slice(1),
    price: str(i.price, 16), changePct: num(i.changePct), asOf: str(i.asOf, 40),
    thesis, setup: str(i.setup, 300), risk: str(i.risk, 300),
    url: safeUrl(i.url) || yahooUrl(ticker),
    sources: list(i.sources, cleanSource, 3),
  };
}
function cleanPulse(p) {
  const label = str(p?.label, 30); const value = str(p?.value, 20);
  if (!label || !value) return null;
  return { id: str(p.id, 20) || label.toLowerCase().replace(/[^a-z0-9]+/g, ''), label, value, changePct: num(p.changePct), note: str(p.note, 120), asOf: str(p.asOf, 40), source: cleanSource(p.source) };
}
function cleanMacro(m) {
  const title = str(m?.title, 90); const date = /^\d{4}-\d{2}-\d{2}$/.test(m?.date) ? m.date : '';
  if (!title || !date) return null;
  return { date, time: str(m.time, 24), title, note: str(m.note, 160), url: safeUrl(m.url) };
}
function cleanMore(m) {
  const title = str(m?.title, 60); const body = str(m?.body, 420);
  if (!title || !body) return null;
  const tickers = (Array.isArray(m.tickers) ? m.tickers : []).map(cleanTicker).filter(Boolean).slice(0, 4);
  return { id: str(m.id, 20) || title.toLowerCase().replace(/[^a-z0-9]+/g, '-'), title, body, tickers, url: safeUrl(m.url) || (tickers[0] ? yahooUrl(tickers[0]) : ''), asOf: str(m.asOf, 40) };
}

// Returns a safe brief, or null when the document is not usable (wrong schema, no valid timestamp, nothing to show).
export function cleanBrief(raw) {
  if (!raw || typeof raw !== 'object' || raw.schema !== 1) return null;
  const at = Date.parse(raw.asOf);
  if (!Number.isFinite(at)) return null;
  const pulse = list(raw.pulse, cleanPulse, MAX.pulse);
  const ideas = list(raw.ideas, cleanIdea, MAX.ideas);
  if (!pulse.length && !ideas.length) return null;
  const seen = new Set();
  return {
    schema: 1, asOf: new Date(at).toISOString(), session: str(raw.session, 40),
    mood: { state: raw.mood?.state === 'caution' ? 'caution' : 'normal', headline: str(raw.mood?.headline, 70), note: str(raw.mood?.note, 360) },
    pulse, macro: list(raw.macro, cleanMacro, MAX.macro),
    ideas: ideas.filter((i) => (seen.has(i.ticker) ? false : (seen.add(i.ticker), true))),
    more: list(raw.more, cleanMore, MAX.more), sources: list(raw.sources, cleanSource, MAX.sources),
  };
}

export const ET = 'America/New_York';
export function etLabel(ms) {
  const d = new Date(ms);
  if (!Number.isFinite(d.getTime())) return '';
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: ET, weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true }).formatToParts(d).map((x) => [x.type, x.value]));
  return `${p.weekday} ${p.month} ${p.day}, ${p.hour}:${p.minute} ${p.dayPeriod} ET`;
}
export const etDate = (ms) => new Intl.DateTimeFormat('en-CA', { timeZone: ET, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));
export function macroWhen(date, now) {
  const today = etDate(now);
  if (date === today) return 'Today';
  const d = new Date(`${date}T12:00:00Z`);
  const label = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric' }).format(d);
  return label;
}
export const macroPast = (date, now) => date < etDate(now);

export const briefAgeHours = (brief, now = Date.now()) => (brief ? (now - Date.parse(brief.asOf)) / 3600000 : Infinity);
export const isStale = (brief, now = Date.now()) => briefAgeHours(brief, now) > STALE_HOURS;
// The feed asks for caution, or has nothing worth listing: say so plainly instead of padding the page.
export const isCautious = (brief) => !!brief && (brief.mood.state === 'caution' || brief.ideas.length === 0);

export const fmtPct = (p) => (p == null ? '' : `${p > 0 ? '+' : p < 0 ? '−' : ''}${Math.abs(p).toFixed(2)}%`);
export const pctDir = (p) => (p == null ? 'flat' : p > 0 ? 'up' : p < 0 ? 'dn' : 'flat');

// Watchlist: [{t, n, at}] saved on this device only. Names are kept so a saved stock still shows after the daily brief rotates.
export function cleanWatch(raw) {
  const seen = new Set();
  return (Array.isArray(raw) ? raw : []).map((x) => {
    const t = cleanTicker(typeof x === 'string' ? x : x?.t);
    return t ? { t, n: str(x?.n, 50), at: Number.isFinite(x?.at) ? x.at : 0 } : null;
  }).filter((x) => x && !seen.has(x.t) && (seen.add(x.t), true)).slice(0, WATCH_MAX);
}
export function readWatch(storage) { try { return cleanWatch(JSON.parse(storage.getItem(WATCH_KEY) || '[]')); } catch { return []; } }
export function writeWatch(storage, w) { try { storage.setItem(WATCH_KEY, JSON.stringify(cleanWatch(w))); return true; } catch { return false; } }
export const isWatched = (w, t) => w.some((x) => x.t === cleanTicker(t));
export function toggleWatch(w, ticker, name = '', now = Date.now()) {
  const t = cleanTicker(ticker);
  if (!t) return w;
  if (isWatched(w, t)) return w.filter((x) => x.t !== t);
  return cleanWatch([{ t, n: name, at: now }, ...w]);
}
