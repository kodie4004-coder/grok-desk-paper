// Layout and keyboard rules for phone, laptop and desktop. Pure, so the
// breakpoints and shortcuts are tested in node.
export const BREAKPOINTS = Object.freeze({ desktop: 900, wide: 1360 });
// Five top tabs. Every older tab id still works as a deep link and lands
// inside its group (see groupOf): the trading desk and its pages live under
// Desk, settings under Me.
export const NAV_TABS = Object.freeze(['hub', 'grow', 'desk', 'learn', 'me']);
export const NAV_LABELS = Object.freeze({ hub: 'Home', grow: 'Grow', desk: 'Desk', learn: 'Learn', me: 'Me' });
// Desk pages: the segmented switch, then the extra pages.
export const DESK_SEGS = Object.freeze(['home', 'office', 'bets', 'coins', 'brain']);
export const DESK_LABELS = Object.freeze({ home: 'Desk', office: 'Office', bets: 'Bets', coins: 'Coins', brain: 'Bots' });
export const DESK_EXTRA = Object.freeze(['coach', 'ladder', 'train', 'arena', 'calendar', 'predict', 'score', 'agents', 'activity', 'more']);
export const GROW_SEGS = Object.freeze(['rates', 'time', 'avenues']);
const GROUP = { hub: 'hub', grow: 'grow', learn: 'learn', break: 'learn', me: 'me', settings: 'me', trust: 'me', status: 'me' };
for (const t of [...DESK_SEGS, ...DESK_EXTRA]) GROUP[t] = 'desk';
export function groupOf(tab) {
  return GROUP[tab] || 'hub';
}
export function knownTab(tab) {
  return tab === 'desk' || Object.prototype.hasOwnProperty.call(GROUP, tab);
}
// A top-tab press: Desk returns to the last desk page you were on.
export function tabFor(top, lastDesk = 'home') {
  if (top === 'desk') return DESK_SEGS.includes(lastDesk) || DESK_EXTRA.includes(lastDesk) ? lastDesk : 'home';
  return NAV_TABS.includes(top) ? top : 'hub';
}

export function layoutFor(width) {
  const w = Number(width) || 0;
  if (w >= BREAKPOINTS.wide) return 'wide';
  if (w >= BREAKPOINTS.desktop) return 'desktop';
  return 'phone';
}
export const isDesk = (width) => layoutFor(width) !== 'phone';

// How many dashboard columns the home grid uses.
export function gridColumns(width) {
  const l = layoutFor(width);
  return l === 'wide' ? 3 : l === 'desktop' ? 2 : 1;
}

// Sheet placement: bottom sheet on phones, side drawer on laptop/desktop.
export function sheetMode(width) {
  return isDesk(width) ? 'drawer' : 'sheet';
}

// Key -> action. Ignored while typing in a field, and with Ctrl/Meta/Alt.
export function shortcutFor(e = {}) {
  const tag = String(e.targetTag || '').toUpperCase();
  if (e.ctrlKey || e.metaKey || e.altKey) return null;
  if (e.key === 'Escape') return { type: 'close' };
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.editable) return null;
  if (/^[1-5]$/.test(e.key || '')) return { type: 'tab', tab: NAV_TABS[Number(e.key) - 1] };
  if (e.key === '/') return { type: 'search' };
  if (e.key === '?') return { type: 'help' };
  if (e.key === 'c' || e.key === 'C') return { type: 'controls' };
  if (e.key === 'r' || e.key === 'R') return { type: 'refresh' };
  if (e.key === 'b' || e.key === 'B') return { type: 'tab', tab: 'bets' };
  return null;
}

export const SHORTCUTS = Object.freeze([
  ['1–5', 'Home, Grow, Desk, Learn, Me'],
  ['B', 'Bets'],
  ['/', 'Search bets'],
  ['C', 'Bet controls'],
  ['R', 'Refresh data'],
  ['Esc', 'Close a panel'],
  ['?', 'This list'],
]);
