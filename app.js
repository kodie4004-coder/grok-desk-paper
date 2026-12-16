// Questpenny UI. PAPER ONLY: the engine below moves numbers, never money.
import { DEFAULT_SETTINGS, RESEARCH_PRIOR, calibration, settingsLocked, updateSettings, strategyHealth, participationDecision, equityDrawdown } from './engine/core.js';
import { SLOT_IDS, SLOT_SPEC, slotStatus, emptySlots } from './engine/strategies.js';
import { SLOT_PRIOR } from './engine/slot-prior.js';
import { ACTIVE, activePace } from './engine/active.js';
import { PREDICT_PRIOR } from './engine/predict-prior.js';
import { KALSHI_PRIOR } from './engine/kalshi-prior.js';
import { loadKalshiBoard, reviewKalshi, quoteAge } from './engine/kalshi.js';
import { reviewArena, placePick, loadSpots, loadBook, ARENA_SIZE, arenaIdeas } from './engine/arena.js';
import { levelOf, streak, achievements } from './engine/game.js';
import { migrate, exportHistory, importHistory, historyCsv } from './engine/store.js';
import { GATE_PRIOR } from './engine/gate-prior.js';
import { MAJORS_PRIOR } from './engine/majors-prior.js';
import { createLiveSource, createReplaySource } from './engine/data.js';
import { newState, startSession, endSession, tick, mark, recap, equityNow, serialize, fmtP, short } from './engine/engine.js';
import { memeBooks, watchHealth, watchHealthLine } from './engine/meme.js';
import { upgradeLines, challengerRows } from './engine/upgrades.js';
import { guardChallengersHtml } from './engine/guard-view.js';
import { diagnoseMeme, repairGate, REPAIR_MIN_N, REPAIR_SIZE_USD } from './engine/repair.js';
import { focusCardHtml } from './engine/focus-view.js';
import { setRollingBench } from './engine/focus-plan.js';
import { todayHeaderHtml } from './engine/today-view.js';
import { freshCalibration } from './engine/calibration.js';
import { freshDecay, recentFormChipHtml } from './engine/decay.js';
import { deskHomeHtml, agentGridHtml, botChipsHtml, gateMeterHtml, gateListHtml, botSheetHtml, gateSummary, FAMILY } from './engine/home-view.js';
import { withoutQuoteErrors } from './engine/quote-guard.js';
import { repairCardHtml } from './engine/repair-view.js';
import { coinWatchHtml, pickSheetHtml } from './engine/coin-watch-view.js';
import { seenSnapshot, awaySummary, awayHtml, todayStripHtml, clockText } from './engine/away.js';
import { feedSheetHtml, shareModel, SHARE_URL } from './engine/feed-view.js';
import { normalizeBetSettings, settingsFileText, readSettingsText, BUYIN_MIN, BUYIN_MAX, RECORDED_STAKE } from './engine/bets.js';
import { betsViewHtml, betSheetHtml, controlsSheetHtml, viewRows, betTotals, skelHtml, money as betMoney, bigMoney, PAPER } from './engine/bets-view.js';
import { chartSvg, chartCardHtml, inRange, nearestPoint, fmtValue, freshHtml, freshness, RANGE_KEYS } from './engine/chart.js';
import { pnlSeries } from './engine/bets.js';
import { isSim, simLabel, decodeLines, simBook, simDoc, simDecay, simCurve } from './engine/sim.js';
import { layoutFor, isDesk, shortcutFor, sheetMode, SHORTCUTS, NAV_TABS, groupOf, knownTab, tabFor, DESK_SEGS, DESK_LABELS } from './engine/layout.js';
import { cleanAccount, netWorth, priciestDebt, cleanGoal, goalProgress, STARTER_GOALS } from './engine/money.js';
import { CURVE_URL, IBOND_URL, AUCTIONS_URL, CPI_URL, yyyymm, parseCurveXml, parseIbond, parseAuctions, parseCpi, boardRows, curveRate } from './engine/rates.js';
import { fitResult, FIT_QUESTIONS } from './engine/fit-quiz.js';
import { lessonById, answerLesson, learnProgress } from './engine/lessons.js';
import { academySummary, academyBadges, playerStart, playerNext, playerPick, playerAdvance } from './engine/academy.js';
import { academyHtml, lessonPlayerHtml } from './engine/academy-view.js';
import { hubHtml, deskPnlHtml, accountsSheetHtml, goalsSheetHtml, rateBoardHtml, timeMachineHtml, tmOutHtml, tmControlsHtml, TM_DEFAULT, avenuesHtml, fitSheetHtml, meTopHtml, segHtml, dayLabel } from './engine/money-views.js';
import { emptyTrainer, placeTrainerCall, settleTrainer, trainerStats, trainerTips, brierVerdict, lessonText, feeBreakEvenTable, feeAskNote, TRAINER_STAKE, callStreak } from './engine/trainer.js';
import { resolveMode, liveReadiness } from './engine/mode.js';
import { preTradeCheck, preTradeCoin, ticketHtml } from './engine/ticket.js';
import { dayKey, localOffset, dayTotals, calendarHtml, daySheetHtml, calendarShareModel } from './engine/calendar.js';
import { windowOf, candlePoints, coinbaseUrl, lineMarks, coinMarks, replayFrame, REPLAY_STEPS } from './engine/replay.js';
import { ALERT_TYPES, DEFAULT_RULES, cleanRule, cleanRules, ruleText, emptyMemory, evaluateAlerts, addToInbox, unreadCount } from './engine/user-alerts.js';
import { callItHtml, pickCallMarket } from './engine/callit-view.js';
import { officeRoster, officeHtml, ladderHtml, officeBotSheetHtml } from './engine/office.js';
import { draftBet, draftSheetHtml } from './engine/draft.js';
import { coachFeed, preTradeNudges, cleanJournal, addJournal, noteJournal, journalRows, journalStats, ACKS, COACH_JOURNAL_KEY } from './engine/coach.js';
import { coachHtml, coachTicketHtml } from './engine/coach-view.js';
import { BREAK_KEY, BREATH_CYCLES, breathAt, cleanBreak, recordPlay, breakBadges, stepAwayNudge, sortDeal, sortPick, scamDeal, scamPick, hiloDeal, hiloPick, hiloLesson, runnerStart, runnerYear, runnerCoin, runnerFee, runnerSummary, RUNNER_YEARS, SORT_ROUND } from './engine/break.js';
import { breakHtml, breatheHtml, runnerHtml, sortHtml, scamHtml, hiloHtml, rideHtml, catchHtml, endHtml as breakEndHtml } from './engine/break-view.js';
import { rideWindow, rideResult, mountRide, mountCatch } from './engine/play.js';
import { LP_KEY, cleanLifePath, hasAnswers, rankPaths, mergeIntoResume } from './engine/lifepath.js';
import { lifePathHtml } from './engine/lifepath-view.js';
import { MASCOT_KEY, MASCOTS, cleanPick, mascotTileHtml, mascotSheetHtml } from './engine/mascot-view.js';
import { ARCADE_KEY, cleanArcade, addScore, checkDaily, dailyStreakNow, levelInfo, newUnlocks, unlocked, comboPoints, cardLimit, DAILY_XP, freedomStart, freedomTurn, freedomEvent, freedomScore, fiTarget, tyStart, tyBuy, tyMonth, tyWorth } from './engine/arcade.js';
import { freedomPickHtml, freedomTurnHtml, tycoonHtml } from './engine/arcade-view.js';
import { loadFollows, saveFollows, toggleBot, toggleCoin, followEvents } from './engine/follow.js';
import { trustHtml, statusHtml, dataFeeds, ageText } from './engine/trust-view.js';
import { cleanPortfolio, cleanTicker, splitBuyIn, validDoc as validPriceDoc } from './engine/portfolio.js';
import { BRIEF_URL, cleanBrief, readWatch, writeWatch, toggleWatch, cleanTicker as mbTicker } from './engine/market.js';
import { marketHtml, marketEntryHtml } from './engine/market-view.js';
import { portfoliosHtml, portfolioSheetHtml, builderSheetHtml } from './engine/portfolio-view.js';
import { interpret, plan as novaPlan, briefing as novaBriefing, summary as novaSummary, cleanBudgets, cleanPlans, cleanCheckin, cleanHustles, cleanTickerWatch, checkinIcs, checkinDue, record as novaRecord, undoLast, cleanHistory, HISTORY_KEY, STORES as NOVA_STORES, MANAGER_NAME } from './engine/manager.js';
import { novaHtml, entryHtml, novaHomeCardHtml } from './engine/nova-view.js';
import { understand, cleanEndpoint, AI_KEY } from './engine/nova-ai.js';
import { cleanProfile, freedomPlan, moneyMoves, yearsToTarget, FREEDOM_KEY, EXAMPLE_PROFILE } from './engine/freedom.js';
import { freedomHeroHtml, nextMoveHtml, ladderHtml as moveLadderHtml, pathCardHtml, quickNavHtml, profileSheetHtml } from './engine/freedom-view.js';
import { cleanSavings, toggleStep, SAVINGS_KEY, CHALLENGES } from './engine/savings.js';
import { CH_KEY, cleanChallenges, migrateOld, startChallenge, quitChallenge, checkIn, progressOf } from './engine/challenges.js';
import { challengesPageHtml, celebrateHtml } from './engine/challenges-view.js';
import { saveHtml } from './engine/savings-view.js';
import { validCareers, raiseEffect } from './engine/careers.js';
import { earnHtml, careerSheetHtml } from './engine/careers-view.js';
import { RESUME_KEY, EXAMPLE_RESUME, cleanResume, setPath, getPath, summaryDraft, resumeText, buildDocx, fileBase, GUIDED_STEPS, isEmpty as resumeEmpty } from './engine/resume.js';
import { resumeHtml, resumeDocHtml, checksHtml } from './engine/resume-view.js';
import { IMPORT_MAX_BYTES, kindOf, docxToText, pdfToText, parseResumeText } from './engine/resume-parse.js';
import { extractProfile, matchCareers, raiseMove, lessonsFor, resumeIntent } from './engine/resume-match.js';
import { importHtml, matchHtml, novaRead } from './engine/match-view.js';
import { marketBrief, longRun, personalRead, moneyMovesList } from './engine/analyst.js';
import { investHeroHtml, movesHtml, analystHtml } from './engine/analyst-view.js';

const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const money = (x, sign) => (x == null ? '–' : (sign && x > 0 ? '+' : x < 0 ? '−' : '') + '$' + Math.abs(x).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
function eqParts(x) {
  const parts = new Intl.NumberFormat(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).formatToParts(Math.abs(x));
  let head = '', cents = '';
  let seen = false;
  for (const p of parts) {
    if (p.type === 'decimal') { seen = true; cents += p.value; continue; }
    if (seen && p.type === 'fraction') cents += p.value;
    else head += p.value;
  }
  return `${x < 0 ? '−' : ''}$${head}<small>${cents}</small>`;
}
function eqHtml(x) {
  return `<span class="eq count ${x < 0 ? 'r' : ''}" data-count="${x}" data-count-key="equity">${eqParts(x)}</span>`;
}
function countSpan(n, signed, key, raw) {
  const shown = raw != null ? '$' + raw : money(n, signed);
  return `<span class="count" data-count="${n}" data-count-key="${key}"${signed ? ' data-sign="1"' : ''}${raw != null ? ` data-raw="${esc(String(raw))}"` : ''}>${shown}</span>`;
}
function runCounts() {
  if (!ui.counts) ui.counts = new Map();
  const reduce = !motionOn();
  document.querySelectorAll('[data-count]').forEach((el) => {
    const key = el.dataset.countKey;
    const target = Number(el.dataset.count);
    if (!key || !Number.isFinite(target)) return;
    const prev = ui.counts.has(key) ? ui.counts.get(key) : (el.dataset.countFrom != null ? Number(el.dataset.countFrom) : null);
    ui.counts.set(key, target);
    if (prev == null || reduce || Math.abs(target - prev) < 0.0000001) return;
    const from = prev;
    const t0 = performance.now();
    const paint = (val, done) => {
      if (!el.isConnected) return;
      if (el.classList.contains('eq')) {
        el.classList.toggle('r', val < 0);
        el.innerHTML = eqParts(done ? target : val);
      } else if (el.dataset.raw != null && !done) {
        const digits = (el.dataset.raw.split('.')[1] || '').length;
        el.textContent = (val < 0 ? '−' : '') + '$' + Math.abs(val).toFixed(Math.min(8, Math.max(2, digits)));
      } else if (done && el.dataset.raw != null) {
        el.textContent = '$' + el.dataset.raw;
      } else el.textContent = (el.dataset.big ? bigMoney : money)(done ? target : val, el.dataset.sign === '1');
    };
    const step = (now) => {
      const p = Math.min(1, (now - t0) / 420);
      const eased = 1 - (1 - p) ** 3;
      paint(from + (target - from) * eased, p === 1);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}
const tm = (t) => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
const dur = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 3600)}h ${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}m ${String(s % 60).padStart(2, '0')}s`; };

// ---------- storage (IndexedDB for state, localStorage for settings) ----------
const db = new Promise((res, rej) => { const r = indexedDB.open('grokdesk', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const idb = {
  async get(k) { const d = await db; return new Promise((res) => { const q = d.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result); q.onerror = () => res(null); }); },
  async set(k, v) { const d = await db; return new Promise((res) => { const tx = d.transaction('kv', 'readwrite'); tx.objectStore('kv').put(v, k); tx.oncomplete = res; tx.onerror = res; }); },
};
const loadSettings = () => { try { return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem('gd.settings') || '{}') }; } catch { return { ...DEFAULT_SETTINGS }; } };
const saveSettings = (s) => localStorage.setItem('gd.settings', JSON.stringify(s));

const ui = { tab: 'hub', deskLast: 'home', tf: 'all', market: 'all', logFilter: 'all', replay: null, busy: false, notify: localStorage.getItem('gd.notify') === '1', arena: 'feed', sound: localStorage.getItem('gd.sound') === '1', coinAlerts: localStorage.getItem('gd.coinAlerts') === '1', memeJournal: [], train: 'call', haptics: localStorage.getItem('gd.haptics') !== '0', motion: localStorage.getItem('gd.motion') !== '0', remind: localStorage.getItem('gd.remind') === '1', coinFilter: 'all', trainSide: '', trainConf: '60' };
if (localStorage.getItem('gd.motion') === '0') document.documentElement.classList.add('motion-off');
// Public demo mode (?demo=1): the same public paper data, nothing saved,
// controls read-only, no personal fields. For the promo link.
const DEMO = new URLSearchParams(location.search).get('demo') === '1';
if (DEMO) document.documentElement.classList.add('demo');
function loadBetSettings() {
  if (DEMO) return normalizeBetSettings(null);
  try { return normalizeBetSettings(JSON.parse(localStorage.getItem('gd.bets') || 'null')); } catch { return normalizeBetSettings(null); }
}
function saveBetSettings() { if (!DEMO) localStorage.setItem('gd.bets', JSON.stringify(ui.bets)); }
ui.bets = loadBetSettings();
ui.betsFilt = { bot: 'all', market: 'all', status: 'all', counted: 'all', q: '' };
ui.betsSort = { key: 'time', dir: 'desc' };
ui.layout = layoutFor(window.innerWidth);
document.documentElement.dataset.layout = ui.layout;
if (localStorage.getItem('gd.theme') === 'light') document.documentElement.dataset.theme = 'light';
let live = null;          // live state
let state = null;         // what is on screen (live or replay)
const src = createLiveSource();

async function persist() { if (ui.shotLock || DEMO || !live) return; await idb.set('state', serialize(live)); }
function motionOn() {
  if (document.documentElement.classList.contains('motion-off')) return false;
  return !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}
function haptic(pattern = 12) {
  if (!ui.gestured || localStorage.getItem('gd.haptics') === '0') return;
  try { navigator.vibrate?.(pattern); } catch { /* this phone has no vibration */ }
}
document.addEventListener('pointerdown', () => { ui.gestured = true; }, { passive: true });
let audioCtx;
function blip(win) {
  if (!ui.sound) return;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  const ctx = audioCtx || (audioCtx = new Ctx());
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.frequency.value = win ? 740 : 180;
  g.gain.value = 0.04;
  o.connect(g); g.connect(ctx.destination);
  o.start();
  o.stop(ctx.currentTime + 0.12);
}
let trainerBook = null;
function loadTrainer() {
  if (trainerBook) return trainerBook;
  try { trainerBook = { ...emptyTrainer(), ...JSON.parse(localStorage.getItem('gd.trainer') || '{}') }; }
  catch { trainerBook = emptyTrainer(); }
  trainerBook.open ||= [];
  trainerBook.closed ||= [];
  trainerBook.xp ||= 0;
  trainerBook.stakeUsd = TRAINER_STAKE;
  return trainerBook;
}
function saveTrainer() {
  if (!trainerBook || ui.shotLock) return;
  trainerBook.stakeUsd = TRAINER_STAKE;
  localStorage.setItem('gd.trainer', JSON.stringify(trainerBook));
}
function watchSet() {
  try { return new Set(JSON.parse(localStorage.getItem('gd.watch') || '[]')); } catch { return new Set(); }
}
function saveWatch(set) { localStorage.setItem('gd.watch', JSON.stringify([...set])); }

// ---------- toasts / notifications ----------
function toast(e) {
  const el = document.createElement('div');
  const copy = e.kind === 'copy';
  el.className = 'toast ' + (copy ? 'copied' : e.side === 'buy' ? 'buy' : e.pnl > 0 ? 'win' : e.pnl < 0 ? 'loss' : '');
  el.setAttribute('role', 'status');
  if (e.key) { document.querySelectorAll(`#toasts [data-key="${e.key}"]`).forEach((n) => n.remove()); el.dataset.key = e.key; }
  el.textContent = copy ? 'Copied' : (state?.mode === 'replay' ? '[REPLAY] ' : '[PAPER] ') + e.text;
  $('#toasts').prepend(el); setTimeout(() => el.remove(), copy ? 1400 : 5000);
  if (ui.notify && state?.mode !== 'replay' && 'Notification' in window && Notification.permission === 'granted' && document.hidden) {
    try { new Notification('Questpenny (paper)', { body: e.text, icon: 'icons/icon-192.png' }); } catch {}
  }
}

// ---------- live loop ----------
async function liveTick() {
  if (!live || !live.running || ui.busy || ui.replay) return;
  ui.busy = true;
  try { await tick(live, src, Date.now(), toast); await persist(); } finally { ui.busy = false; }
  render();
}
function scanEveryMs(st) {
  if (!st?.settings) return 60000;
  return (st.settings.activeMode === true ? (st.settings.activeTickSec || ACTIVE.tickSec) : (st.settings.tickSec || 60)) * 1000;
}
async function liveMark() {
  const activeOpen = live?.settings?.activeMode === true && (live.activeOpen || []).length;
  if (!live?.running || ui.busy || ui.replay || (!live.open.length && !activeOpen)) return;
  const markSec = live.settings.markSec || 0;
  if (!(markSec > 0)) return;
  if (Date.now() - Math.max(live.lastMarkAt || 0, live.lastTickAt || 0) < markSec * 1000) return;
  ui.busy = true;
  try { await mark(live, src, Date.now(), toast); await persist(); } finally { ui.busy = false; }
  render();
}
setInterval(() => {
  if (live?.running && !ui.replay) {
    const due = Date.now() - (live.lastTickAt || 0) >= scanEveryMs(live);
    if (due) liveTick(); else liveMark();
  }
  updateTimer();
  if (live?.running || groupOf(ui.tab) === 'desk') maybeHealQuote();
}, 1000);

// ---------- replay ----------
async function startReplay() {
  let tape;
  try {
    if (!('DecompressionStream' in window)) throw new Error('no gzip');
    const res = await fetch('replay/tape.json.gz'); if (!res.ok) throw new Error('no gz');
    tape = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).json();
  } catch {
    try { tape = await (await fetch('replay/tape.json.gz')).json(); } // server already decoded it
    catch { tape = await (await fetch('replay/tape.json')).json(); }
  }
  const rs = createReplaySource(tape);
  const st = JSON.parse(JSON.stringify(tape.meta.initialState));
  st.mode = 'replay';
  ui.replay = { tape, i: 0, timer: null };
  state = st;
  $('#modeBadge').className = 'badge replay'; $('#modeBadge').textContent = 'REPLAY · paper, recorded';
  const b = $('#replayBanner'); b.classList.remove('hidden');
  b.innerHTML = `REPLAY of a paper session recorded ${esc(new Date(tape.meta.recordedAt).toLocaleString())} from live public data. Not live, not real money. <button class="btn" id="exitReplay" style="padding:4px 8px;font-size:12px;margin-left:6px">Exit</button>`;
  $('#exitReplay').onclick = stopReplay;
  const step = async () => {
    if (!ui.replay) return;
    const tk = tape.ticks[ui.replay.i++];
    if (!tk) { endSession(state, tape.ticks.at(-1).t); render(); return; }
    await tick(state, rs, tk.t, toast); render();
    const delay = new URLSearchParams(location.search).get('fast') === '1' ? 0 : 350;
    ui.replay.timer = setTimeout(step, delay);
  };
  render(); step();
}
function stopReplay() {
  if (ui.replay?.timer) clearTimeout(ui.replay.timer);
  ui.replay = null; state = live;
  $('#modeBadge').className = 'badge paper'; $('#modeBadge').textContent = 'PAPER MODE · fake money';
  $('#replayBanner').classList.add('hidden'); render();
}

// ---------- chart ----------
function drawChart(cv, st) {
  const dpr = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight;
  cv.width = W * dpr; cv.height = H * dpr; const c = cv.getContext('2d'); c.scale(dpr, dpr);
  const nowT = st.running ? (st.lastTickAt || Date.now()) : (st.endedAt || st.lastTickAt || Date.now());
  const span = { '15m': 15 * 60000, '1h': 3600000, all: Infinity }[ui.tf];
  const pts = st.equity.filter((p) => nowT - p.t <= span);
  c.fillStyle = '#07090c'; c.fillRect(0, 0, W, H);
  if (pts.length < 2) { c.fillStyle = '#8a96a3'; c.font = '12px sans-serif'; c.fillText('Equity line appears after the first ticks', 12, H / 2); return; }
  const t0 = pts[0].t, t1 = pts.at(-1).t || t0 + 1;
  let lo = Math.min(...pts.map((p) => p.v), st.startBank), hi = Math.max(...pts.map((p) => p.v), st.startBank);
  const pad = Math.max(1, (hi - lo) * 0.15); lo -= pad; hi += pad;
  const X = (t) => 8 + ((t - t0) / Math.max(1, t1 - t0)) * (W - 16), Y = (v) => H - 14 - ((v - lo) / (hi - lo)) * (H - 28);
  c.strokeStyle = '#243040'; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(0, Y(st.startBank)); c.lineTo(W, Y(st.startBank)); c.stroke(); c.setLineDash([]);
  const up = pts.at(-1).v >= st.startBank;
  const stroke = up ? '#3dff9a' : '#ff5d73';
  c.beginPath();
  pts.forEach((p, i) => (i ? c.lineTo(X(p.t), Y(p.v)) : c.moveTo(X(p.t), Y(p.v))));
  c.lineTo(X(pts.at(-1).t), H); c.lineTo(X(pts[0].t), H); c.closePath();
  const grad = c.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, up ? 'rgba(61,255,154,.28)' : 'rgba(255,93,115,.22)');
  grad.addColorStop(1, 'rgba(7,9,12,0)');
  c.fillStyle = grad; c.fill();
  c.beginPath();
  pts.forEach((p, i) => (i ? c.lineTo(X(p.t), Y(p.v)) : c.moveTo(X(p.t), Y(p.v))));
  c.strokeStyle = stroke; c.lineWidth = 2; c.stroke();
  const end = pts.at(-1);
  c.fillStyle = stroke; c.beginPath(); c.arc(X(end.t), Y(end.v), 3.5, 0, 7); c.fill();
  for (const m of st.markers.filter((m) => m.t >= t0)) {
    const x = X(m.t), y = Y(m.v);
    c.fillStyle = m.kind === 'buy' ? '#5aa8ff' : m.kind === 'tp' ? '#2fd27a' : m.kind === 'stop' ? '#ff5468' : '#ffc94d';
    c.beginPath();
    if (m.kind === 'stop') { c.moveTo(x - 4, y - 4); c.lineTo(x + 4, y + 4); c.moveTo(x + 4, y - 4); c.lineTo(x - 4, y + 4); c.strokeStyle = c.fillStyle; c.lineWidth = 2; c.stroke(); }
    else { c.arc(x, y, m.kind === 'buy' ? 3 : 4, 0, 7); c.fill(); }
  }
  c.fillStyle = '#8a96a3'; c.font = '10px sans-serif';
  c.fillText(money(hi - pad), 4, 11); c.fillText(money(lo + pad), 4, H - 3);
}

// ---------- views ----------
function updateTimer() {
  if (state) { paintRings(); paintQuoteClock(); }
  const el = $('#timer'); if (!el || !state) return;
  if (!state.startedAt) { el.textContent = 'no session yet'; return; }
  const end = state.running ? (state.mode === 'replay' ? state.lastTickAt : Date.now()) : state.endedAt;
  el.textContent = dur(end - state.startedAt) + (state.running ? ' · running' : ' · ended');
  const lt = $('#lastTick');
  if (lt && state.mode !== 'replay' && state.running) {
    const ago = Date.now() - (state.lastTickAt || state.startedAt);
    const every = Math.round(scanEveryMs(state) / 1000);
    lt.innerHTML = ago > (every + 30) * 1000 ? `<span class="y">Last market check ${Math.round(ago / 1000)}s ago. Phones pause background tabs; the desk only runs while this page is open.</span>` : `Next market check in ${Math.max(0, Math.round(every - ago / 1000))}s`;
  }
  const link = $('#linkState');
  if (link && state.mode !== 'replay') {
    const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
    const limit = ((state.settings?.tickSec || 20) * 3 + 20) * 1000;
    const stale = !!(state.running && state.lastScanAt && Date.now() - state.lastScanAt > limit);
    if (offline) { link.hidden = false; link.className = 'link bad'; link.textContent = 'Offline. Quotes are stale. This page cannot trade.'; }
    else if (stale) { link.hidden = false; link.className = 'link bad'; link.textContent = 'Scan is stale. New entries wait until a market check succeeds.'; }
    else { link.hidden = true; link.textContent = ''; }
  }
}

function fmtPf(h) {
  if (!h.n) return '–';
  if (h.profitFactorInfinite) return 'no losing trades';
  if (h.profitFactor == null) return '–';
  return h.profitFactor.toFixed(2);
}
function sampleTrades(st) {
  if (Array.isArray(st.edgeBook) && st.edgeBook.length) return st.edgeBook;
  return st.closed || [];
}
function healthCard(st) {
  const trades = sampleTrades(st);
  const h = strategyHealth(trades);
  const part = participationDecision(h, st.settings);
  const label = { full: 'FULL SIZE', reduced: 'HALF SIZE', explore: 'HALF SIZE · EXPLORING', flat: 'FLAT · ENTRIES OFF', off: 'EDGE GATE OFF · FULL SIZE' }[part.mode] || part.mode;
  const sess = st.equity && st.equity.length > 1 ? equityDrawdown(st.equity, st.startBank) : null;
  const drag = h.costDrag == null ? (h.n ? 'no gross profit' : '–') : `${Math.round(h.costDrag * 100)}% of gross`;
  const ci = h.ci80 ? `${money(h.ci80[0], true)} to ${money(h.ci80[1], true)}` : (h.n ? `need 8 closed trades (have ${h.n})` : '–');
  const exp = h.expectancyPct == null || !h.n ? '' : ` (${(h.expectancyPct * 100).toFixed(2)}% of size)`;
  const strategies = RESEARCH_PRIOR.strategies || [];
  return `<div class="card health ${part.mode}">
    <h2>Strategy health</h2>
    ${watchStatus()}
    <p class="health-status" role="status">${esc(label)}</p>
    <p class="note">${esc(part.reason)}</p>
    <dl class="metrics">
      <div><dt>Expectancy</dt><dd class="${h.n && h.expectancy > 0 ? 'g' : h.n && h.expectancy < 0 ? 'r' : ''}">${h.n ? money(h.expectancy, true) + exp : '–'}</dd></div>
      <div class="wide"><dt>80% interval</dt><dd>${esc(ci)}</dd></div>
      <div><dt>Profit factor</dt><dd>${fmtPf(h)}</dd></div>
      <div><dt>Realized drawdown</dt><dd>${h.n ? money(h.maxDrawdown) : '–'}</dd></div>
      <div><dt>Sample size</dt><dd>${h.n}<span class="note"> / ${st.settings.edgeMinN || 30}</span></dd></div>
      <div><dt>Cost drag</dt><dd>${esc(drag)}</dd></div>
      <div><dt>Win rate</dt><dd>${h.n ? Math.round(h.winRate * 100) + '%' : '–'}</dd></div>
    </dl>
    ${sess ? `<p class="note" style="margin-top:8px">This session's equity drawdown is ${money(sess.maxDrawdown)} from the peak.</p>` : ''}
    <h3 class="subh">Holdout study</h3>
    ${strategies.length ? `<ul class="study">${strategies.map((s) => `<li><span class="study-name">${esc(s.name)}</span><span>n ${s.n} · ${s.nPools} pools</span><span>expectancy ${money(s.mean, true)}</span><span>90% ${money(s.lo, true)} to ${money(s.hi, true)}</span>${s.note ? `<span class="note">${esc(s.note)}</span>` : ''}</li>`).join('')}</ul>` : '<p class="note">No study table in this build yet.</p>'}
    <p class="note" style="margin-top:8px">The 80% interval treats trades as independent, so clustered losses make it look too sure. Size is 0, half, or the full amount you set. A loss never increases it. One lead's confidence does not change it.</p>
  </div>`;
}

function scanCard(st) {
  const chips = ['all', 'solana', 'ethereum', 'base', 'bsc', 'arbitrum', 'predict'];
  const ago = st.lastScanAt ? Math.max(0, Math.round((Date.now() - st.lastScanAt) / 1000)) : null;
  const feed = (st.scan?.feed || []).filter((f) => ui.market === 'all' || f.chain === ui.market);
  const preds = st.predictions || [];
  const rows = ui.market === 'predict'
    ? (preds.length ? preds.map((p) => `<li><span><b>${esc(p.venue)}</b><br><span class="note">${esc(p.title)}</span></span><span class="note">${p.price == null ? '—' : esc(String(p.price))}</span></li>`).join('') : '<li><span class="note">No prediction markets on the last scan.</span></li>')
    : (feed.length ? feed.map((f) => `<li><span><b>${esc(f.symbol)}</b> <span class="note">${esc(f.chain)} · ${esc(f.dex || '')}</span></span><span class="note">${f.liq ? '$' + Math.round(f.liq).toLocaleString() : ''}</span></li>`).join('') : '<li><span class="note">No quotes on this filter yet. Start a paper session to scan.</span></li>');
  return `<div class="card"><div class="row"><h2 style="margin:0">Scan</h2><span class="note" id="scanAge">${st.scan?.markets || 0} markets · ${st.scan?.chains || 0} chains${ago == null ? '' : ` · last ${ago}s ago`}</span></div>
    <div class="chips">${chips.map((k) => `<button type="button" data-mkt="${k}" class="${ui.market === k ? 'on' : ''}">${k}</button>`).join('')}</div>
    <ul class="feed">${rows}</ul>
    ${st.scan?.note ? `<p class="note">${esc(st.scan.note)}</p>` : '<p class="note">Boost lists are paid promotion. They are a way to see more markets, not a reason to buy. Prediction rows are read-only.</p>'}
  </div>`;
}
function spark(values) {
  if (!values || values.length < 2) return '<p class="empty">No sparkline yet. It draws after two closed paper trades.</p>';
  const w = 280, h = 42;
  let acc = 0;
  const pts = values.map((v) => (acc += v));
  const min = Math.min(0, ...pts), max = Math.max(0, ...pts);
  const d = pts.map((v, i) => {
    const x = (i / (pts.length - 1)) * (w - 4) + 2;
    const y = h - 6 - ((v - min) / ((max - min) || 1)) * (h - 12);
    return `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join(' ');
  const up = pts.at(-1) >= pts[0];
  return `<svg class="spark ${up ? 'up' : 'down'}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Cumulative paper P&amp;L for this slot"><path d="${d}" /></svg>`;
}
function whyCard(st) {
  const rows = (st.decisions || []).slice(-8).reverse();
  if (!rows.length) return `<div class="card"><h2>Why</h2><p class="empty">No takes or skips yet. Start a paper session and this list will say why a slot traded or passed.</p></div>`;
  return `<div class="card"><h2>Why</h2><ul class="feed">${rows.map((d) => `<li><span><b>${esc(d.symbol || '?')}</b> <span class="tag ${d.action === 'take' ? 'normal' : 'off'}">${esc(d.action)}</span><br><span class="note">${esc(d.slot || '')} · ${esc(d.reason || '')}</span></span></li>`).join('')}</ul></div>`;
}
function leaderCard(st) {
  const rows = SLOT_IDS.map((id) => {
    const spec = SLOT_SPEC[id];
    const book = st.slots?.[id]?.book || [];
    const h = strategyHealth(book);
    const stt = slotStatus(book, st.settings || {});
    const off = !!(st.slots?.[id]?.off);
    const edge = SLOT_PRIOR.edges?.[id] === true || stt.mode === 'promoted';
    const bucket = off ? 'off' : edge ? 'normal' : 'exploration';
    const drag = h.costDrag == null ? '—' : `${Math.round(h.costDrag * 100)}%`;
    const ci = h.ci80 ? `${money(h.ci80[0], true)} to ${money(h.ci80[1], true)}` : '—';
    const priorRow = (SLOT_PRIOR.rows || []).find((r) => r.id === id);
    const hold = priorRow ? `Latest unseen window n ${priorRow.n} · ${money(priorRow.mean, true)} · 90% ${money(priorRow.lo, true)} to ${money(priorRow.hi, true)}` : 'Walk-forward numbers are not in this build yet.';
    const line = spark(book.map((t) => t.pnl));
    return `<li class="slot"><div class="row"><b>${esc(spec.label)}</b><span class="tag ${bucket}">${bucket}</span></div>${line}<p class="note">${esc(spec.blurb)}</p><p class="note">${hold}</p><p class="note">${h.n ? `This phone: n ${h.n} · expectancy ${money(h.expectancy, true)} · 80% ${ci} · win ${Math.round(h.winRate * 100)}% · drawdown ${money(h.maxDrawdown)} · cost drag ${drag}` : 'No closed paper trades on this phone yet.'}${off ? ' Slot is off.' : ''}</p></li>`;
  }).join('');
  return `<div class="card"><h2>Strategy slots</h2><p class="note">${esc(SLOT_PRIOR.summary || '')}</p><ul class="feed">${rows}</ul></div>`;
}
function studyRows(rows) {
  if (!rows.length) return '<p class="empty">No study row yet.</p>';
  return `<ul class="feed">${rows.map((r) => `<li class="slot"><div class="row"><b>${esc(r.label || r.id)}</b><span class="tag ${r.graduated ? 'normal' : 'exploration'}">${r.graduated ? 'graduated' : 'exploration'}</span></div><p class="note">Trades ${r.n ?? 0} · windows ${r.windows ?? 0}${r.mean == null ? '' : ` · expectancy ${money(r.mean, true)}`}${r.lo == null ? '' : ` · lower bound ${money(r.lo, true)}`}</p></li>`).join('')}</ul>`;
}
function majorsCard() {
  return `<div class="card"><h2>Liquid majors</h2><p class="note">${esc(MAJORS_PRIOR.summary || '')}</p><p class="note">Expectancy is dollars on a $25 paper trade after a 0.30% round trip. The lower bound is the 90% bootstrap over the whole sample. Graduation still needs three separate weeks of 20 trades.</p>${studyRows(MAJORS_PRIOR.rows || [])}</div>`;
}
function cents(x) {
  return typeof x === 'number' && Number.isFinite(x) ? x.toFixed(2) : '—';
}
function leftLabel(close, now) {
  const ms = Date.parse(close) - now;
  if (!Number.isFinite(ms)) return '—';
  const s = Math.round(ms / 1000);
  const sign = s < 0 ? '−' : '';
  const a = Math.abs(s);
  return `${sign}${Math.floor(a / 60)}m ${String(a % 60).padStart(2, '0')}s`;
}
function kalshiCard(st) {
  const board = st.kalshiBoard || {};
  const now = Date.now();
  const rows = (board.markets || [])
    .filter((m) => !m.result)
    .sort((a, b) => Date.parse(a.closeTime) - Date.parse(b.closeTime))
    .slice(0, 12);
  const k1 = (KALSHI_PRIOR.rows || []).find((r) => r.id === 'k1');
  const edge = KALSHI_PRIOR.edges?.k1 === true;
  const controls = KALSHI_PRIOR.controls || {};
  const ctl = (name, row) => row && row.n ? `${name} n ${row.n} · win ${Math.round(row.winRate * 100)}% · mean ${money(row.mean, true)}` : `${name} not in this build`;
  const list = rows.length ? rows.map((m) => `<li class="slot"><div class="row"><b>${esc(m.series || '')}</b><span class="note">${leftLabel(m.closeTime, now)}</span></div><p class="note">${esc(m.title || '')}${m.floorStrike == null ? '' : ` · target ${esc(String(m.floorStrike))}`}</p><p class="kmeta">Up ${cents(m.yesBid)} / ${cents(m.yesAsk)} · Down ${cents(m.noBid)} / ${cents(m.noAsk)} · vol ${m.volume ? Math.round(m.volume).toLocaleString() : '—'}</p></li>`).join('') : '<li><span class="empty">No open 15-minute market in the latest snapshot.</span></li>';
  const log = (st.kalshiLog || []).slice(-6).reverse();
  const why = log.length ? log.map((d) => `<li><span><b>${esc(d.title || 'K1')}</b> <span class="tag ${d.action === 'take' ? 'normal' : 'off'}">${esc(d.action)}</span><br><span class="note">${esc(d.reason || '')}</span></span></li>`).join('') : '<li><span class="empty">No K1 take or skip yet. A bet needs a quote under two minutes old and 3 to 5 minutes left.</span></li>';
  const phone = st.kalshiClosed || [];
  const phoneNet = phone.reduce((a, t) => a + (t.pnl || 0), 0);
  return `<div class="card"><h2>Kalshi 15-minute</h2>
    ${quoteBox(st)}
    <p class="note">The public API refuses every page Origin except https://kalshi.com. This board reads <code>data/kalshi-15m.json</code>. A quote older than 15 minutes is stale. Collected ${esc(board.fetchedAt || 'not loaded')} · ${esc(board.via || 'snapshot')}.</p>
    <ul class="feed">${list}</ul></div>
  <div class="card"><div class="row"><h2 style="margin:0">K1 late favorite</h2><span class="tag ${edge ? 'normal' : 'exploration'}">${edge ? 'graduated' : 'exploration'}</span></div>
    <p class="note">${esc(KALSHI_PRIOR.summary || '')}</p>
    <p class="note">${k1 ? `Study trades ${k1.n} · days ${k1.windows} · win ${k1.winRate == null ? '—' : Math.round(k1.winRate * 100) + '%'} · ask ${k1.avgAsk == null ? '—' : k1.avgAsk.toFixed(3)} · mean ${k1.mean == null ? '—' : money(k1.mean, true)} · lower bound ${k1.lo == null ? '—' : money(k1.lo, true)}` : 'No study row yet.'}</p>
    <p class="note">${esc(ctl('Always Up', controls.alwaysUp))} · ${esc(ctl('Coin-flip', controls.coinFlip))}</p>
    <p class="note">This phone: ${phone.length} settled · net ${money(phoneNet, true)} · ${(st.kalshiOpen || []).length} open. Fixed $5. Not part of the coin edge book.</p>
    <ul class="feed">${why}</ul></div>`;
}
function predictMark(p) {
  if (!(p.mark > 0 && p.mark < 1) || !(p.price > 0)) return null;
  const nowPx = p.side === 'yes' ? p.mark : 1 - p.mark;
  return (nowPx - p.price) * p.sizeUsd;
}
function predictView(st) {
  const open = st.predictOpen || [];
  const log = (st.predictLog || []).slice(-8).reverse();
  const rules = [
    { id: 'p1', label: 'Favorite, one week out' },
    { id: 'p2', label: 'Longshot fade, one week out' },
    { id: 'p3', label: 'Late favorite' },
    { id: 'p4', label: 'Cross-venue' },
  ];
  const cards = rules.map((rule) => {
    const row = (PREDICT_PRIOR.rows || []).find((r) => r.id === rule.id);
    const live = open.filter((p) => p.rule === rule.id);
    const edge = PREDICT_PRIOR.edges?.[rule.id] === true;
    const stat = rule.id === 'p4'
      ? 'Cross-venue gaps are still untested. The 15-minute board is a separate rule.'
      : (row ? `Trades ${row.n} · windows ${row.windows} · expectancy ${row.mean == null ? '—' : money(row.mean, true)} per $1 · lower bound ${row.lo == null ? '—' : money(row.lo, true)}` : 'No resolved sample in this build yet.');
    return `<li class="slot"><div class="row"><b>${esc(rule.label)}</b><span class="tag ${edge ? 'normal' : 'exploration'}">${edge ? 'graduated' : 'exploration'}</span></div><p class="note">${esc(stat)}</p><p class="note">${live.length ? live.map((p) => { const mk = predictMark(p); return `${esc(p.title)} · ${esc(p.side)} ${p.price.toFixed(3)} · $${p.sizeUsd.toFixed(2)} paper${mk == null ? '' : ` · mark ${money(mk, true)}`}`; }).join('<br>') : 'No open paper bet on this phone.'}</p></li>`;
  }).join('');
  const why = log.length
    ? log.map((d) => `<li><span><b>${esc(d.title || d.rule || '?')}</b> <span class="tag ${d.action === 'take' ? 'normal' : 'off'}">${esc(d.action)}</span><br><span class="note">${esc(d.rule || '')} · ${esc(d.reason || '')}</span></span></li>`).join('')
    : '<li><span class="empty">No prediction takes or skips yet. Start a paper session. A bet is recorded only inside a pre-registered window.</span></li>';
  const quotes = (st.predictions || []).slice(0, 8);
  return `${kalshiCard(st)}
  <div class="card"><h2>Prediction</h2><p class="note">${esc(PREDICT_PRIOR.summary || 'Paper quotes only. No wallet.')}</p><p class="note">These bets are a separate paper book. They do not move the coin balance. A session end does not pay 1 or 0; only a resolution does, and that is what the study counts.</p><ul class="feed">${cards}</ul></div>
  <div class="card"><h2>Why</h2><ul class="feed">${why}</ul></div>
  <div class="card"><h2>Live quotes</h2><ul class="feed">${quotes.length ? quotes.map((p) => `<li><span><b>${esc(p.venue)}</b><br><span class="note">${esc(p.title)}</span></span><span class="note">${p.price == null ? '—' : esc(String(p.price))}</span></li>`).join('') : '<li><span class="empty">No prediction quote on the last scan.</span></li>'}</ul></div>`;
}
function activeCard(st) {
  const on = st.settings?.activeMode === true;
  const pace = activePace();
  const open = st.activeOpen || [];
  const closed = st.activeClosed || [];
  const fees = closed.reduce((a, t) => a + (t.fees || 0), 0) + open.reduce((a, t) => a + (t.fee || 0), 0);
  const net = closed.reduce((a, t) => a + (t.pnl || 0), 0);
  const paused = st.activePausedDay && st.activePausedDay === new Date().toISOString().slice(0, 10);
  const rows = (st.activeFeed || []).slice(-8).reverse();
  const list = rows.length
    ? rows.map((d, i) => `<li class="${i === 0 ? 'in' : ''}"><span><b>${esc(d.symbol || d.rule || 'scan')}</b> <span class="tag explore">Active (exploration)</span><br><span class="note">${esc(d.text || '')}</span></span></li>`).join('')
    : '<li><span class="empty">Feed starts when a paper session is running. Entries, exits, and skips show up here. They are not the gated book.</span></li>';
  return `<div class="card active-card">
    <div class="row"><h2 style="margin:0">Active mode</h2><button type="button" class="switch ${on ? 'on' : ''}" id="activeToggle" aria-pressed="${on}">${on ? 'ON' : 'OFF'}</button></div>
    <p class="tag explore">Active (exploration)</p>
    <p class="note">Separate paper book. These trades do not count toward the edge gate or graduation. Each fill is $${ACTIVE.sizeUsd} and a loss does not raise that. A $${ACTIVE.dayLossUsd} daily drawdown pauses new Active entries until the next UTC day. Fees are on every line.</p>
    <p class="note">Scan every ${pace.tickSec}s while this is on. About ${Math.round(pace.steadyPerHour)} paper entries an hour once 12 positions are turning over, and a feed line every scan.</p>
    <div class="grid" style="margin:8px 0">
      <div class="stat"><small>Open</small><b>${open.length}</b><span class="note">of ${ACTIVE.maxOpen}</span></div>
      <div class="stat"><small>Closed net</small><b class="${net < 0 ? 'r' : 'g'}">${money(net, true)}</b></div>
      <div class="stat"><small>Fees shown</small><b>${money(fees)}</b></div>
    </div>
    ${paused ? '<p class="note r">Paused for the day. The drawdown cap hit. Size is still $5.</p>' : ''}
    <ul class="feed">${list}</ul>
  </div>`;
}
function paintTicker(st) {
  const bar = $('#ticker');
  const track = $('#tickerTrack');
  if (!bar || !track) return;
  const rows = (st.activeFeed || []).slice(-10);
  if (!rows.length || st.mode === 'replay') { bar.hidden = true; track.textContent = ''; return; }
  const text = rows.map((d) => d.text).join('   ·   ');
  track.innerHTML = `<span>${esc(text)}</span><span>${esc(text)}</span>`;
  bar.hidden = false;
}
function burst(kind) {
  haptic(kind === 'loss' ? [8, 30, 8] : [12, 28, 12]);
  if (kind !== 'loss') blip(true);
  if (!motionOn()) return;
  const fx = document.getElementById('fx');
  const view = document.getElementById('view');
  if (kind === 'loss') {
    view?.classList.add('loss-pulse');
    view?.animate?.([
      { transform: 'translateX(0)' },
      { transform: 'translateX(-4px)' },
      { transform: 'translateX(3px)' },
      { transform: 'translateX(-2px)' },
      { transform: 'translateX(0)' },
    ], { duration: 320, easing: 'ease-out' });
    setTimeout(() => view?.classList.remove('loss-pulse'), 480);
    return;
  }
  if (!fx) return;
  fx.replaceChildren();
  const n = kind === 'level' ? 26 : 22;
  const colors = ['#3DFF9A', '#FFD56A', '#9ec5ff'];
  const dur = ui.shotLock ? 1400 : 760;
  for (let i = 0; i < n; i++) {
    const dot = document.createElement('i');
    dot.style.background = colors[i % colors.length];
    dot.style.width = i % 3 === 0 ? '12px' : '8px';
    dot.style.height = i % 3 === 0 ? '12px' : '8px';
    dot.style.left = '50%';
    dot.style.top = '22%';
    fx.appendChild(dot);
    const angle = (Math.PI * 2 * i) / n;
    const dist = 90 + (i % 5) * 28;
    dot.animate([
      { transform: 'translate(-50%, -50%) scale(0.5)', opacity: 1 },
      { transform: `translate(calc(-50% + ${Math.cos(angle) * dist * 0.6}px), calc(-50% + ${Math.sin(angle) * dist * 0.55}px)) scale(1)`, opacity: 1, offset: 0.35 },
      { transform: `translate(calc(-50% + ${Math.cos(angle) * dist}px), calc(-50% + ${Math.sin(angle) * dist + 36}px)) scale(0.8)`, opacity: 0 },
    ], { duration: dur, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'forwards' });
  }
  setTimeout(() => fx.replaceChildren(), dur + 40);
}
function countdown(close, now) {
  const s = Math.max(0, Math.round((Date.parse(close) - now) / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
function cockpit(st) {
  const now = Date.now();
  const day = new Date(now).toISOString().slice(0, 10);
  const today = (st.arenaClosed || []).concat(st.picksClosed || []).filter((t) => new Date(t.closedAt || 0).toISOString().slice(0, 10) === day);
  const pnl = today.reduce((a, t) => a + (t.pnl || 0), 0);
  const last = (st.arenaLog || []).slice().reverse().find((d) => d.action === 'settle');
  const soon = (st.kalshiBoard?.markets || []).filter((m) => !m.result && Date.parse(m.closeTime) > now).sort((a, b) => Date.parse(a.closeTime) - Date.parse(b.closeTime))[0];
  const openN = (st.arenaOpen || []).length + (st.picksOpen || []).length;
  const xp = st.game?.xp || 0;
  const loading = !st.kalshiBoard;
  const dayStreak = streak(st.game || {}, now);
  const pct = ((xp % 50) / 50) * 100;
  return `<section class="card cockpit arcade" aria-label="Paper cockpit">
    <div class="row"><h2 style="margin:0">Cockpit</h2><span class="tag explore">PAPER · not real money</span></div>
    ${shotNote()}
    ${loading ? '<div class="quote-box is-fresh" role="status" aria-busy="true"><div class="row"><p class="quote-clock">Checking the snapshot</p></div><p class="note">The Kalshi file is loading.</p></div>' : quoteBox(st)}
    <div class="grid">
      <div class="stat"><small>Live now</small><b>${openN}</b><span class="note">open</span></div>
      <div class="stat"><small>Today</small><b class="${pnl > 0 ? 'g' : pnl < 0 ? 'r' : ''}">${money(pnl, true)}</b><span class="note">after fees</span></div>
      <div class="stat"><small>Streak</small><b>${flame(dayStreak)}${dayStreak}d</b><span class="xpbar" role="progressbar" aria-valuemin="0" aria-valuemax="50" aria-valuenow="${xp % 50}" aria-label="XP toward the next level"><i data-w="${pct}%"></i></span><span class="note">Level ${levelOf(xp)} · ${xp} XP</span></div>
    </div>
    <div class="ring-row">${soon ? `${ringHtml(soon.closeTime, true)}<div><p class="lvl">This window</p><p class="note">Paper countdown. Not an order.</p></div>` : '<p class="empty">No open 15-minute window in the latest snapshot.</p>'}</div>
    <p class="note">${last ? `Just settled: ${esc(last.title || last.rule)} · ${esc(last.reason || '')}` : 'Nothing has settled on this phone yet.'}</p>
    <button class="btn pri wide" id="goArena" type="button">Open the arena</button>
    <div class="row" style="margin-top:8px"><button type="button" class="btn" data-tabjump="agents">Agents</button><button type="button" class="btn" data-tabjump="activity">Log</button></div>
  </section>`;
}
function arenaView(st) {
  const now = Date.now();
  const seg = ui.arena;
  const labels = { feed: 'Feed', pick: 'Pick', badges: 'Badges', score: 'Score' };
  const tabs = Object.keys(labels).map((k) => `<button type="button" data-arena="${k}" class="${seg === k ? 'on' : ''}" aria-current="${seg === k ? 'true' : 'false'}">${labels[k]}</button>`).join('');
  const sound = `<button type="button" id="soundBtn" class="switch ${ui.sound ? 'on' : ''}" aria-pressed="${ui.sound}">${ui.sound ? 'Sound on' : 'Sound off'}</button>`;
  if (seg === 'badges') {
    const rows = achievements(st).map((a) => `<li class="slot"><div class="row"><b>${esc(a.label)}</b><span class="tag ${a.on ? 'normal' : 'off'}">${a.on ? 'earned' : 'locked'}</span></div></li>`).join('');
    return `<div class="card arcade"><div class="row"><h2 style="margin:0">Badges</h2>${sound}</div><p class="note">Badges mark paper habits. A win does not mint a bigger badge.</p><div class="seg">${tabs}</div><ul class="feed">${rows}</ul></div>`;
  }
  if (seg === 'score') return scoreView(st, tabs, sound);
  if (seg === 'pick') {
    const age = quoteAge(st.kalshiBoard?.fetchedAt, now);
    const rows = (st.kalshiBoard?.markets || []).filter((m) => !m.result && Date.parse(m.closeTime) > now).sort((a, b) => Date.parse(a.closeTime) - Date.parse(b.closeTime)).slice(0, 8);
    const list = rows.map((m) => `<li class="slot"><div class="row"><b>${esc(m.series || m.ticker)}</b><span class="note">${countdown(m.closeTime, now)}</span></div><p class="note">${esc(m.title || '')} · PAPER chip $${ARENA_SIZE}</p><div class="row"><button type="button" class="btn pri" data-pick="yes" data-ticker="${esc(m.ticker)}">Up</button><button type="button" class="btn" data-pick="no" data-ticker="${esc(m.ticker)}">Down</button></div></li>`).join('');
    const empty = age.stale ? `Updated ${esc(age.label)} ago, so this snapshot is too old to pick. Retry from Home.` : 'No live 15-minute market in the snapshot.';
    const mine = (st.picksOpen || []).concat(st.picksClosed || []).slice(-6).reverse().map((p) => `<li><span><b>${esc(p.title || p.ticker)}</b> ${esc(p.side)} $${p.sizeUsd}<br><span class="note">${p.pnl == null ? 'open' : money(p.pnl, true) + ' after fees'}</span></span></li>`).join('');
    return `<div class="card arcade"><div class="row"><h2 style="margin:0">Pick a side</h2>${sound}</div><p class="note">One $${ARENA_SIZE} paper chip. A loss does not raise the next chip. Bots are on the feed.</p><div class="seg">${tabs}</div><ul class="feed">${list || `<li><span class="empty">${empty}</span></li>`}</ul><h2>Your paper</h2><ul class="feed">${mine || '<li><span class="empty">No picks yet.</span></li>'}</ul></div>`;
  }
  const feed = (st.arenaLog || []).slice(-10).reverse();
  const won = feed.find((d) => d.won);
  const soon = (st.kalshiBoard?.markets || []).filter((m) => !m.result && Date.parse(m.closeTime) > now).sort((a, b) => Date.parse(a.closeTime) - Date.parse(b.closeTime))[0];
  const spots = Object.entries(st.spots || {}).slice(0, 8).map(([k, v]) => `<li><small>${esc(k)}</small><b>${v.px?.toFixed ? v.px.toFixed(2) : esc(v.px)}</b></li>`).join('');
  const openN = (st.kalshiBoard?.markets || []).filter((m) => !m.result && Date.parse(m.closeTime) > now).length;
  const famColor = (rule) => (FAMILY[String(rule || '').split('-')[0]] || { color: '#8b97a6' }).color;
  ui.feedRows = feed;
  const rows = feed.map((d, i) => `<li class="af-row${i === 0 ? ' in' : ''}${d.won ? ' is-won' : ''}" style="--ac:${famColor(d.rule)};--i:${i}" data-feed="${i}" role="button" tabindex="0"><div class="af-top"><span class="af-act">${esc(d.action)}</span><span class="af-rule">${esc(d.rule)}</span></div><b class="af-title">${esc(d.title || d.rule)}</b>${d.reason ? `<small class="af-why">${esc(d.reason)}</small>` : ''}</li>`).join('');
  const soonS = soon ? Math.max(0, Math.round((Date.parse(soon.closeTime) - now) / 1000)) : 0;
  const ringPct = soon ? Math.max(0, Math.min(100, (soonS / 900) * 100)) : 0;
  return `<section class="arena2" aria-label="Arena">
    <div class="sec-row"><h2 class="sec">Arena feed</h2>${sound}</div>
    <div class="arena-hero">
      <div class="ah-ring" style="--p:${ringPct}%"${soon ? ` data-close="${esc(soon.closeTime)}"` : ''} role="img" aria-label="${soon ? `Next close in ${countdown(soon.closeTime, now)}` : 'Waiting for the next window'}"><b>${soon ? countdown(soon.closeTime, now) : '—'}</b><small>${soon ? 'next close' : 'waiting'}</small></div>
      <div class="ah-side">
        ${won ? '<span class="ah-win">Paper win</span>' : ''}
        <div class="ah-stat"><b>${(st.arenaLog || []).length}</b><small>paper lines</small></div>
        <div class="ah-stat"><b>${openN}</b><small>windows open</small></div>
        <span class="ah-tag">${st.arenaPausedDay ? 'Paused today · $2 size' : '$2 paper bets · not the edge gate'}</span>
      </div>
    </div>
    ${st.arenaError ? `<p class="note r">${esc(st.arenaError)}</p>` : ''}
    ${spots ? `<ul class="ah-spots" aria-label="Spot estimates from Coinbase or OKX, not Kalshi prints">${spots}</ul>` : '<p class="note">Spot estimates load with the arena.</p>'}
    <p class="ah-cap">Spot estimates from Coinbase or OKX, not Kalshi prints.</p>
    <div class="seg">${tabs}</div>
    <ul class="af-list">${rows || '<li class="af-empty">The feed fills as windows open. Countdown is on each market in Pick.</li>'}</ul>
  </section>`;
}
function loadUpgrades() {
  if (ui.upgradeState === 'ready' || ui.upgradeState === 'loading' || ui.upgradeState === 'error') return;
  ui.upgradeState = 'loading';
  Promise.all([
    fetch('data/research-upgrades.json?v=' + Date.now(), { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)),
    fetch('data/meme-stops.json?v=' + Date.now(), { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)),
  ]).then(([doc, stops]) => {
    if (!doc && !stops) throw new Error('upgrades unavailable');
    const report = { ...(doc || {}), meme: stops || doc?.meme, settlement: doc?.settlement || { n: 0 } };
    ui.upgrades = report;
    ui.upgradeLines = upgradeLines(report);
    ui.upgradeState = 'ready';
    if (ui.tab === 'brain' || ui.tab === 'score' || ui.arena === 'score') render();
  }).catch(() => {
    ui.upgradeState = 'error';
    ui.upgradeLines = upgradeLines({ maker: { measured: false }, settlement: { n: 0 } });
    if (ui.tab === 'brain' || ui.tab === 'score') render();
  });
}
function challengerCard() {
  const report = ui.upgrades || { maker: { measured: false }, settlement: { n: 0 }, jev: { n: 0, weight: 0, status: 'shadow', unknownRate: null } };
  const items = challengerRows(report).map((row) => {
    const mean = row.mean == null ? '—' : money(row.mean, true);
    const base = row.baselineMean == null ? '—' : money(row.baselineMean, true);
    const tone = (n) => (n > 0 ? 'g' : n < 0 ? 'r' : '');
    const unknown = row.unknownRate == null ? '—' : `${Math.round(row.unknownRate * 100)}%`;
    const weight = row.id === 'jev-check' ? `<p class="note">Weight ${row.weight}. Unknown ${unknown} of settled verdicts. DexScreener, public X facts, RugCheck, age, liquidity, and similar tickers are in the prompt. A flag drops that trade from this mean only.</p>` : '';
    const age = row.id === 'early-entry' ? `<p class="note">Median age at entry ${row.medianAgeMin == null ? '—' : `${Math.round(row.medianAgeMin)} min`}. Weight ${row.weight}. Discovery scans about every 60 seconds. The Kalshi chain starts that job when it is not already running.</p>` : '';
    const exitNote = String(row.id || '').startsWith('early-exit') ? '<p class="note">Weight 0. Same early entries, this exit, after fees.</p>' : '';
    return `<li class="slot" data-challenger="${esc(row.id)}"><div class="row"><b>${esc(row.name)}</b><span class="tag explore">${esc(row.status)}</span></div><dl class="challenger-metrics"><div><dt>Sample</dt><dd>${row.n}</dd></div><div><dt>After fees</dt><dd class="${tone(row.mean)}">${mean}</dd></div><div><dt>Baseline</dt><dd class="${tone(row.baselineMean)}">${base}</dd></div></dl>${weight}${age}${exitNote}</li>`;
  }).join('');
  return `<section class="card" aria-label="Shadow challengers"><h2>Shadow challengers</h2><ul class="feed">${items}</ul><p class="note">Paper only. These bots do not place or block a live order. Jev check starts at weight 0 and can move only through the existing edge gate. Early entry starts at weight 0 the same way. live_execution stays off.</p></section>`;
}
function upgradesCard() {
  if (!ui.upgradeLines) loadUpgrades();
  const lines = ui.upgradeLines || upgradeLines({ maker: { measured: false }, settlement: { n: 0 } });
  const body = lines.slice(1).map((line) => `<li>${esc(line)}</li>`).join('');
  return `${challengerCard()}<section class="card" aria-label="New research upgrades"><h2>New research upgrades</h2><ul class="upgrades">${body}</ul><p class="note">Paper only. The $2 size stays put. The edge gate is unchanged. live_execution stays off.</p></section>`;
}
function scoreView(st, tabs, sound) {
  const rules = GATE_PRIOR.rules || [];
  const gate = rules.map((r) => `<li class="slot"><div class="row"><b>${esc(r.label)}</b><span class="tag ${r.graduated ? 'normal' : 'off'}">${r.graduated ? 'passed' : 'not ready'}</span></div><p class="note">${esc(r.venue || '')} · ${esc(r.windowLabel || '')} · n ${r.n ?? 0} · mean ${r.mean == null ? '—' : money(r.mean, true)} · low ${r.lo == null ? '—' : money(r.lo, true)}</p>${r.note ? `<p class="note">${esc(r.note)}</p>` : ''}</li>`).join('');
  const phone = (st.arenaClosed || []).concat(st.picksClosed || []);
  const net = phone.reduce((a, t) => a + (t.pnl || 0), 0);
  const fees = phone.reduce((a, t) => a + (t.fees || 0), 0);
  const by = new Map();
  for (const t of phone) {
    const row = by.get(t.rule) || { n: 0, pnl: 0, fees: 0 };
    row.n += 1; row.pnl += t.pnl || 0; row.fees += t.fees || 0;
    by.set(t.rule, row);
  }
  const race = [...by.entries()].sort((a, b) => b[1].pnl - a[1].pnl).map(([rule, row]) => `<li><span><b>${esc(rule)}</b><br><span class="note">n ${row.n} · fees ${money(row.fees)} · PAPER</span></span><b class="${row.pnl >= 0 ? 'g' : 'r'}">${money(row.pnl, true)}</b></li>`).join('');
  const next = nextOpenMarket(st);
  const feeCard = feeBreakEvenTable(next ? { yesAsk: next.yesAsk, noAsk: next.noAsk, captionId: 'fee-cap-score', context: 'Next open window in this snapshot.' } : null);
  return `${focusCard()}${upgradesCard()}<div class="card arcade"><div class="row"><h2 style="margin:0">Honest scoreboard</h2>${sound || ''}</div>
    <p class="tag explore">PAPER · after fees · not real money</p>
    <p class="note">${esc(GATE_PRIOR.summary || '')} Crypto and Kalshi means are on a $2 paper bet. The 13F copy is on $100 paper per name, entered on the filing date.</p>
    <div class="hype"><b>Hype check.</b> Posts that say a bot turned $68 into $500k are not a track record. This desk does not copy them. A scalp that cannot pay the fee is a loss, even if the screenshot looks green.</div>
    ${feeCard}
    <h2>Ready for real money?</h2>
    <p class="note">Informational only. live_execution is disabled. Passing a study does not turn on a wallet.</p>
    <ul class="feed">${gate || '<li><span class="empty">No gate table in this build yet.</span></li>'}</ul>
    <h2>This phone, arena only</h2>
    <p class="note">n ${phone.length} · net ${money(net, true)} · fees ${money(fees)}. These trades are not in the edge gate.</p>
    <ul class="feed">${race || '<li><span class="empty">No settled arena bets on this phone yet.</span></li>'}</ul>
    ${tabs ? `<div class="seg">${tabs}</div>` : ''}</div>`;
}
function repairCard(st) {
  if (ui.deskRepair === undefined) loadDeskRepair();
  const desk = ui.deskRepair;
  const session = repairGate(st.repairClosed || []);
  const halted = !!st.halted;
  if (!halted && !(desk && desk.benched)) return '';
  const gate = desk?.repair || session;
  const n = gate.n || 0;
  const need = gate.need || REPAIR_MIN_N;
  const mean = gate.mean == null ? 'no shadow trades yet' : `${money(gate.mean, true)} per trade`;
  const findings = (desk?.findings || []).map((line) => `<li>${esc(line)}</li>`).join('');
  const note = desk?.note ? `<p>${esc(desk.note)}</p>` : '';
  const sessionLine = halted
    ? `<p>This session's loss cap is hit. Realized losses stay on the book. Shadow fills this session: ${session.n} of ${session.need}. They are not added to the balance.</p>`
    : '';
  return `<section class="card repair" role="status" aria-label="Repair mode">
    <h2>Repair mode</h2>
    <p><b>Live paper entries on the benched sleeve stay off.</b> The loss cap is unchanged. Shadow trades keep a log. A resume is ${REPAIR_SIZE_USD} dollars, and that size does not go up after a loss.</p>
    ${note}
    ${sessionLine}
    <label for="repairProgress">Shadow trades toward resuming, ${n} of ${need}. Mean after fees: ${mean}.</label>
    <progress id="repairProgress" max="${need}" value="${Math.min(n, need)}">${n} of ${need}</progress>
    <h2>What went wrong</h2>
    <ol class="findings">${findings || '<li>The trade log has not loaded yet.</li>'}</ol>
    <p class="note">Paper only. live_execution stays off. This does not reset the balance.</p>
  </section>`;
}
function todayCard() {
  if (ui.morningState !== 'ready' && ui.morningState !== 'error') loadMorning();
  const doc = ui.today ? {
    ...ui.today,
    kalshiFetchedAt: ui.today.kalshiFetchedAt || ui.heartbeat?.fetchedAt || ui.heartbeat?.at || null,
    memeFetchedAt: ui.today.memeFetchedAt || ui.memeUpdatedAt || null,
  } : ui.today;
  const state = ui.today ? 'ready' : ui.morningState === 'error' ? 'error' : 'loading';
  return todayHeaderHtml(doc, { state, now: Date.now() });
}
function loadBets(force) {
  if (!force && (ui.betsState === 'ready' || ui.betsState === 'loading')) return;
  ui.betsState = 'loading';
  const get = (f) => fetch(`data/${f}?v=` + Date.now(), { cache: 'no-store' }).then((r) => (r.ok ? r.text() : null)).catch(() => null);
  Promise.all([get('bets.json'), get('settings.json')]).then(([bets, conf]) => {
    let doc = null;
    try { doc = bets ? JSON.parse(bets) : null; } catch { doc = null; }
    if (doc && doc.paper !== true) doc = null;
    ui.betsDoc = doc || ui.betsDoc || null;
    ui.runnerSettings = conf ? readSettingsText(conf) : null;
    ui.betsState = ui.betsDoc ? 'ready' : 'error';
    if (isSim(ui.bets) || ui.calWanted) loadLines(force && ui.betsDoc?.generatedAt !== ui.linesAt);
    if (['bets', 'home', 'brain', 'hub', ...R8_TABS].includes(ui.tab)) softRender();
    if (ui.sheetKey === 'controls') refreshControls();
  });
}
// Every settled line (data/lines.json), loaded only while a buy-in differs
// from $2. It lets each total, chart and bot number follow the buy-in.
function loadLines(force) {
  if (ui.linesState === 'loading') return;
  if (!force && ui.linesState === 'ready') return;
  if (ui.linesState === 'error' && !force && Date.now() - (ui.linesErrAt || 0) < 30e3) return;
  ui.linesState = 'loading';
  fetch('data/lines.json?v=' + Date.now(), { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).catch(() => null).then((f) => {
    if (f && f.paper === true && f.generatedAt !== ui.linesAt) { ui.lines = decodeLines(f); ui.linesAt = f.generatedAt; ui.simCache = null; }
    ui.linesState = ui.lines ? 'ready' : 'error';
    if (!ui.lines) ui.linesErrAt = Date.now();
    if (isSim(ui.bets) || (ui.calWanted && ['bets', 'calendar', 'settings'].includes(ui.tab))) softRender();
  });
}
function simBookNow() {
  if (!isSim(ui.bets) || !ui.lines) return null;
  const key = JSON.stringify(ui.bets) + '|' + ui.linesAt;
  if (ui.simCache?.key !== key) ui.simCache = { key, book: simBook(ui.lines, ui.bets, { now: Date.parse(ui.betsDoc?.generatedAt || ui.linesAt) || Date.now() }) };
  return ui.simCache.book;
}
// The bets doc the views read: recorded, or with every rolled-up number at
// the chosen buy-ins. Rows are re-scaled one by one in the views either way.
function betsDocView() {
  const d = ui.betsDoc;
  if (!d || !isSim(ui.bets)) return d;
  const book = simBookNow();
  if (!book) { loadLines(); return { ...d, simPending: simLabel(ui.bets) }; }
  return simDoc(d, book);
}
const decayMemo = new WeakMap();
function decayView(decay) {
  if (!isSim(ui.bets) || !Array.isArray(decay)) return decay;
  if (!ui.lines) { loadLines(); return decay; }
  const key = JSON.stringify(ui.bets) + '|' + ui.linesAt;
  const hit = decayMemo.get(decay);
  if (hit?.key === key) return hit.val;
  const val = simDecay(decay, ui.lines, ui.bets);
  decayMemo.set(decay, { key, val });
  return val;
}
function curveView() {
  if (!isSim(ui.bets)) return ui.allocCurve;
  if (!ui.lines) { loadLines(); return ui.allocCurve; }
  const key = JSON.stringify(ui.bets) + '|' + ui.linesAt;
  if (ui.curveCache?.key !== key) ui.curveCache = { key, curve: { ...simCurve(ui.lines, ui.bets, { now: Date.parse(ui.linesAt) || Date.now() }), label: simLabel(ui.bets) } };
  return ui.curveCache.curve;
}
function todayView() {
  const t = ui.today;
  if (!t || !isSim(ui.bets)) return t;
  const out = { ...t, decay: Array.isArray(t.decay) ? decayView(t.decay) : t.decay };
  const book = t.shadow ? simBookNow() : null;
  if (book) out.shadow = { ...t.shadow, pnl: Math.round((book.totals.todayNet - book.totals.countedTodayNet) * 100) / 100 };
  return out;
}
function simBarHtml() {
  return killBarHtml() + simBarOnly();
}
function killBarHtml() {
  return ui.bets?.killSwitch ? `<div class="killbar" role="status"><b>Kill switch on</b><span>No new paper lines open. Open lines settle as normal.</span>${DEMO ? '' : '<button type="button" class="simbar-btn" id="killOff">Turn off</button>'}</div>` : '';
}
function simBarOnly() {
  const label = simLabel(ui.bets);
  if (!label) return '';
  const pending = !ui.lines;
  return `<div class="simbar" role="status"><span class="simb">${esc(label)}</span><span class="simbar-t">${pending ? 'Re-scaling every recorded line…' : 'Paper money re-scaled from the recorded $2 lines. The runner still records $2.'}</span>${DEMO ? '' : '<button type="button" class="simbar-btn" data-sim-reset>Reset to $2</button>'}</div>`;
}
function resetBuyIns() {
  if (DEMO) return;
  setBets({ defaultBuyIn: RECORDED_STAKE, buyIn: {}, coinBuyIn: {} }, true);
  toast({ text: 'Back to the recorded $2. Limits kept.', key: 'bets' });
  haptic(10);
}
function bindSimReset(root = document) {
  root.querySelectorAll('[data-sim-reset]').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); resetBuyIns(); }));
}
function betsLive() {
  const prices = {};
  for (const c of ui.coins || []) if (c?.ca && c.priceUsd > 0) prices[c.ca] = Number(c.priceUsd);
  Object.assign(prices, ui.livePx || {});
  return { board: state?.kalshiBoard || live?.kalshiBoard || null, prices };
}
function betsView() {
  loadBets();
  if (ui.coinsState !== 'ready' && ui.coinsState !== 'error') loadCoins();
  return killBarHtml() + betsViewMain() + (ui.betsDoc ? `<h2 class="sec">P&amp;L calendar</h2>${calendarSection()}` : '');
}
function betsViewMain() {
  return betsViewHtml({ chart: ui.betsDoc ? chartCard('bets') : '', fresh: ui.betsDoc ? freshHtml(ui.betsDoc.generatedAt, { liveMs: 6 * 60e3, staleMs: 20 * 60e3 }, 'Runner snapshot, about every 4 to 5 minutes') + (ui.livePxAt ? freshHtml(ui.livePxAt, { liveMs: 60e3, staleMs: 5 * 60e3 }, 'Coin marks from DexScreener') : '') : '', doc: betsDocView(), rawDoc: ui.betsDoc, state: ui.betsState === 'error' ? 'error' : ui.betsDoc ? 'ready' : 'loading', settings: ui.bets, runner: ui.runnerSettings, live: betsLive(), filt: ui.betsFilt, sort: ui.betsSort, now: Date.now(), desk: isDesk(window.innerWidth), demo: DEMO });
}
// Small Bets card for the Desk: open count, exposure, today, one tap in.
function betsMiniHtml() {
  loadBets();
  const d = betsDocView();
  if (!d) return `<section class="bmini" aria-busy="true">${skelHtml('table', 2)}</section>`;
  const rows = viewRows(d, ui.bets, betsLive());
  const t = betTotals(rows, d);
  const tone = (x) => (x > 0.004 ? 'up' : x < -0.004 ? 'dn' : 'flat');
  const label = d.sim?.label || d.simPending;
  const today = d.simPending ? null : t.todayNet;
  return `<section class="bmini"><button type="button" class="bmini-btn" data-tabjump="bets"><span class="bmini-k">Bets ${label ? `<i class="simb">${esc(label)}</i>` : ''}${PAPER}${freshHtml(d.generatedAt, { liveMs: 6 * 60e3, staleMs: 20 * 60e3 }, 'Runner snapshot')}</span><span class="bmini-row"><span><b>${t.open}</b><small>open</small></span><span><b data-count="${Math.round(t.exposure * 100) / 100}" data-count-key="mini-exp" data-big="1">${bigMoney(t.exposure)}</b><small>exposure</small></span><span class="is-${tone(today ?? 0)}"><b${today == null ? '' : ` data-count="${today}" data-count-key="mini-today" data-big="1" data-sign="1"`}>${today == null ? '…' : bigMoney(today, true)}</b><small>today</small></span><span><b>${betMoney(ui.bets.defaultBuyIn)}</b><small>buy-in</small></span></span><span class="bmini-go" aria-hidden="true">›</span></button></section>`;
}
function loadDesk() {
  if (ui.deskState === 'ready' || ui.deskState === 'loading') return;
  ui.deskState = 'loading';
  const get = (f, fb) => fetch(`data/${f}?v=` + Date.now(), { cache: 'no-store' }).then((r) => (r.ok ? r.json() : fb)).catch(() => fb);
  Promise.all([get('brain.json', null), get('journal-open.json', { entries: [] }), get('phone-alerts.json', null)]).then(([brain, open, alerts]) => {
    ui.brainDoc = brain;
    ui.journalOpen = open;
    ui.alerts = alerts;
    ui.deskState = 'ready';
    if (ui.tab === 'home' || ui.tab === 'brain' || R8_TABS.includes(ui.tab)) render();
  });
}
// While-you-were-away: compare this visit with the last one saved on this
// phone. The snapshot is saved again whenever the app goes to the background.
function currentSeen() { return seenSnapshot({ curve: ui.allocCurve, today: ui.today, coinWatch: ui.coinWatch, now: Date.now() }); }
function noteAway() {
  if (ui.awayDone || !ui.allocCurve || !ui.today || !ui.cwTried) return;
  ui.awayDone = true;
  let prev = null;
  try { prev = JSON.parse(localStorage.getItem('gd.lastSeen') || 'null'); } catch { prev = null; }
  const cur = currentSeen();
  ui.away = awaySummary(prev, cur);
  ui.awayShown = !!ui.away;
  if (cur) localStorage.setItem('gd.lastSeen', JSON.stringify(cur));
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'hidden' || !ui.awayDone) return;
  const cur = currentSeen();
  if (cur) localStorage.setItem('gd.lastSeen', JSON.stringify(cur));
});
// One clock for every live countdown on screen (Today strip, arena ring).
setInterval(() => {
  const now = Date.now();
  document.querySelectorAll('[data-fresh]').forEach((el) => {
    const f = freshness(el.dataset.fresh, now, { liveMs: Number(el.dataset.live), staleMs: Number(el.dataset.stale) });
    const span = el.querySelector('span');
    if (span && span.textContent !== f.text) span.textContent = f.text;
    const cls = `fresh is-${f.state}`;
    if (el.className !== cls) el.className = cls;
  });
  document.querySelectorAll('.live-clock[data-close], .ah-ring[data-close]').forEach((el) => {
    const close = Date.parse(el.dataset.close);
    if (!Number.isFinite(close)) return;
    const txt = clockText(close, now);
    const target = el.matches('.ah-ring') ? el.querySelector('b') : el;
    if (target && target.textContent !== txt) target.textContent = txt;
    if (el.matches('.ah-ring')) el.style.setProperty('--p', `${Math.max(0, Math.min(100, ((close - now) / 9000)))}%`);
  });
}, 1000);
function deskTop() {
  loadDesk();
  if (!ui.focusState) loadFocus();
  if (ui.morningState !== 'ready' && ui.morningState !== 'error') loadMorning();
  noteAway();
  const now = Date.now();
  const soon = (state?.kalshiBoard?.markets || []).filter((m) => !m.result && Date.parse(m.closeTime) > now).sort((a, b) => Date.parse(a.closeTime) - Date.parse(b.closeTime))[0];
  const beforeHero = (ui.awayShown ? awayHtml(ui.away) : '') + callItCard();
  const afterHero = todayStripHtml({ today: todayView(), coinWatch: ui.coinWatch, closeAt: soon?.closeTime, now }) + betsMiniHtml();
  if (!ui.today && ui.morningState !== 'error') return skelHtml('cards', 3);
  return simBarHtml() + deskHomeHtml({ state: ui.today ? 'ready' : ui.morningState === 'error' ? 'error' : 'loading', today: todayView(), curve: curveView(), brain: ui.brainDoc, focus: ui.focus, openDoc: ui.journalOpen, alerts: ui.alerts, now, beforeHero, afterHero });
}
function home(st) {
  const r = st.startedAt ? recap(st, Date.now()) : null;
  const eq = equityNow(st), net = eq - st.startBank;
  const wins = st.closed.filter((t) => t.pnl > 0).length, losses = st.closed.length - wins;
  const realized = st.closed.reduce((a, t) => a + t.pnl, 0), fees = st.closed.reduce((a, t) => a + t.fees, 0);
  const unreal = st.open.reduce((a, p) => a + (p.qty * (p.lastPrice ?? p.entryMid) * (1 - st.settings.feePct / 200) - p.sizeUsd), 0);
  const isReplay = st.mode === 'replay';
  return `
  ${deskTop()}
  <details class="card fold deep" data-fold="home-detail"><summary>Full desk detail<span>today, repair, cockpit, session</span></summary><div class="fold-body">
  ${todayCard()}
  ${repairCard(st)}
  ${cockpit(st)}
  ${focusCard()}
  ${reminderBanner()}
  ${allocCard()}
  ${morningCard()}
  <section class="card" aria-label="Live signals"><h2>Live signals</h2><p class="note">${ui.coinsState === 'ready' ? `${(ui.coinWatch?.picks || []).length} coin${(ui.coinWatch?.picks || []).length === 1 ? '' : 's'} to watch right now. Ideas, not advice.` : 'Open Coins for coins to watch. Ideas, not advice.'}</p><button type="button" class="btn wide" data-tabjump="coins">Open coins</button></section>
  ${activeCard(st)}
  ${st.halted ? `<div class="halt"><b>Repair mode.</b> ${esc(st.haltReason)}</div>` : ''}
  <div class="card hero ${net < 0 ? 'down' : ''}">
    <div class="row"><h2 style="margin:0">${isReplay ? 'Replay balance' : 'Paper balance'}</h2><span class="note" id="timer"></span></div>
    ${eqHtml(eq)}
    <div class="row" style="margin-top:8px"><span class="pnlchip ${net < 0 ? 'dn' : 'up'}">${countSpan(net, true, 'session-net')} · ${((eq / st.startBank - 1) * 100).toFixed(2)}%</span><span class="note">${(eq / st.startBank).toFixed(3)}× of ${money(st.startBank)} paper</span></div>
    <div class="grid" style="margin-top:10px">
      <div class="stat"><small>Closed trades</small><b>${st.closed.length}</b><span class="note">${st.open.length} open</span></div>
      <div class="stat"><small>Green / red</small><b><span class="g">${wins}</span> / <span class="r">${losses}</span></b></div>
      <div class="stat"><small>Win rate</small><b>${st.closed.length ? Math.round((100 * wins) / st.closed.length) + '%' : '–'}</b></div>
    </div>
    <div class="note" id="lastTick" style="margin-top:8px"></div>
  </div>
  <details class="card fold"><summary>Desk detail</summary><div class="fold-body">
  ${healthCard(st)}
  ${scanCard(st)}
  ${leaderCard(st)}
  ${majorsCard()}
  ${whyCard(st)}
  </div></details>
  <div class="card">
    <div class="row" style="margin-bottom:8px"><h2 style="margin:0">Equity</h2>
      <div class="seg" style="width:170px">${['15m', '1h', 'all'].map((k) => `<button data-tf="${k}" class="${ui.tf === k ? 'on' : ''}">${k === 'all' ? 'All' : k}</button>`).join('')}</div></div>
    <canvas id="chart"></canvas>
    <div class="note" style="margin-top:6px"><span class="b">●</span> buy <span class="g">●</span> take profit <span class="r">✕</span> stop <span class="y">●</span> other exit · dashed = start</div>
  </div>
  ${isReplay ? '' : `<div class="card">${st.running
    ? `<button class="btn dng wide" id="endBtn">End session</button><div class="note" style="margin-top:8px">Settings are locked until you end it. Rules never loosen mid-session.</div>`
    : `<button class="btn pri wide" id="startBtn">${st.startedAt ? 'Run again (new session)' : 'Start paper session'}</button>
       <button class="btn wide" id="replayBtn" style="margin-top:8px">Watch replay of a recorded session</button>
       <div class="note" style="margin-top:8px">Uses live Solana market data and fake money. Bank ${money(st.settings.bank)} · change it in Settings.</div>`}</div>`}
  ${st.recap ? recapCard(st.recap, isReplay) : ''}
  <div class="card"><h2>Honesty panel</h2>
    <table>
      <tr><td>Realized P&L (after fees)</td><td class="${realized >= 0 ? 'g' : 'r'}">${money(realized, true)}</td></tr>
      <tr><td>Before fees/slippage</td><td>${money(realized + fees, true)}</td></tr>
      <tr><td>Fees + slippage paid (${st.settings.feePct}% round trip${st.settings.impactModel ? ' plus size/liquidity impact' : ''})</td><td class="r">${money(-fees)}</td></tr>
      <tr><td>Unrealized (open, marked to live price, exit fee included)</td><td class="${unreal >= 0 ? 'g' : 'r'}">${money(unreal, true)}</td></tr>
      <tr><td>Win rate</td><td>${st.closed.length ? `${wins}/${st.closed.length} (${Math.round((100 * wins) / st.closed.length)}%)` : 'no closed trades'}</td></tr>
      <tr><td>Data errors this session</td><td>${st.errors}</td></tr>
    </table>
    <div class="note" style="margin-top:6px">Paper fills use the polled price. Open positions reprice every ${st.settings.markSec || st.settings.tickSec}s; pool discovery stays on ${st.settings.tickSec}s. A stop can still fill worse than its level between checks. The walk-forward study fills stops at the minute low, which is harsher than this desk.</div>
  </div>
  <div class="card"><h2>Open positions (${st.open.length})</h2>
    ${st.open.length ? st.open.map((p) => { const ch = ((p.lastPrice ?? p.entryMid) / p.entryMid - 1) * 100; return `<div class="pos"><div><b>${esc(p.symbol)}</b> <span class="chip">${p.source}</span><br><span class="note">${money(p.sizeUsd)} @ ${fmtP(p.entryMid)} · stop ${fmtP(p.stop)} · tp ${fmtP(p.tp)}</span></div><div style="text-align:right"><b class="${ch >= 0 ? 'g' : 'r'}">${ch >= 0 ? '+' : ''}${ch.toFixed(2)}%</b><br><span class="note">${fmtP(p.lastPrice)}</span></div></div>`; }).join('') : '<div class="note">None.</div>'}
  </div>
  <div class="card"><h2>Closed trades (${st.closed.length})</h2>
    ${st.closed.length ? st.closed.slice().reverse().slice(0, 25).map((t) => `<div class="pos"><div><b>${esc(t.symbol)}</b> <span class="chip">${t.source}</span><br><span class="note">${esc(t.exitReason)} · ${tm(t.closedAt)}</span></div><div style="text-align:right"><b class="${t.pnl >= 0 ? 'g' : 'r'}">${money(t.pnl, true)}</b><br><span class="note">${t.retPct}%</span></div></div>`).join('') : (st.open.length ? '<div class="note">None yet.</div>' : emptyArt('empty-trades.webp', 'A quiet chart frame with a single mint dot, waiting for a paper trade.', 'No trades yet. Start a paper session and closed trades land here.'))}
  </div>
  </div></details>`;
}
function foldWrap(id, title, sub, inner) {
  return `<details class="card fold deep" data-fold="${id}"><summary>${esc(title)}<span>${esc(sub)}</span></summary><div class="fold-body">${inner}</div></details>`;
}
function botsTop() {
  loadDesk();
  if (!ui.focusState) loadFocus();
  if (ui.morningState !== 'ready' && ui.morningState !== 'error') loadMorning();
  const decay = decayView(freshDecay(ui.lessons, ui.today));
  if (!ui.today && ui.morningState !== 'error') return skelHtml('cards', 2);
  return `${simBarHtml()}${botChipsHtml(decay)}${guardChallengersHtml(ui.lessons?.guard)}${repairCardHtml({ today: ui.today, brain: ui.brainDoc, focus: ui.focus })}${agentGridHtml(decay, ui.brainDoc, { top: 8, focus: ui.focus }).replace('Top bots', 'Bots')}`;
}
function scoreTop() {
  if (!ui.focusState) loadFocus();
  return `${gateMeterHtml(ui.focus)}${gateListHtml(ui.focus)}`;
}
function moreView() {
  if (!ui.focusState) loadFocus();
  const g = gateSummary(ui.focus);
  const now = Date.now();
  const openN = (state?.kalshiBoard?.markets || []).filter((m) => !m.result && Date.parse(m.closeTime) > now).length;
  const tiles = [
    ['calendar', '▦', 'Calendar', 'Green and red days, after fees', '', '#3dff9a'],
    ['arena', '▶', 'Arena', 'Pick a side, feed, badges', openN ? `${openN} live` : '', '#3dff9a'],
    ['score', '★', 'Scoreboard', 'Real-money gate', g.total ? `${g.passed}/${g.total} ready` : '', '#3dff9a'],
    ['predict', '◎', 'Predict', 'Live 15-min markets', state?.kalshiBoard ? `${openN} open` : '', '#38e1ff'],
    ['train', '◷', 'Train', 'Practice your own calls', '', '#b98cff'],
    ['agents', '✦', 'Agents', 'Every bot, one list', '', '#ffc94d'],
    ['activity', '▤', 'Log', 'Paper trades on this phone', '', '#ff6bd5'],
    ['settings', '⚙', 'Settings', 'Rules, export, theme', '', '#7aa8ff'],
  ];
  const keys = isDesk(window.innerWidth) ? `<section class="keys" aria-label="Keyboard shortcuts"><h2 class="sec">Keyboard</h2><dl>${SHORTCUTS.map(([k, v]) => `<div><dt><kbd>${esc(k)}</kbd></dt><dd>${esc(v)}</dd></div>`).join('')}</dl></section>` : '';
  return `<section class="more-grid" aria-label="More">${tiles.map(([id, ic, name, sub, val, ac], i) => `<button type="button" class="tile" data-tabjump="${id}" style="--ac:${ac};--i:${i}"><span class="tile-ic" aria-hidden="true">${ic}</span><b>${name}</b><small>${sub}</small>${val ? `<em class="tile-val">${esc(val)}</em>` : ''}</button>`).join('')}</section>${keys}<p class="more-foot">Paper only · no wallet · live execution off${DEMO ? ' · demo view' : ''}</p>`;
}
function emptyArt(file, alt, line) {
  return `<figure class="empty-art"><img src="empty/${file}" alt="${esc(alt)}" width="640" height="640" loading="lazy" decoding="async"><figcaption>${esc(line)}</figcaption></figure>`;
}

function recapCard(r, isReplay) {
  return `<div class="card recap"><h2>${isReplay ? 'Replay recap' : 'Session recap'} · ${esc(r.sessionId)}</h2>
  <div class="grid">
    <div class="stat"><small>Duration</small><b>${r.durationMin}m</b></div>
    <div class="stat"><small>Trades</small><b>${r.trades}</b></div>
    <div class="stat"><small>Win rate</small><b>${r.winRate}%</b></div>
    <div class="stat"><small>Net after fees</small><b class="${r.net >= 0 ? 'g' : 'r'}">${money(r.net, true)}</b></div>
    <div class="stat"><small>Fees paid</small><b>${money(r.fees)}</b></div>
    <div class="stat"><small>Multiplier</small><b>${r.multiplier}×</b></div>
  </div>
  ${r.best ? `<div class="note" style="margin-top:8px">Best: ${esc(r.best.symbol)} ${money(r.best.pnl, true)} · Worst: ${esc(r.worst.symbol)} ${money(r.worst.pnl, true)}</div>` : ''}
  ${r.halted ? `<div class="note r" style="margin-top:6px">${esc(r.haltReason)}</div>` : ''}</div>`;
}

function agents(st) {
  const c = st.counts, s = st.settings;
  const stages = [
    ['S', 's', 'Scout', 'new + trending Solana pools, pool trades (GeckoTerminal)', c.signals, 'signals'],
    ['F', 'f', 'Filter', `liq ≥ $${s.minLiquidity / 1000}k, alive in 5m, 1h vol ≥ $${s.minVolH1 / 1000}k`, c.filtered, 'passed'],
    ['C', 'c', 'Copy', `${st.followed.length} wallets followed · ${c.copySignals} signals`, c.copied, 'copied'],
    ['O', 'o', 'Own · JUDGE', `${c.judged} leads judged · ${c.judgeBuy} passed the gate`, c.own, 'own buys'],
    ['R', 'r', 'Risk', `stop -${s.stopPct}% set before buy · max ${s.maxPositionPct}%/position · loss cap ${s.lossCapPct}%`, c.riskBlocked, 'blocked'],
    ['B', 'b', 'Banker', 'marks positions to live price, closes, records', c.closed, 'closed'],
  ];
  const mx = Math.max(1, ...stages.map((x) => x[3]));
  const cal = calibration(st.verdicts, [...st.closed, ...st.open], st.passChecks);
  const ver = st.verdicts.slice().reverse().slice(0, 30);
  return `
  <div class="card funnel"><h2>Pipeline</h2>
    <div class="note" style="margin-bottom:6px">${c.signals.toLocaleString()} signals → ${c.filtered} filtered → ${c.copied} copied → ${c.own} own</div>
    ${stages.map(([letter, tone, nm, sub, n, unit]) => `<div class="st"><div class="ic ${tone}" aria-hidden="true">${letter}</div><div class="nm"><b>${nm}</b><small>${esc(sub)}</small><div class="bar"><i style="width:${Math.max(2, (100 * Math.log10(1 + n)) / Math.log10(1 + mx))}%"></i></div></div><div class="ct">${n.toLocaleString()}<div class="note" style="font-weight:400;text-align:right">${unit}</div></div></div>`).join('')}
  </div>
  ${st.firedCards.slice().reverse().map((f) => `<div class="fired"><b>UNFOLLOWED</b> <span class="note">${tm(f.t)}</span><div style="font-family:var(--mono);margin-top:4px">${short(f.wallet)} · ${esc(f.reason)} · last loss ${esc(f.last)}</div></div>`).join('')}
  <div class="card"><h2>JUDGE · last ${ver.length} verdicts</h2>
    <div class="note">Gate: buy only if action=buy p≥${s.judgeBuyP}, organic=yes p≥${s.judgeOrganicP}, late=no, exit_risk≤${s.judgeMaxExitRisk}. Watch → re-ask once in ${s.watchRecheckMin}m. Missing data = pass. Confidence never changes size.</div>
    ${ver.map((v) => `<div class="verdict"><div class="row"><b>${esc(v.symbol)} <span class="note">${esc(v.leadId)}</span></b><span class="chip ${v.decision}">${v.decision.toUpperCase()}</span></div>
      <span class="chip">organic ${esc(v.organic ?? 'missing')}</span><span class="chip">late ${esc(v.late ?? 'missing')}</span><span class="chip">exit_risk ${esc(v.exitRisk ?? 'missing')}</span><span class="chip">action ${esc(v.action)}</span>
      ${v.killedBy ? `<div class="note" style="margin-top:3px">killed by: ${esc(v.killedBy)}</div>` : ''}
      <div class="note">top10 ${esc(fmtN(v.dossier.top10))}% · dev ${esc(fmtN(v.dossier.dev))}% · liq $${Math.round(v.dossier.liq || 0).toLocaleString()} · 5m b/s ${v.dossier.b5}/${v.dossier.s5} prev ${v.dossier.b5p}/${v.dossier.s5p} · holders ${v.dossier.holders} (1h ago ${v.dossier.holders1h}) · uniq buyers ${v.dossier.buyersRatio} · LP ${v.dossier.lp}</div></div>`).join('') || '<div class="note">No verdicts yet.</div>'}
  </div>
  <div class="card"><h2>Calibration (Sunday check)</h2>
    <table><tr><th>JUDGE buy p</th><th>Buys</th><th>Closed</th><th>Green</th></tr>
    ${cal.buckets.map((b) => `<tr><td>${b.label}</td><td>${b.buys}</td><td>${b.closed}</td><td>${b.closed ? `${b.green} (${Math.round((100 * b.green) / b.closed)}%)` : '–'}</td></tr>`).join('')}</table>
    <div class="note" style="margin-top:6px">Passes: ${cal.passes.total} logged · ${cal.passes.checked} checked after 24h · ${cal.passes.wouldBeGreen} would have been green after fees. ${cal.passes.total > cal.passes.checked ? 'Unchecked passes get checked once they are 24h old and the desk is running.' : ''}</div>
  </div>
  <div class="card"><h2>Wallet board (observed)</h2>
    <div class="note">Stats come only from trades this desk has seen (GeckoTerminal pool trades ≥ $20). Free APIs have no 30-day wallet history, so these are approximate. Follow rule: win rate ≥ ${s.walletMinWinRate}%, ≥ ${s.walletMinRoundTrips} round trips, avg hold > ${s.walletMinHoldMin}m, P&L > 0. Fired after ${s.strikesToFire} losses in a row.</div>
    <table><tr><th>Wallet</th><th>RT</th><th>Win</th><th>Hold</th><th>P&L</th><th>Strikes</th></tr>
    ${(st.walletBoard || []).slice(0, 15).map((w) => `<tr><td style="font-family:var(--mono)">${short(w.wallet)} ${w.followed ? '<span class="g">●</span>' : ''}${w.fired ? '<span class="r">✕</span>' : ''}</td><td>${w.roundTrips}</td><td>${Math.round(w.winRate)}%</td><td>${Math.round(w.avgHoldMin)}m</td><td class="${w.pnl >= 0 ? 'g' : 'r'}">${money(w.pnl)}</td><td>${w.strikes}/${s.strikesToFire}</td></tr>`).join('') || '<tr><td colspan="6" class="note">No round trips observed yet.</td></tr>'}</table>
    <div class="note" style="margin-top:4px"><span class="g">●</span> followed <span class="r">✕</span> fired</div>
  </div>`;
}
const fmtN = (x) => (typeof x === 'number' ? x.toFixed(1) : x);

function activity(st) {
  const f = ui.logFilter;
  const keep = { all: () => true, trades: (l) => l.type === 'BUY' || l.type === 'SELL', judge: (l) => ['JUDGE', 'PASS', 'WATCH'].includes(l.type), risk: (l) => ['RISK', 'HALT', 'FIRE', 'COPY', 'ERR'].includes(l.type) }[f];
  const lines = st.log.filter(keep).slice().reverse().slice(0, 300);
  return `<div class="row" style="margin-bottom:8px"><h2 style="margin:0">Paper log</h2>${st.running ? '<span class="stream">checking</span>' : '<span class="note">idle</span>'}</div>
  <div class="seg" style="margin-bottom:10px">${['all', 'trades', 'judge', 'risk'].map((k) => `<button data-lf="${k}" class="${f === k ? 'on' : ''}">${k.toUpperCase()}</button>`).join('')}</div>
  <div class="term">${lines.map((l) => `<div class="${l.type} ${l.pnl > 0 ? 'win' : l.pnl < 0 ? 'loss' : ''}">${tm(l.t)} ${l.type.padEnd(5)} ${esc(l.text)}</div>`).join('') || 'No activity yet. Start a paper session on Home.'}</div>`;
}

const FIELDS = [
  ['Paper bank ($)', 'bank'], ['Own position size (% of bank)', 'ownPositionPct'], ['Max per position (% of bank)', 'maxPositionPct'], ['Max open positions', 'maxOpen'],
  ['Stop loss (%)', 'stopPct'], ['Take profit (%)', 'takeProfitPct'], ['Trailing exit after TP (%, 0 = off)', 'trailingPct'], ['Max hold (min)', 'maxHoldMin'],
  ['Session loss cap (% of bank)', 'lossCapPct'], ['Fees + slippage, round trip (%)', 'feePct'],
  ['Min liquidity ($)', 'minLiquidity'], ['Min 1h volume ($)', 'minVolH1'], ['Max top-10 holders (%)', 'maxTop10'],
  ['JUDGE: min buy p', 'judgeBuyP'], ['JUDGE: min organic p', 'judgeOrganicP'], ['JUDGE: max exit_risk', 'judgeMaxExitRisk'], ['JUDGE: watch re-ask (min)', 'watchRecheckMin'],
  ['Copy trading on', 'copyEnabled', 'bool'], ['Copy: min wallets', 'copyMinWallets'], ['Copy: window (min)', 'copyWindowMin'], ['Copy: max run-up since wallet entry (%)', 'copyMaxRunupPct'], ['Copy size ratio (×)', 'copyRatio'],
  ['Fire trader after N losses in a row', 'strikesToFire'], ['Wallet: min win rate (%)', 'walletMinWinRate'], ['Wallet: min observed round trips', 'walletMinRoundTrips'], ['Wallet: min avg hold (min)', 'walletMinHoldMin'],
  ['Market check every (s, ≥15)', 'tickSec'], ['Reprice open positions every (s, 0 = off)', 'markSec'],
  ['Fast multi-chain scan', 'fastScan', 'bool'], ['Strategy slots', 'strategySlots', 'bool'],
  ['Exploration size (% of bank)', 'explorePct'], ['Slot off after N non-positive trades', 'slotKillN'],
  ['Edge gate', 'edgeGate', 'bool'], ['Allow exploratory entries at half size', 'allowExplore', 'bool'], ['Closed trades before full size', 'edgeMinN'],
  ['Skip entries when 5m range eats the stop', 'volGate', 'bool'], ['Range limit, as a fraction of the stop', 'volRangeFrac'],
  ['Add liquidity impact on top of the flat fee', 'impactModel', 'bool'],
];
function settingsView(st) {
  const locked = settingsLocked(live) || st.mode === 'replay';
  const s = live.settings;
  return `${locked ? `<div class="lock">🔒 Locked while a session runs${st.mode === 'replay' ? ' or a replay plays' : ''}. End it on Home to change rules.</div>` : ''}
  <div class="card"><h2>Rules</h2>
  <form id="sform">${FIELDS.map(([lab, k, type]) => `<label class="f">${lab}${type === 'bool' ? `<input type="checkbox" name="${k}" ${s[k] ? 'checked' : ''} ${locked ? 'disabled' : ''}>` : `<input type="number" step="any" inputmode="decimal" name="${k}" value="${s[k]}" ${locked ? 'disabled' : ''}>`}</label>`).join('')}
  <button class="btn pri wide" style="margin-top:10px" ${locked ? 'disabled' : ''}>Save rules</button>
  <button type="button" class="btn wide" id="defaults" style="margin-top:8px" ${locked ? 'disabled' : ''}>Reset to defaults</button></form>
  <div class="note" style="margin-top:8px">There is no "make it back" setting on purpose. Raising size or loosening rules after a loss is loss-chasing and drains accounts; the loss cap stops new entries instead. The edge gate only shrinks or stops. It never sizes above the position you set, and a loss never increases size.</div></div>
  ${liveReadyHtml()}
  <div class="card"><h2>Notifications</h2><label class="f">Browser notifications when the app is in the background<input type="checkbox" id="notify" ${ui.notify ? 'checked' : ''}></label><div class="note">In-app toasts always show. Browser notifications stay on this device.</div></div>
  <div class="card"><h2>Phone alerts</h2><p class="note">Install the ntfy app and subscribe to the topic your assistant gave you. A push means a coin passed the early paper checks. It is an unproven paper signal. The strategy has not passed the edge gate. This page does not show the topic.</p></div>
  <div class="card" id="pro"><h2>Pro</h2><p class="note">Coming soon. There is no payment and no account. If you would pay for a finished version, you can leave an email on this phone. It is stored only in this browser and is not sent anywhere.</p><label class="f">Email on this phone<input id="proEmail" type="email" inputmode="email" autocomplete="off" value="${esc(localStorage.getItem('gd.proEmail') || '')}"></label><button type="button" class="btn wide" id="proSave">Save on this phone</button></div>
  <div class="card"><h2>Feel</h2>
  <label class="f">Sounds<input type="checkbox" id="soundSet" ${ui.sound ? 'checked' : ''}></label>
  <label class="f">Haptics<input type="checkbox" id="hapticSet" ${ui.haptics ? 'checked' : ''}></label>
  <label class="f">Motion<input type="checkbox" id="motionSet" ${ui.motion ? 'checked' : ''}></label>
  <label class="f">Daily practice reminder, in this app only<input type="checkbox" id="remindSet" ${ui.remind ? 'checked' : ''}></label>
  <p class="note">Sounds, haptics, and motion stay on this phone. The system reduced-motion setting turns motion off even when this switch is on. The reminder is a line in the app, not a notification. Haptics need a phone that supports vibration.</p>
  <button type="button" class="btn wide" id="themeBtn">${document.documentElement.dataset.theme === 'light' ? 'Use dark theme' : 'Use light theme'}</button></div>
  <div class="card"><h2>Live execution</h2><label class="f">live_execution<input type="checkbox" disabled></label>
    <div class="note">Disabled and not built. This app has no wallet connection, no private keys and no order code. Going live would need a separate build (wallet signing, a swap router such as Jupiter, priority fees, real slippage handling, kill switch) and Kodie's explicit approval. See <code>LIVE_EXECUTION.md</code>.</div></div>
  <div class="card"><h2>Data</h2><div class="note">Sources (free, no keys): GeckoTerminal, DexScreener, Jupiter, Coinbase, Kalshi snapshot, EDGAR. State lives only in this browser.</div>
    <button class="btn wide" id="exportJson" type="button">Export paper JSON</button>
    <button class="btn wide" id="exportCsv" type="button" style="margin-top:8px">Export paper CSV</button>
    <label class="btn wide" style="margin-top:8px;display:block;text-align:center">Import paper JSON<input id="importJson" type="file" accept="application/json" hidden></label>
    <button class="btn dng wide" id="wipe" style="margin-top:8px" ${live.running ? 'disabled' : ''}>Erase local data</button></div>
  <div class="note" style="text-align:center;margin-bottom:10px">Questpenny paper v1 · not financial advice. Phone alerts: install the ntfy app and subscribe to the topic your assistant gave you.</div>`;
}

function loadFocus() {
  if (ui.focusState === 'ready' || ui.focusState === 'loading') return;
  ui.focusState = 'loading';
  fetch('data/focus.json?v=' + Date.now(), { cache: 'no-store' })
    .then((r) => { if (!r.ok) throw new Error('focus ' + r.status); return r.json(); })
    .then((doc) => { ui.focus = doc; ui.focusState = 'ready'; setRollingBench(doc.rolled || []); if (ui.tab === 'home' || ui.tab === 'brain' || ui.tab === 'score' || ui.arena === 'score' || R8_TABS.includes(ui.tab)) render(); })
    .catch(() => { ui.focusState = 'error'; if (ui.tab === 'home' || ui.tab === 'brain' || ui.tab === 'score') render(); });
}
function focusCard() {
  if (!ui.focusState) loadFocus();
  return focusCardHtml(ui.focus, { state: ui.focus ? 'ready' : ui.focusState === 'error' ? 'error' : 'loading' });
}
function loadMorning() {
  if (ui.morningState === 'ready' || ui.morningState === 'loading') return;
  ui.morningState = 'loading';
  Promise.all([
    fetch('data/morning.json?v=' + Date.now(), { cache: 'no-store' }).then((r) => r.ok ? r.json() : null),
    fetch('data/heartbeat.json?v=' + Date.now(), { cache: 'no-store' }).then((r) => r.ok ? r.json() : null),
    fetch('data/alloc-curve.json?v=' + Date.now(), { cache: 'no-store' }).then((r) => r.ok ? r.json() : null),
    fetch('data/meme-open.json?v=' + Date.now(), { cache: 'no-store' }).then((r) => r.ok ? r.json() : { entries: [] }).catch(() => ({ entries: [] })),
    fetch('data/meme-watch.json?v=' + Date.now(), { cache: 'no-store' }).then((r) => r.ok ? r.json() : null).catch(() => null),
    fetch('data/today.json?v=' + Date.now(), { cache: 'no-store' }).then((r) => r.ok ? r.json() : null).catch(() => null),
    fetch('data/coin-watch.json?v=' + Date.now(), { cache: 'no-store' }).then((r) => r.ok ? r.json() : null).catch(() => null),
  ]).then(([morning, heartbeat, curve, openDoc, watchDoc, today, coinWatch]) => {
    if (coinWatch && (!ui.coinWatch || String(coinWatch.updatedAt || '') >= String(ui.coinWatch.updatedAt || ''))) ui.coinWatch = coinWatch;
    ui.cwTried = true;
    ui.morning = morning;
    ui.heartbeat = heartbeat;
    ui.allocCurve = curve;
    ui.today = today;
    ui.memeUpdatedAt = openDoc?.updatedAt || null;
    noteMemeWatch(openDoc, watchDoc);
    ui.morningState = 'ready';
    if (ui.tab === 'home' || ui.tab === 'brain' || ui.tab === 'status') softRender();
  }).catch(() => { ui.morningState = ui.today ? 'ready' : 'error'; if (ui.tab === 'home') softRender(); });
}
function allocCard() {
  const curve = ui.allocCurve;
  const net = curve ? curve.net : 0;
  const day = curve ? curve.day : 0;
  const fees = curve ? curve.fees : 0;
  const ready = curve && curve.n > 0;
  return `<section class="card" aria-label="Allocated paper P and L"><h2>Allocated P&amp;L</h2><p class="note">Today ${countSpan(day, true, 'alloc-day')} after fees. All journaled allocated bets ${countSpan(net, true, 'alloc-net')}. Fees inside that result ${countSpan(fees, false, 'alloc-fees')}.</p><canvas id="allocChart" height="140" aria-label="Allocated paper P and L after fees"></canvas><p class="note">Allocated paper bets only, after fees. A falling line is a loss. This is not a promise.</p>${ready ? '' : '<p class="empty">No allocated journal trades have loaded. If this stays empty, the snapshot journal is missing.</p>'}</section>`;
}
function drawAlloc(cv) {
  if (!cv) return;
  const rows = ui.allocCurve?.points || [];
  const dpr = window.devicePixelRatio || 1;
  const w = cv.clientWidth || 320;
  const h = 140;
  cv.width = w * dpr; cv.height = h * dpr;
  const g = cv.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, w, h);
  if (rows.length < 2) return;
  const ys = rows;
  const min = Math.min(...ys, 0);
  const max = Math.max(...ys, 0);
  const span = max - min || 1;
  g.strokeStyle = '#8b97a6';
  g.beginPath();
  const zero = h - 12 - ((0 - min) / span) * (h - 24);
  g.moveTo(8, zero); g.lineTo(w - 8, zero); g.stroke();
  g.strokeStyle = ys[ys.length - 1] < 0 ? '#ff6b7d' : '#3dff9a';
  g.lineWidth = 2;
  g.beginPath();
  ys.forEach((val, i) => {
    const x = 8 + (i / (ys.length - 1)) * (w - 16);
    const py = h - 12 - ((val - min) / span) * (h - 24);
    if (i === 0) g.moveTo(x, py); else g.lineTo(x, py);
  });
  g.stroke();
}
function noteMemeWatch(openDoc, watchDoc) {
  ui.memeOpen = openDoc?.entries || [];
  ui.memeWatchedAt = watchDoc?.watchedAt || null;
  ui.watchReady = true;
}
function watchStatus() {
  if (!ui.watchReady) return '';
  const line = watchHealthLine(watchHealth({ open: ui.memeOpen || [], watchedAt: ui.memeWatchedAt, now: Date.now() }));
  if (!line) return '';
  return `<p class="halt" role="status">${esc(line)}</p>`;
}
function morningCard() {
  if (ui.morningState !== 'ready') loadMorning();
  const report = ui.morning;
  const beat = ui.heartbeat;
  const beatLine = beat?.at ? `Heartbeat ${beat.at.slice(0, 16).replace('T', ' ')} UTC · ${beat.open ?? 0} open · ${beat.settled ?? 0} settled` : 'Heartbeat waiting for the next snapshot.';
  if (!report) return `<section class="card" aria-label="Morning report"><h2>Morning report</h2>${watchStatus()}<p class="note">${esc(beatLine)}</p><p class="note">The report is written with the daily lesson job. Paper only.</p></section>`;
  const best = report.best ? `${report.best.id} ${money(report.best.mean, true)}` : '—';
  const worst = report.worst ? `${report.worst.id} ${money(report.worst.mean, true)}` : '—';
  const lessons = (report.lessons || []).filter((l) => !(report.recentForm || []).includes(l)).slice(0, 2).map((l) => `<li>${esc(l)}</li>`).join('');
  const changed = (report.changed || []).slice(0, 3).map((l) => `<li>${esc(l)}</li>`).join('');
  const mvm = (report.modelVsMarket || []).slice(0, 2).map((l) => `<li>${esc(l)}</li>`).join('');
  const form = (report.recentForm || []).slice(0, 3).map((l) => `<li>${esc(l)}</li>`).join('');
  return `<section class="card" aria-label="Morning report"><h2>Morning report</h2>${watchStatus()}<p class="note">${esc(beatLine)}</p><p class="note">${esc(report.day || '')} · n ${report.trades ?? 0} · net ${money(report.net, true)} after fees</p><p class="note">Best ${esc(best)} · Worst ${esc(worst)}</p><ul class="feed">${lessons}</ul>${form ? `<p class="note"><b>Recent form</b></p><ul class="feed">${form}</ul>` : ''}${mvm ? `<p class="note"><b>Model vs market</b></p><ul class="feed">${mvm}</ul>` : ''}${changed ? `<ul class="feed">${changed}</ul>` : ''}</section>`;
}
function loadBrain() {
  if (ui.brainState === 'ready' || ui.brainState === 'loading') return;
  ui.brainState = 'loading';
  Promise.all([
    fetch('data/lessons.json?v=' + Date.now(), { cache: 'no-store' }).then((r) => { if (!r.ok) throw new Error('lessons unavailable'); return r.json(); }),
    fetch('data/journal-open.json?v=' + Date.now(), { cache: 'no-store' }).then((r) => r.ok ? r.json() : { entries: [] }),
    fetch('data/today.json?v=' + Date.now(), { cache: 'no-store' }).then((r) => r.ok ? r.json() : null).catch(() => null),
  ]).then(([lessons, open, today]) => {
    ui.lessons = lessons;
    if (today) ui.today = today;
    ui.journalOpen = open;
    ui.brainState = 'ready';
    if (ui.tab === 'brain') render();
  }).catch((e) => {
    ui.brainState = 'error';
    ui.brainError = e.message;
    if (ui.tab === 'brain') render();
  });
}
// Model vs market: Brier of each model-priced bot against Kalshi's own ask.
// Numbers come from data/today.json (every snapshot) or data/lessons.json
// (nightly), whichever is newer; nothing here is hard-coded.
function modelMarketCard(doc, today) {
  const pick = freshCalibration(doc, today);
  const rows = pick.rows || [];
  const stamp = pick.at ? `<p class="note mvm-at">Updated ${esc(pick.at.slice(0, 16).replace('T', ' '))} UTC · ${pick.source === 'snapshot' ? 'every snapshot' : 'nightly lessons'}</p>` : '';
  if (!rows.length) {
    const why = pick.rows ? 'No model-priced bot has a settled paper line since it was added.' : 'The nightly lessons run has not written this audit yet. It appears after the next run.';
    return `<section class="card mvm" aria-label="Model vs market"><div class="row"><h2 style="margin:0">Model vs market</h2><span class="tag explore">PAPER</span></div><p class="note">${why}</p></section>`;
  }
  const form = new Map(freshDecay(doc, today).map((s) => [s.id, s]));
  const top = Math.max(0.25, ...rows.map((r) => Math.max(Number(r.brierModel) || 0, Number(r.brierMarket) || 0)));
  const pct = (v) => Math.max(2, Math.min(100, Math.round((100 * (Number(v) || 0)) / top)));
  const items = rows.map((r) => {
    const better = r.beatsMarket === true;
    const same = Number(r.brierModel).toFixed(3) === Number(r.brierMarket).toFixed(3);
    const verdict = same ? 'about even' : better ? 'beats Kalshi' : 'behind Kalshi';
    return `<li class="mvm-row">
      <div class="row"><b>${esc(r.id)}</b><span class="mvm-pill ${same ? 'even' : better ? 'up' : 'down'}">${verdict}</span></div>
      <div class="mvm-bars" role="img" aria-label="Brier ${esc(r.id)} ${Number(r.brierModel).toFixed(3)}, Kalshi ${Number(r.brierMarket).toFixed(3)}. Lower is better.">
        <span class="mvm-k">Model</span><span class="mvm-bar"><i class="m" style="width:${pct(r.brierModel)}%"></i></span><span class="mvm-v">${Number(r.brierModel).toFixed(3)}</span>
        <span class="mvm-k">Kalshi</span><span class="mvm-bar"><i class="k" style="width:${pct(r.brierMarket)}%"></i></span><span class="mvm-v">${Number(r.brierMarket).toFixed(3)}</span>
      </div>
      <dl class="mvm-stats"><div><dt>Won</dt><dd>${r.wins}/${r.n}</dd></div><div><dt>Model expected</dt><dd>${Number(r.sumPEst).toFixed(1)}</dd></div><div><dt>Kalshi implied</dt><dd>${Number(r.sumAsk).toFixed(1)}</dd></div><div><dt>Mean / $2</dt><dd class="${r.mean < 0 ? 'neg' : 'pos'}">${money(r.mean, true)}</dd></div></dl>
      <p class="note">${esc(r.text || '')}</p>
      ${form.has(r.id) ? `<div class="rf">${recentFormChipHtml(form.get(r.id))}<p class="note rf-text">${esc(form.get(r.id).text)}</p></div>` : ''}
    </li>`;
  }).join('');
  return `<section class="card mvm" aria-label="Model vs market">
    <div class="row"><h2 style="margin:0">Model vs market</h2><span class="tag explore">PAPER · Brier, lower is better</span></div>
    <p class="note">How close each model's win chance was to what happened, next to the price Kalshi asked. Settled paper lines since each bot was added, after fees.</p>
    <ul class="mvm-list">${items}</ul>
    ${stamp}
  </section>`;
}
function brainView() {
  if (ui.brainState !== 'ready') {
    loadBrain();
    if (ui.brainState === 'error') return `<div class="card"><h2>Bot brain</h2><p class="empty">The lessons file did not load. ${esc(ui.brainError || 'Check the connection and try again.')}</p><button type="button" class="btn" id="brainRetry">Retry</button></div>`;
    return `<section class="card arcade" aria-busy="true" aria-label="Bot brain"><h2>Bot brain</h2><div class="skel"></div><p class="note">Loading the paper journal.</p></section>`;
  }
  const doc = ui.lessons || {};
  const bots = doc.bots || [];
  const openN = (ui.journalOpen?.entries || []).length;
  const quiet = (bot) => bot.shadow || bot.benched || bot.status === 'benched-shadow';
  const share = (bot) => {
    if (quiet(bot)) return 'shadow, $0 allocation';
    const mates = bots.filter((b) => b.family === bot.family && !quiet(b));
    const total = mates.reduce((a, b) => a + (b.weight || 0), 0);
    if (!total) return 'no new bets';
    return Math.round((100 * (bot.weight || 0)) / total) + '% of new paper bets';
  };
  const started = Date.parse(doc.experimentSince || '');
  const hours = Number.isFinite(started) ? Math.max(0, Math.floor((Date.now() - started) / 3600000)) : null;
  const since = Number.isFinite(started) ? `Experiment running nonstop since ${new Date(started).toISOString().slice(0, 16).replace('T', ' ')} UTC · ${hours}h` : 'Experiment clock starts with the first journal line.';
  const repairLine = (bot) => {
    if (!quiet(bot) || !(bot.repairNeed > 0)) return '';
    const n = bot.repairN || 0;
    const mean = bot.repairMean == null ? 'no settled practice yet' : `${money(bot.repairMean, true)} per trade`;
    const since = bot.repairSince ? ` since ${esc(bot.repairSince)}` : '';
    const ready = bot.repairReady ? ' Ready to return at the next nightly review.' : '';
    return `<p class="note"><label for="repair-${esc(bot.id)}">Repair practice ${n} of ${bot.repairNeed}${since}. Mean after fees: ${mean}.${ready}</label></p><progress id="repair-${esc(bot.id)}" max="${bot.repairNeed}" value="${Math.min(n, bot.repairNeed)}">${n} of ${bot.repairNeed}</progress>`;
  };
  const form = new Map(freshDecay(doc, ui.today).map((s) => [s.id, s]));
  const formChip = (bot) => (form.get(bot.id)?.flag ? `<div class="rf">${recentFormChipHtml(form.get(bot.id))}</div>` : '');
  const cards = bots.map((bot) => `<li class="slot"><div class="row"><b>${esc(bot.label)}</b><span class="tag ${quiet(bot) ? 'off' : bot.role === 'champion' ? 'normal' : 'explore'}">${quiet(bot) ? 'benched-shadow' : esc(bot.role)}</span></div>${formChip(bot)}<p class="note">Level ${bot.level} · ${share(bot)} · n ${bot.n} · mean ${bot.mean == null ? '—' : money(bot.mean, true)} after fees · 90% ${bot.lo == null ? '—' : money(bot.lo, true)} to ${bot.hi == null ? '—' : money(bot.hi, true)} · ${esc(bot.sample || '')}</p><p class="note">${bot.graduated ? 'Gate cleared on this journal. Live execution stays off.' : `Gate progress ${bot.gateWindows || 0}/3 windows of 20+. Not ready for real money.`}</p>${repairLine(bot)}</li>`).join('');
  const summary = (doc.summary || []).map((l) => `<li>${esc(l)}</li>`).join('');
  const learned = (doc.lessons || []).slice(0, 6).map((l) => `<li>${esc(l.text)}</li>`).join('');
  const frozen = (doc.frozen || []).map((l) => `<li>${esc(l.text)}</li>`).join('');
  const decisions = (doc.decisions || []).map((l) => `<li>${esc(l)}</li>`).join('');
  return `${upgradesCard()}${modelMarketCard(doc, ui.today)}<section class="card arcade" aria-label="Bot brain">
    <div class="row"><h2 style="margin:0">Bot brain</h2><span class="tag explore">PAPER · after fees</span></div>
    <p class="lvl" id="runFor">${esc(since)}</p>
    <p class="note">Level counts settled paper bets, not profit. A loss does not raise the $2 size. A bot that loses $6 of its own allocated paper goes to shadow. The others keep trading. ${openN} paper line${openN === 1 ? '' : 's'} are waiting on a result.</p>
    ${(bots.some(quiet) || bots.some((b) => !b.graduated) || !bots.length) ? emptyArt('empty-bot.webp', 'A small bot reading on a bench while a gold ring spins overhead.', bots.some(quiet) ? 'A bot is benched and still learning. Shadow only, until the paper record turns up.' : 'The bots are still learning on paper. None are benched.') : ''}
    <h2>What the bots learned today</h2>
    <ul class="feed">${(bots.filter((b) => b.shadow || b.benched).map((b) => `<li>benched ${esc(b.id)}: ${b.mean == null ? '—' : money(b.mean)}/trade over n ${b.n}. Shadow only until the shadow record turns positive.</li>`).join('')) || '<li><span class="empty">No bot was moved to shadow in this lessons file.</span></li>'}</ul>
    <ul class="feed">${summary || '<li><span class="empty">No summary yet.</span></li>'}</ul>
    <h2>Bots</h2>
    <ul class="feed">${cards || '<li><span class="empty">No bot roster in this lessons file.</span></li>'}</ul>
    <h2>Learned from settled trades</h2>
    <ul class="feed">${learned || '<li><span class="empty">No feature bucket has 8 settled paper trades yet. Nothing was retuned.</span></li>'}</ul>
    <h2>What changed</h2>
    <ul class="feed">${decisions || '<li><span class="empty">No holdout has been judged yet.</span></li>'}</ul>
    <details class="fold"><summary>Frozen studies</summary><div class="fold-body"><ul class="feed">${frozen}</ul><p class="note">${esc(doc.note || '')}</p></div></details>
  </section>`;
}
async function loadDeskRepair() {
  if (ui.deskRepairBusy) return;
  ui.deskRepairBusy = true;
  try {
    const text = await fetch('data/meme-journal.jsonl?v=' + Date.now(), { cache: 'no-store' }).then((r) => (r.ok ? r.text() : ''));
    const rows = String(text || '').trim() ? String(text).trim().split('\n').filter(Boolean).map((line) => { try { return JSON.parse(line); } catch { return null; } }).filter(Boolean) : [];
    ui.deskRepair = diagnoseMeme(withoutQuoteErrors(rows)); // bad-quote rows stay out of every display total
  } catch {
    ui.deskRepair = null;
  }
  ui.deskRepairBusy = false;
  if (state && ui.tab === 'home') render();
}
async function loadCoins() {
  if (ui.coinsState === 'loading') return;
  ui.coinsState = 'loading';
  if (ui.tab === 'coins') render();
  try {
    const [board, openDoc, journalText, watchDoc, earlyDoc, coinWatch] = await Promise.all([
      fetch('data/meme-board.json?v=' + Date.now(), { cache: 'no-store' }).then((r) => { if (!r.ok) throw new Error('Coin board ' + r.status); return r.json(); }),
      fetch('data/meme-open.json?v=' + Date.now(), { cache: 'no-store' }).then((r) => r.ok ? r.json() : { entries: [] }).catch(() => ({ entries: [] })),
      fetch('data/meme-journal.jsonl?v=' + Date.now(), { cache: 'no-store' }).then((r) => r.ok ? r.text() : '').catch(() => ''),
      fetch('data/meme-watch.json?v=' + Date.now(), { cache: 'no-store' }).then((r) => r.ok ? r.json() : null).catch(() => null),
      fetch('data/early-board.json?v=' + Date.now(), { cache: 'no-store' }).then((r) => r.ok ? r.json() : { coins: [] }).catch(() => ({ coins: [] })),
      fetch('data/coin-watch.json?v=' + Date.now(), { cache: 'no-store' }).then((r) => r.ok ? r.json() : null).catch(() => null),
    ]);
    ui.coinWatch = coinWatch;
    noteMemeWatch(openDoc, watchDoc);
    ui.memeJournal = String(journalText || '').trim() ? String(journalText).trim().split('\n').filter(Boolean).map((line) => { try { return JSON.parse(line); } catch { return null; } }).filter(Boolean) : [];
    ui.coins = mergeEarly(Array.isArray(board?.coins) ? board.coins : [], earlyDoc);
    ui.coinsState = 'ready';
    ui.coinsAt = Date.parse(board?.fetchedAt) || Date.now();
    const fresh = ui.coins.filter((c) => c.pass && !(ui.seenCoins || new Set()).has(c.ca));
    if (ui.coinAlerts && fresh.length && 'Notification' in window && Notification.permission === 'granted' && !document.hidden) {
      try { new Notification('Questpenny paper signal', { body: fresh.map((c) => c.symbol).join(', ') + ' passed the paper safety list. Not advice.' }); } catch {}
    }
    ui.seenCoins = new Set([...(ui.seenCoins || []), ...ui.coins.map((c) => c.ca)]);
  } catch (e) {
    ui.coinsState = 'error';
    ui.coinsError = e.message || 'Coin feed failed';
  }
  if (ui.tab === 'coins' || ui.tab === 'bets') render();
}
function mergeEarly(board, early) {
  const extra = new Map((early?.coins || []).filter((row) => row?.ca).map((row) => [row.ca, row]));
  const seen = new Set();
  const coins = (board || []).map((coin) => {
    seen.add(coin.ca);
    const row = extra.get(coin.ca);
    if (!row) return coin;
    return { ...coin, earlyAction: row.action, earlyReason: row.reason };
  });
  for (const row of extra.values()) {
    if (seen.has(row.ca)) continue;
    coins.push({
      ...row,
      pass: false,
      dexUrl: row.dexUrl || `https://dexscreener.com/solana/${row.ca}`,
      earlyAction: row.action,
      earlyReason: row.reason,
    });
  }
  return coins;
}
function coinsView() {
  if (ui.coinsState !== 'ready' && ui.coinsState !== 'error') loadCoins();
  const note = `<p class="note">Signals are paper-tested ideas, not advice. You buy in your own pump.fun or fomo account. This app has no wallet and cannot place an order.</p>`;
  const alert = `<button type="button" id="coinAlert" class="switch ${ui.coinAlerts ? 'on' : ''}" aria-pressed="${!!ui.coinAlerts}">${ui.coinAlerts ? 'Alerts on' : 'Alerts off'}</button>`;
  if (ui.coinsState !== 'ready') {
    const bones = [0, 1, 2].map(() => '<div class="skel-card" aria-hidden="true"><div class="skel logo"></div><div class="skel-col"><div class="skel"></div><div class="skel short"></div><div class="skel wide"></div></div></div>').join('');
    return `<section class="card" aria-label="Coin signals">${note}<div class="row"><h2 style="margin:0">Coins</h2>${alert}</div>${ui.coinsState === 'error' ? `<p class="empty">The coin list did not load. ${esc(ui.coinsError || '')} Check the connection and try again. Nothing was ordered.</p><button type="button" class="btn" id="coinRetry">Retry</button>` : `<div aria-busy="true" aria-label="Loading coins">${bones}</div><p class="note">Reading mint accounts and holders.</p>`}</section>`;
  }
  const watch = watchSet();
  const filtered = (ui.coins || []).filter((c) => ui.coinFilter === 'watch' ? watch.has(c.ca) : ui.coinFilter === 'pass' ? c.pass : true);
  const cards = filtered.map((coin) => coinCard(coin, watch)).join('');
  const passed = (ui.coins || []).filter((c) => c.pass).length;
  const filters = `<div class="chips" role="group" aria-label="Coin filters"><button type="button" data-coinfilter="all" class="${ui.coinFilter === 'all' ? 'on' : ''}">All</button><button type="button" data-coinfilter="pass" class="${ui.coinFilter === 'pass' ? 'on' : ''}">Paper buys</button><button type="button" data-coinfilter="watch" class="${ui.coinFilter === 'watch' ? 'on' : ''}">Watching</button></div>`;
  const watchEmpty = ui.coinFilter === 'watch' && !filtered.length
    ? `<div class="card">${emptyArt('empty-coins.webp', 'A shield with a mint rim, for a watchlist that is still empty.', 'Nothing on your watchlist yet. Tap Watch on a coin. The list stays on this phone.')}</div>`
    : '';
  const coinEmpty = ui.coinFilter !== 'watch' && passed === 0
    ? `<div class="card">${emptyArt('empty-coins.webp', 'A shield with a mint rim, for coins that have not cleared the safety checks.', cards ? 'Nothing passed the safety checks yet.' : 'Nothing passed the safety checks yet. Pull down to try the next scan.')}</div>`
    : watchEmpty;
  const justOpened = !!(ui.coinOpen && ui.coinOpen !== ui.sheetFor);
  ui.sheetFor = ui.coinOpen || null;
  const sheet = ui.coinOpen ? coinSheet(ui.coins.find((c) => c.ca === ui.coinOpen), justOpened) : '';
  const books = memeBooks(ui.memeJournal || []);
  const gate = books.gate;
  const age = ui.coinsAt ? `Prices checked ${Math.max(0, Math.round((Date.now() - ui.coinsAt) / 60000))}m ago.` : '';
  const freshRow = `<div class="fresh-row">${freshHtml(ui.coinWatch?.updatedAt, { liveMs: 6 * 60e3, staleMs: 20 * 60e3 }, 'Coins to watch, written by the runner')}${ui.livePxAt ? freshHtml(ui.livePxAt, { liveMs: 60e3, staleMs: 5 * 60e3 }, 'Prices from DexScreener in this browser') : ''}</div>`;
  return `<section aria-label="Coin signals">${freshRow}${coinWatchHtml(ui.coinWatch)}${foldWrap('coins-all', 'All scanned coins', 'paper buys, safety checks, your watchlist', `${note}<div class="card"><div class="row"><h2 style="margin:0">Coins</h2>${alert}</div>${filters}<p class="note">Paper meme book: n ${gate.n}, net ${money(books.net, true)} after the 1.25% fee and 1% slippage each side. Shadow and early logs are separate: n ${books.shadowN}, net ${money(books.shadowNet, true)} after fees, and they are not in that total. ${gate.graduated ? 'Gate cleared. Live execution stays off.' : 'Not ready for real money. The edge gate still needs 3 days of 20+ trades.'}</p>${watchStatus()}<p class="note">${esc(age)} The paper chain writes this list. pump.fun's API did not answer here. Prices are DexScreener. Mint and freeze come from the mint account. Top 10 holders come from the largest token accounts, and the pool vault is left out when that account is owned by the pair. Dev wallet share is unknown and does not block. A missed lookup fails that check.</p></div>${coinEmpty}${filtered.length || ui.coinFilter === 'watch' ? '' : ''}${cards}`)}${sheet}</section>`;
}
function coinLinks(ca, dexUrl) {
  const item = (href, icon, label) => `<a class="btn coin-link" href="${esc(href)}" target="_blank" rel="noopener"><img src="${icon}" alt="" width="18" height="18">${label}</a>`;
  return `<div class="linkrow">${item(`https://pump.fun/coin/${ca}`, 'icons/pump.svg', 'Pump.fun')}${item(`https://fomo.family/tokens/solana/${ca}`, 'icons/fomo.svg', 'FOMO')}${item(dexUrl || `https://dexscreener.com/solana/${ca}`, 'icons/dex.svg', 'DexScreener')}${item(`https://solscan.io/token/${ca}`, 'icons/solscan.svg', 'Solscan')}</div>`;
}
function coinLogo(coin) {
  const initials = esc(String(coin.symbol || '?').replace(/[^a-z0-9]/gi, '').slice(0, 2).toUpperCase() || '?');
  const hue = [...String(coin.ca || '')].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % 360;
  if (!coin.imageUrl) return `<span class="logo fallback" style="--h:${hue}" aria-hidden="true">${initials}</span>`;
  return `<img class="logo" alt="" loading="lazy" data-initials="${initials}" data-h="${hue}" src="${esc(coin.imageUrl)}">`;
}
function caChip(ca) {
  const short = ca.length > 12 ? `${ca.slice(0, 4)}…${ca.slice(-4)}` : ca;
  return `<button type="button" class="ca-chip" data-expand-ca aria-expanded="false" aria-label="Contract address, tap to expand"><span class="ca-short">${esc(short)}</span><span class="ca-full">${esc(ca)}</span></button><button type="button" class="btn pri" data-copy="${esc(ca)}">Copy</button>`;
}
function coinCard(coin, watch = watchSet()) {
  const on = watch.has(coin.ca);
  const early = coin.earlyAction ? `<p class="note">${esc(coin.earlyAction)} · ${esc(coin.earlyReason || '')}</p>` : '';
  return `<article class="card coin"><button type="button" class="coin-open" data-open-coin="${esc(coin.ca)}">${coinLogo(coin)}<span class="coin-id"><b>${esc(coin.name)}</b><small>$${esc(coin.symbol)}</small></span><span class="tag ${coin.pass ? 'normal' : 'off'}">${coin.pass ? 'paper buy' : 'no buy'}</span></button><div class="row">${caChip(coin.ca)}<button type="button" class="btn" data-watch="${esc(coin.ca)}" aria-pressed="${on}">${on ? 'Watching' : 'Watch'}</button></div>${coinLinks(coin.ca, coin.dexUrl)}${early}</article>`;
}
function coinSheet(coin, animate) {
  if (!coin) return '';
  const why = (coin.reasons || []).map((r) => `<li><span class="tag ${r.ok === true ? 'normal' : r.ok === false ? 'off' : ''}">${r.ok === true ? 'pass' : r.ok === false ? 'fail' : 'unknown'}</span> ${esc(r.name)} · ${esc(r.detail)}</li>`).join('');
  const paper = (ui.memeOpen || []).find((row) => row.ca === coin.ca) || [...(ui.memeJournal || [])].reverse().find((row) => row.ca === coin.ca);
  const paperLine = !paper ? 'No paper trade on this coin yet.' : paper.pnl == null ? `Paper open · $${paper.sizeUsd || 2}` : `Paper ${paper.exit || 'open'} · ${money(paper.pnl, true)} after fees`;
  const age = coin.ageMin == null ? 'age unknown' : `${Math.round(coin.ageMin)} min old`;
  const liq = coin.liq == null ? 'liquidity unknown' : `liquidity $${Math.round(Number(coin.liq)).toLocaleString('en-US')}`;
  const vol = coin.vol == null ? 'volume unknown' : `24h volume $${Math.round(Number(coin.vol)).toLocaleString('en-US')}`;
  return `<div class="sheet${animate ? ' in' : ''}" role="dialog" aria-label="${esc(coin.name)}"><div class="card">${coinLogo(coin)}<h2>${esc(coin.name)} · $${esc(coin.symbol)}</h2><div class="row">${caChip(coin.ca)}</div>${coinLinks(coin.ca, coin.dexUrl)}<p class="note">${esc(liq)} · ${esc(vol)} · ${esc(age)} · price ${coin.priceUsd ? countSpan(Number(coin.priceUsd), false, 'px-' + coin.ca, coin.priceUsd) : 'unknown'}</p><p class="note">${paperLine}</p><ul class="feed">${why}</ul><button type="button" class="btn wide" data-close-sheet>Close</button></div></div>`;
}
function shotNote() {
  if (!ui.shotLock) return '';
  return '<p class="note shot-note">Screenshot data on this load. Not a live quote. Paper only.</p>';
}
function flame(n) { return n > 0 ? '<i class="flame" aria-hidden="true"></i>' : ''; }
function ringHtml(close, primary) {
  return `<div class="ring" data-ring ${primary ? 'data-primary="1"' : ''} data-close="${esc(close)}" data-span="900" role="timer"><svg viewBox="0 0 36 36" aria-hidden="true"><circle class="ring-track" cx="18" cy="18" r="15.5"></circle><circle class="ring-val" cx="18" cy="18" r="15.5"></circle></svg><span class="ring-num">–:––</span></div>`;
}
function quoteBox(st) {
  const board = st?.kalshiBoard;
  const busy = ui.kalshiBusy ? '<p class="note">Checking for a newer snapshot.</p>' : '';
  const retry = `<button type="button" class="btn" id="quoteRetry">${ui.kalshiBusy ? 'Checking…' : 'Retry'}</button>`;
  if (!board?.markets) {
    return `<div id="quoteBox" class="quote-box is-stale" role="status"><p class="quote-clock">No snapshot yet</p><p>The Kalshi file has not loaded. The desk will try again. You can retry now. Nothing here places an order.</p>${st?.quoteError ? `<p>${esc(st.quoteError)}</p>` : ''}${busy}${retry}</div>`;
  }
  const age = quoteAge(board.fetchedAt, Date.now());
  const clock = age.ms == null ? 'Updated time unknown' : `Updated ${age.label} ago`;
  return `<div id="quoteBox" class="quote-box ${age.stale ? 'is-stale' : 'is-fresh'}" role="status"><div class="row"><p id="quoteClock" class="quote-clock">${esc(clock)}</p>${retry}</div><p class="when-stale note">Too old for a live window. The file reloads on its own. You can retry. No order is sent.</p><p class="when-fresh note">Inside 15 minutes.</p>${st?.quoteError ? `<p>${esc(st.quoteError)}</p>` : ''}${busy}</div>`;
}
function paintRings(now = Date.now()) {
  const circ = 2 * Math.PI * 15.5;
  document.querySelectorAll('[data-ring]').forEach((el) => {
    const close = Date.parse(el.dataset.close);
    const span = Number(el.dataset.span) || 900;
    const left = Number.isFinite(close) ? Math.max(0, Math.round((close - now) / 1000)) : 0;
    const frac = Math.max(0, Math.min(1, left / span));
    const val = el.querySelector('.ring-val');
    if (val) {
      val.style.strokeDasharray = String(circ);
      val.style.strokeDashoffset = String(circ * (1 - frac));
    }
    const num = el.querySelector('.ring-num');
    if (num) num.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
    const mins = Math.floor(left / 60);
    el.setAttribute('aria-label', left > 0 ? `${mins} minutes ${left % 60} seconds left in this 15-minute window` : 'This 15-minute window has locked');
  });
}
function paintQuoteClock() {
  const el = document.getElementById('quoteClock');
  const board = state?.kalshiBoard;
  if (!el || !board) return;
  const age = quoteAge(board.fetchedAt, Date.now());
  el.textContent = age.ms == null ? 'Updated time unknown' : `Updated ${age.label} ago`;
  const box = document.getElementById('quoteBox');
  if (box) {
    box.classList.toggle('is-stale', !!age.stale);
    box.classList.toggle('is-fresh', !age.stale);
  }
}
function moveTabIndicator() {
  const nav = document.querySelector('.tabs');
  const on = nav?.querySelector('button.on');
  const bar = nav?.querySelector('.tab-indicator');
  if (!bar) return;
  if (!on) { bar.style.width = '0px'; return; }
  if (isDesk(window.innerWidth)) {
    bar.style.width = '3px';
    bar.style.height = `${on.offsetHeight - 16}px`;
    bar.style.transform = `translate(0, ${on.offsetTop + 8}px)`;
    return;
  }
  bar.style.height = '';
  bar.style.width = `${on.offsetWidth}px`;
  bar.style.transform = `translateX(${on.offsetLeft}px)`;
  const left = on.offsetLeft - (nav.clientWidth - on.offsetWidth) / 2;
  nav.scrollTo({ left: Math.max(0, left), behavior: motionOn() ? 'smooth' : 'auto' });
}
function fillXp() {
  document.querySelectorAll('.xpbar i, .focus-bar i, .today-bar i').forEach((el) => {
    const w = el.dataset.w || '0%';
    if (!motionOn()) { el.style.width = w; return; }
    el.style.width = '0%';
    requestAnimationFrame(() => { if (el.isConnected) el.style.width = w; });
  });
}
function practicedToday(book, now = Date.now()) {
  const day = new Date(now).toISOString().slice(0, 10);
  return [...(book?.open || []), ...(book?.closed || [])].some((c) => new Date(c.calledAt || 0).toISOString().slice(0, 10) === day);
}
function reminderBanner() {
  if (localStorage.getItem('gd.remind') !== '1') return '';
  const day = new Date().toISOString().slice(0, 10);
  if ((localStorage.getItem('gd.remindSnooze') || '') === day) return '';
  if (practicedToday(loadTrainer())) return '';
  return `<div class="card remind" role="status"><p><b>Practice reminder.</b> No 15-minute paper call yet today. This stays in the app. It is not a phone notification and not advice.</p><div class="row"><button type="button" class="btn pri" id="remindOpen">Open trainer</button><button type="button" class="btn" id="remindSnooze">Not today</button></div></div>`;
}
function nextOpenMarket(st, now = Date.now()) {
  return openMarkets(st, now)[0] || null;
}
function openMarkets(st, now) {
  return (st.kalshiBoard?.markets || [])
    .filter((m) => m && m.result !== 'yes' && m.result !== 'no' && Date.parse(m.closeTime) > now)
    .sort((a, b) => Date.parse(a.closeTime) - Date.parse(b.closeTime));
}
function marketYesText(market) {
  const bid = Number(market.yesBid);
  const ask = Number(market.yesAsk);
  if (bid > 0 && bid < 1 && ask > 0 && ask < 1 && bid <= ask) return ((bid + ask) / 2).toFixed(2);
  if (ask > 0 && ask < 1) return ask.toFixed(2);
  return 'not in the quote';
}
function callPanel(st, book, age, now) {
  const markets = openMarkets(st, now);
  const waiting = (book.open || []).map((c) => {
    const left = Date.parse(c.closeTime) - now;
    return `<li class="slot"><div class="row"><b>${esc(c.title || c.ticker)}</b><span class="note">${esc(String(c.side).toUpperCase())} ${esc(c.confidence)}%</span></div><p class="note">${left > 0 ? 'Open. Waiting for the result.' : 'Locked. Waiting for the snapshot to publish a result.'} Size stays $${TRAINER_STAKE}.</p></li>`;
  }).join('');
  const waitList = `<h2>Waiting</h2><ul class="feed">${waiting || '<li><span class="empty">No open practice call.</span></li>'}</ul>`;
  if (age.stale || !markets.length) {
    const extra = age.stale ? '' : '<p class="empty">No 15-minute window is still open in this snapshot. Settled calls stay on Lesson and Progress.</p>';
    const shown = markets[0];
    const fee = shown
      ? feeBreakEvenTable({ yesAsk: shown.yesAsk, noAsk: shown.noAsk, captionId: 'fee-cap-call', context: 'This snapshot is stale, so this is not a live call. The rate below is the fee math for that ask.' })
      : feeBreakEvenTable(null);
    return `${quoteBox(st)}${extra}${fee}${waitList}`;
  }
  if (!markets.some((m) => m.ticker === ui.trainTicker)) ui.trainTicker = markets[0].ticker;
  const market = markets.find((m) => m.ticker === ui.trainTicker) || markets[0];
  const ideas = arenaIdeas(market, now, st.spots || {}, st.arenaQuotes || {});
  const botLine = ideas.length ? ideas.map((b) => `${b.rule} ${String(b.side).toUpperCase()}`).join(', ') : 'No paper bot setup on this quote.';
  const feeCard = feeBreakEvenTable({ yesAsk: market.yesAsk, noAsk: market.noAsk, captionId: 'fee-cap-call', looking: ui.trainSide, context: 'This window.' });
  const left = Math.max(0, Math.round((Date.parse(market.closeTime) - now) / 1000));
  const late = left < 60 ? '<p class="note">Under a minute left. The fee still applies. Size stays $2.</p>' : '';
  const options = markets.map((m) => `<option value="${esc(m.ticker)}" ${m.ticker === market.ticker ? 'selected' : ''}>${esc(m.series || m.ticker)} · ${esc(m.title || '')}</option>`).join('');
  return `${quoteBox(st)}<div class="ring-row">${ringHtml(market.closeTime, true)}<div><p class="lvl">${esc(market.series || '15m')}</p><p class="note">${esc(market.title || '')}</p></div></div><label class="stack">Window<select id="trainMarket">${options}</select></label><p class="note">Bots on this quote: ${esc(botLine)}. Quote YES ${esc(marketYesText(market))}.</p>${feeCard}${late}<form data-train-form="${esc(market.ticker)}"><div class="yesno"><button type="button" class="btn" data-side="yes" aria-pressed="${ui.trainSide === 'yes'}">YES</button><button type="button" class="btn" data-side="no" aria-pressed="${ui.trainSide === 'no'}">NO</button></div><label class="f">Confidence %<input name="confidence" type="number" inputmode="numeric" min="51" max="99" step="1" required value="${esc(ui.trainConf || '60')}"></label><button class="btn pri wide" type="submit">Record paper call</button></form><p class="note">A whole number from 51 to 99. Under 50 means pick the other side. One call per window.</p>${waitList}`;
}
function lessonPanel(book) {
  const rows = [...(book.closed || [])].sort((a, b) => (b.settledAt || 0) - (a.settledAt || 0));
  if (!rows.length) return '<p class="empty">No settled practice call yet. Record one on Call. The lesson uses the snapshot, the strike, and the spot estimate. It does not invent a reason.</p>';
  const row = rows.find((r) => r.id === ui.lessonId) || rows[0];
  ui.lessonId = row.id;
  const picks = rows.slice(0, 8).map((r) => `<option value="${esc(r.id)}" ${r.id === row.id ? 'selected' : ''}>${esc(r.series || r.ticker)} · ${r.won ? 'hit' : 'miss'}</option>`).join('');
  const bots = row.bots?.length ? row.bots.map((b) => `${b.rule} ${String(b.side).toUpperCase()}`).join(', ') : 'No setup fired';
  const quote = row.marketYes == null ? 'No YES price' : `YES ${Number(row.marketYes).toFixed(2)}`;
  return `<label class="stack">Settled call<select id="lessonPick">${picks}</select></label><article class="card" id="lessonCard"><p class="${row.won ? 'g' : 'r'}">${row.won ? 'Hit' : 'Miss'}</p><ul class="compare"><li><b>You</b><span>${esc(String(row.side || '').toUpperCase())} ${esc(row.confidence)}%</span></li><li><b>Bots</b><span>${esc(bots)}</span></li><li><b>Quote</b><span>${esc(quote)}</span></li></ul><p>${countSpan(row.pnl, true, 'train-' + row.id)} after fees</p>${feeAskNote(row.ask, row.side)}<p class="note">${esc(lessonText(row))}</p><button type="button" class="btn wide" data-share="${esc(row.id)}">Save result card</button></article>`;
}
function bucketChart(buckets) {
  const w = 320;
  const h = 120;
  const gap = 10;
  const bw = (w - gap * (buckets.length + 1)) / Math.max(1, buckets.length);
  const inner = h - 28;
  const marks = buckets.map((b, i) => {
    const x = gap + i * (bw + gap);
    const rh = b.rate == null ? 0 : b.rate * inner;
    const eh = b.expected * inner;
    return `<rect x="${x.toFixed(1)}" y="${(h - 16 - rh).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(0, rh).toFixed(1)}" rx="3" fill="#3DFF9A"></rect><line x1="${x.toFixed(1)}" x2="${(x + bw).toFixed(1)}" y1="${(h - 16 - eh).toFixed(1)}" y2="${(h - 16 - eh).toFixed(1)}" stroke="#FFD56A" stroke-width="2"></line>`;
  }).join('');
  return `<svg class="cal" viewBox="0 0 ${w} ${h}" aria-hidden="true">${marks}</svg>`;
}
function progressPanel(stats) {
  const ready = stats.ready;
  const pct = ((stats.xp % 50) / 50) * 100;
  const days = ready.windows.map((w) => {
    const flag = w.n < 20 ? 'needs 20 calls' : (w.mean > 0 && w.lo > 0 ? 'clears' : 'does not clear');
    return `<li>${esc(w.key)} · n ${w.n} · mean ${w.mean == null ? '—' : money(w.mean, true)} · 90% low ${w.lo == null ? '—' : money(w.lo, true)} · ${flag}</li>`;
  }).join('');
  const buckets = stats.buckets.map((b) => `<tr><td>${b.lo}–${b.hi}%</td><td>${b.n}</td><td>${b.n ? Math.round(b.rate * 100) + '%' : '—'}</td><td>${Math.round(b.expected * 100)}%</td></tr>`).join('');
  const hit = stats.hitRate == null ? '—' : `${Math.round(stats.hitRate * 100)}%`;
  return `<div class="grid"><div class="stat"><small>Calls</small><b>${stats.calls}</b><span class="note">${stats.open} open</span></div><div class="stat"><small>Hit rate</small><b>${hit}</b><span class="note">${stats.settled ? `${stats.hits} of ${stats.settled}` : 'no settles'}</span></div><div class="stat"><small>After fees</small><b>${countSpan(stats.pnl, true, 'train-net')}</b></div></div><p class="note">Fees inside that result ${money(stats.fees)}. ${esc(brierVerdict(stats.brier, stats.marketBrier, stats.settled))}</p><p class="lvl">${flame(stats.streak)}${stats.streak} hit streak</p><span class="xpbar" role="progressbar" aria-valuemin="0" aria-valuemax="50" aria-valuenow="${stats.xp % 50}" aria-label="Practice XP toward the next level"><i data-w="${pct}%"></i></span><p class="note">Level ${stats.level} · ${stats.xp} XP. XP is for showing up. A win does not raise the $2 chip.</p><h2>When you're good enough</h2><p class="note">${esc(ready.text)}</p><ul class="ready-list">${days || '<li>No settled day yet.</li>'}</ul><h2>Calibration</h2>${bucketChart(stats.buckets)}<table><caption class="note">Green bars are how often that band was right. Gold ticks are the confidence you claimed. Paper practice, not a promise.</caption><tr><th>Confidence</th><th>n</th><th>Hit</th><th>Claimed</th></tr>${buckets}</table>`;
}
function trainerView(st) {
  const now = Date.now();
  const book = loadTrainer();
  const stats = trainerStats(book);
  const age = st.kalshiBoard ? quoteAge(st.kalshiBoard.fetchedAt, now) : { stale: true };
  const tips = `<details class="fold tips"><summary>Quick tips</summary><div class="fold-body">${trainerTips().map((t) => `<h2>${esc(t.title)}</h2><p class="note">${esc(t.body)}</p>`).join('')}</div></details>`;
  const seg = ['call', 'lesson', 'progress'].map((k) => `<button type="button" data-train="${k}" class="${ui.train === k ? 'on' : ''}" aria-current="${ui.train === k ? 'true' : 'false'}">${k[0].toUpperCase()}${k.slice(1)}</button>`).join('');
  const head = `<section class="card arcade" aria-label="15 minute trainer"><div class="row"><h2 style="margin:0">15-Min Trainer</h2><span class="tag explore">PAPER · not advice</span></div>${shotNote()}<p class="note">Your own YES or NO call, before the window locks. Scored after the real taker fee. The chip stays $${TRAINER_STAKE}. This does not place an order and it does not change the bots.</p><div class="seg">${seg}</div>${tips}`;
  if (!st.kalshiBoard) return `${head}<div class="skel" aria-busy="true" aria-label="Loading the 15-minute board"></div><p class="note">Loading the snapshot.</p></section>`;
  const body = ui.train === 'lesson' ? lessonPanel(book) : ui.train === 'progress' ? progressPanel(stats) : callPanel(st, book, age, now);
  return `${head}${body}</section>`;
}
function setPtr(mode) {
  const el = document.getElementById('ptr');
  if (!el) return;
  const text = document.getElementById('ptrText');
  if (mode === 'off') { el.hidden = true; el.classList.remove('busy'); return; }
  el.hidden = false;
  el.classList.toggle('busy', mode === 'busy');
  if (text) text.textContent = mode === 'busy' ? 'Refreshing quotes' : mode === 'ready' ? 'Release to refresh' : 'Pull to refresh';
}
async function downloadCallCard(row) {
  const c = document.createElement('canvas');
  c.width = 1080;
  c.height = 1350;
  const g = c.getContext('2d');
  g.fillStyle = '#07090C';
  g.fillRect(0, 0, 1080, 1350);
  g.fillStyle = '#3DFF9A';
  g.fillRect(0, 0, 1080, 18);
  g.fillStyle = '#FFD56A';
  g.font = '700 40px sans-serif';
  g.fillText('QUESTPENNY', 72, 150);
  g.font = '700 28px sans-serif';
  g.fillText('PAPER PRACTICE · NOT ADVICE', 72, 200);
  g.fillStyle = '#F4F7FB';
  g.font = '800 48px sans-serif';
  let title = String(row.title || row.ticker || 'Call');
  while (g.measureText(title).width > 936 && title.length > 8) title = title.slice(0, -2);
  g.fillText(title, 72, 310);
  g.font = '800 64px sans-serif';
  g.fillStyle = row.won ? '#3DFF9A' : '#ff6b7d';
  g.fillText(row.won ? 'HIT' : 'MISS', 72, 410);
  g.fillStyle = '#F4F7FB';
  g.font = '600 34px sans-serif';
  const pnl = row.pnl >= 0 ? `+$${Number(row.pnl).toFixed(2)}` : `−$${Math.abs(row.pnl).toFixed(2)}`;
  const lines = [
    `You called ${String(row.side || '').toUpperCase()} at ${row.confidence}%`,
    `After fees ${pnl} · fee $${Number(row.fees || 0).toFixed(2)}`,
    `Your Brier ${row.brier == null ? '—' : Number(row.brier).toFixed(3)}`,
    `Quote Brier ${row.marketBrier == null ? '—' : Number(row.marketBrier).toFixed(3)}`,
    'The next chip is still $2.',
    'No wallet. No order. Not a promise.',
  ];
  lines.forEach((line, i) => g.fillText(line, 72, 510 + i * 70));
  const blob = await new Promise((res) => c.toBlob(res, 'image/png'));
  if (!blob) return toast({ text: 'Could not draw the card.' });
  const file = new File([blob], 'grok-desk-paper-call.png', { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Questpenny paper call', text: 'Paper practice. Not advice.' }); return; }
    catch { /* download instead */ }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast({ text: 'Saved a paper result card on this phone.' });
}
function syncNav() {
  const top = groupOf(knownTab(ui.tab) ? ui.tab : 'hub');
  document.querySelectorAll('nav.tabs button[data-tab]').forEach((x) => { const on = x.dataset.tab === top; x.classList.toggle('on', on); if (on) x.setAttribute('aria-current', 'page'); else x.removeAttribute('aria-current'); });
}
function render() {
  syncNav();
  if (!state) return;
  const v = $('#view');
  const tabChanged = ui.paintedTab !== ui.tab;
  if (!ui.folds) ui.folds = new Set();
  v.querySelectorAll('details[data-fold]').forEach((d) => { if (d.open) ui.folds.add(d.dataset.fold); else ui.folds.delete(d.dataset.fold); });
  if (!knownTab(ui.tab)) ui.tab = 'hub';
  const grp = groupOf(ui.tab);
  if (grp === 'desk') ui.deskLast = ui.tab;
  v.innerHTML = grp === 'hub' ? hubView() : grp === 'save' ? saveView() : grp === 'earn' ? earnView() : grp === 'grow' ? growView() : ui.tab === 'break' ? breakView() : ui.tab === 'learn' ? learnView() : grp === 'me' ? (ui.tab === 'trust' ? trustView() : ui.tab === 'status' ? statusView() : meView(state)) : ui.tab === 'office' ? officeView() : ui.tab === 'ladder' ? ladderView() : ui.tab === 'coach' ? coachView() : deskSwitchHtml() + (ui.tab === 'bets' ? betsView() : ui.tab === 'more' ? moreView() : ui.tab === 'home' ? home(state) : ui.tab === 'arena' ? chartCard('spot:btc') + arenaView(state) : ui.tab === 'coins' ? coinsView() : ui.tab === 'score' ? `${scoreTop()}${foldWrap('score-detail', 'Full scoreboard', 'fees, gate table, research, phone arena', scoreView(state))}` : ui.tab === 'brain' ? `${botsTop()}${foldWrap('brain-detail', 'Lessons and research', 'what each bot learned, model vs market, upgrades', brainView())}` : ui.tab === 'predict' ? predictView(state) : ui.tab === 'train' ? trainerView(state) : ui.tab === 'calendar' ? calendarView() : ui.tab === 'agents' ? agents(state) : ui.tab === 'activity' ? activity(state) : moreView());
  if (tabChanged) {
    ui.paintedTab = ui.tab;
    if (ui.didPaint) {
      v.classList.add('enter');
      clearTimeout(ui.enterTimer);
      ui.enterTimer = setTimeout(() => v.classList.remove('enter'), 560);
    }
  }
  ui.didPaint = true;
  v.dataset.tab = ui.tab;
  v.querySelectorAll('details[data-fold]').forEach((d) => {
    if (ui.folds.has(d.dataset.fold)) d.open = true;
    d.addEventListener('toggle', () => {
      if (d.open) ui.folds.add(d.dataset.fold); else ui.folds.delete(d.dataset.fold);
      if (d.open && ui.tab === 'home') { const c = $('#chart'); if (c && d.contains(c)) drawChart(c, state); const a = $('#allocChart'); if (a && d.contains(a)) drawAlloc(a); }
    });
  });
  const badge = $('#modeBadge');
  if (badge && state.mode !== 'replay') badge.className = 'badge paper' + (state.running ? ' live' : '');
  paintTicker(state);
  if (ui.tab === 'home') { drawChart($('#chart'), state); drawAlloc($('#allocChart')); updateTimer(); }
  const navTab = grp;
  document.querySelectorAll('.tabs button[data-tab]').forEach((b) => {
    const on = b.dataset.tab === navTab;
    b.classList.toggle('on', on);
    b.setAttribute('aria-current', on ? 'page' : 'false');
  });
  bind();
}

// Bottom sheet: one native <dialog> outside #view, so a re-render of the tab
// never tears it down. Esc, the back gesture (closedby) and a backdrop tap
// close it; dragging the grab handle down past 90px closes it too.
function bindCopy(root) {
  root.querySelectorAll('[data-copy]').forEach((b) => (b.onclick = async (e) => {
    e.stopPropagation();
    const ca = b.dataset.copy;
    const label = b.dataset.label || (b.dataset.label = b.textContent);
    let copied = false;
    try { await navigator.clipboard.writeText(ca); copied = true; } catch { copied = false; }
    haptic(12);
    if (!copied) {
      const chip = b.parentElement?.querySelector('[data-expand-ca]');
      if (chip) chip.setAttribute('aria-expanded', 'true');
      toast({ text: 'Copy did not stick. The full address is on the card.' });
      return;
    }
    b.classList.add('is-copied');
    b.textContent = 'Copied';
    toast({ kind: 'copy' });
    setTimeout(() => { if (b.isConnected) { b.textContent = label; b.classList.remove('is-copied'); } }, 1200);
  }));
  root.querySelectorAll('[data-expand-ca]').forEach((b) => (b.onclick = (e) => {
    e.stopPropagation();
    const open = b.getAttribute('aria-expanded') === 'true';
    b.setAttribute('aria-expanded', open ? 'false' : 'true');
  }));
}
function sheetDecayRaw() {
  const fresh = freshDecay(ui.lessons, ui.today);
  return fresh && fresh.length ? fresh : (ui.today?.decay || []);
}
function sheetDecay() {
  return decayView(sheetDecayRaw());
}
function openSheet(html, key) {
  const d = $('#sheet');
  if (!d || !html) return;
  $('#sheetBody').innerHTML = html;
  if (key !== 'controls') d.classList.remove('is-ctl');
  d.dataset.mode = sheetMode(window.innerWidth);
  ui.sheetKey = key;
  d.classList.remove('closing');
  d.style.removeProperty('--drag');
  if (!d.open) { if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', ''); }
  $('#sheetBody').scrollTop = 0;
  haptic(8);
  bindCopy($('#sheetBody'));
  $('#sheetBody').querySelectorAll('[data-share]').forEach((b) => (b.onclick = () => shareCard(b.dataset.share, b.dataset.id, b)));
  $('#sheetBody').querySelectorAll('img.logo').forEach((img) => { img.onerror = () => img.replaceWith(Object.assign(document.createElement('span'), { className: 'logo fallback', textContent: img.dataset.initials || '?' })); });
}
function closeSheet() {
  const d = $('#sheet');
  if (!d || !d.open || d.classList.contains('closing')) return;
  d.classList.add('closing');
  setTimeout(() => { d.classList.remove('closing', 'is-ctl'); d.style.removeProperty('--drag'); if (d.open) d.close(); ui.sheetKey = null; }, motionOn() ? 220 : 0);
}
// Share card: a 1080x1350 PNG drawn on a canvas from real fields only, with
// a paper label baked in. Web Share with the file when the phone allows it,
// otherwise a download.
function shareBtn(kind, id) {
  return `<button type="button" class="btn share-btn" data-share="${kind}" data-id="${esc(id)}"><span aria-hidden="true">↗</span> Share card</button>`;
}
const loadImg = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
function wrapText(ctx, text, maxW) {
  const words = String(text).split(/\s+/); const out = []; let line = '';
  for (const w of words) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; }
  if (line) out.push(line);
  return out;
}
async function drawShareCard(m) {
  const W = 1080, H = 1350, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d');
  const [bg, icon] = await Promise.all([loadImg('splash/splash.webp'), loadImg('icons/icon-192.png')]);
  x.fillStyle = '#07090C'; x.fillRect(0, 0, W, H);
  if (bg) { x.globalAlpha = 0.55; x.drawImage(bg, 0, -260, W, W * 1920 / 1080); x.globalAlpha = 1; }
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#07090C00'); g.addColorStop(0.55, '#07090Ccc'); g.addColorStop(1, '#07090C'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  const sans = '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif', mono = 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace';
  // badge
  x.font = `800 30px ${mono}`; const bw = x.measureText(m.badge).width + 56;
  x.fillStyle = '#ffd56a22'; x.strokeStyle = '#ffd56a'; x.lineWidth = 3; x.beginPath(); x.roundRect(72, 96, bw, 64, 32); x.fill(); x.stroke();
  x.fillStyle = '#ffd56a'; x.fillText(m.badge, 100, 139);
  // title
  x.fillStyle = m.accent; x.font = `700 34px ${mono}`; x.fillText(m.kicker.toUpperCase(), 72, 270);
  x.fillStyle = '#ffffff'; x.font = `850 76px ${sans}`;
  wrapText(x, m.title, W - 144).slice(0, 2).forEach((l, i) => x.fillText(l, 72, 360 + i * 86));
  // big number
  const tone = m.bigTone === 'up' ? '#3dff9a' : m.bigTone === 'dn' ? '#ff6b7d' : '#f4f7fb';
  x.fillStyle = tone; x.font = `900 168px ${sans}`; x.shadowColor = tone; x.shadowBlur = 40; x.fillText(m.big, 64, 620); x.shadowBlur = 0;
  x.fillStyle = '#8c99a8'; x.font = `600 34px ${mono}`; x.fillText(m.bigLabel, 72, 676);
  // chart
  const pts = m.sparkCum ? [0, ...m.spark] : m.spark;
  if (pts.length >= 2) {
    const top = 730, h = 300, min = Math.min(...pts), max = Math.max(...pts), span = max - min || 1;
    const px = (i) => 72 + (i / (pts.length - 1)) * (W - 144), py = (v) => top + h - ((v - min) / span) * h;
    const up = pts[pts.length - 1] >= pts[0]; const lc = up ? '#3dff9a' : '#ff6b7d';
    x.beginPath(); pts.forEach((v, i) => (i ? x.lineTo(px(i), py(v)) : x.moveTo(px(i), py(v))));
    x.lineTo(px(pts.length - 1), top + h); x.lineTo(px(0), top + h); x.closePath();
    const ag = x.createLinearGradient(0, top, 0, top + h); ag.addColorStop(0, lc + '55'); ag.addColorStop(1, lc + '00'); x.fillStyle = ag; x.fill();
    x.beginPath(); pts.forEach((v, i) => (i ? x.lineTo(px(i), py(v)) : x.moveTo(px(i), py(v))));
    x.strokeStyle = lc; x.lineWidth = 7; x.lineJoin = 'round'; x.shadowColor = lc; x.shadowBlur = 24; x.stroke(); x.shadowBlur = 0;
    if (m.sparkLabel) { x.fillStyle = '#6c7a8a'; x.font = `600 26px ${mono}`; x.fillText(m.sparkLabel, 72, top + h + 40); }
  }
  // lines
  x.fillStyle = '#dfe6ef'; x.font = `600 36px ${sans}`;
  let y = 1130; for (const l of m.lines) for (const w of wrapText(x, l, W - 144).slice(0, 2)) { x.fillText(w, 72, y); y += 48; }
  // footer
  x.fillStyle = '#ffffff14'; x.fillRect(72, H - 150, W - 144, 2);
  if (icon) x.drawImage(icon, 72, H - 124, 72, 72);
  x.fillStyle = '#ffffff'; x.font = `850 40px ${sans}`; x.fillText('Questpenny', 164, H - 80);
  x.fillStyle = '#7d8a99'; x.font = `600 26px ${mono}`; x.fillText(SHARE_URL, 164, H - 44);
  return new Promise((ok) => c.toBlob(ok, 'image/png'));
}
async function shareCard(kind, id, btn) {
  const src = kind === 'bot' ? sheetDecayRaw().find((s) => s && s.id === id) : (ui.coinWatch?.picks || []).find((p) => p?.ca === id);
  const m = shareModel(kind, src);
  if (!m) { toast({ text: 'Nothing real to share yet.' }); return; }
  haptic(10);
  if (btn) btn.disabled = true;
  try {
    const blob = await drawShareCard(m);
    const name = `questpenny-${kind}-${String(kind === 'bot' ? id : src.symbol).replace(/[^a-z0-9-]/gi, '')}.png`;
    const file = new File([blob], name, { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: 'Questpenny · paper trading', text: `${m.title} on Questpenny (paper trading, not real money)` }).catch(() => {});
    } else {
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      toast({ text: 'Saved the share card.' });
    }
  } finally { if (btn) btn.disabled = false; }
}
function openBotSheet(id) {
  const s = sheetDecay().find((x) => x && x.id === id);
  if (s) { openSheet(botSheetHtml(s, { focus: ui.focus, brain: ui.brainDoc }) + followBotBtn(id) + chartCard('bot:' + id) + shareBtn('bot', id) + (s.sim ? '<p class="sh-note">The share card shows the recorded $2 result, not the sim.</p>' : ''), 'bot:' + id); bindCharts($('#sheetBody')); bindFollow($('#sheetBody')); }
}
// Practice buy-in on a coin pick: the forward record of past picks
// (net after 1.25% each way and slippage) times the owner's practice amount.
function practiceHtml(p) {
  const stake = ui.bets.coinBuyIn?.[p.ca] ?? ui.bets.defaultBuyIn;
  const rec = ui.coinWatch?.record || {};
  const cell = (k, label) => { const r = rec[k]; if (!r || !r.n || !Number.isFinite(r.avgNet)) return ''; const v = r.avgNet * stake; return `<div class="sh-stat"><small>${label}</small><b class="${v > 0 ? 'is-up' : v < 0 ? 'is-dn' : ''}">${betMoney(v, true)}</b></div>`; };
  const cells = cell('m15', 'avg at 15m') + cell('h1', 'avg at 1h') + cell('h4', 'avg at 4h');
  return `<section class="cw-practice"><div class="row"><b>Practice buy-in ${betMoney(stake)}</b>${PAPER}</div><p class="note">What past picks averaged at this amount, after 1.25% each way and slippage. A practice number, not advice. You buy coins yourself.</p>${cells ? `<div class="sh-stats cw-prac-grid">${cells}</div>` : '<p class="note">No forward marks yet.</p>'}<button type="button" class="btn" data-ctl-coin>Change practice buy-in</button></section>`;
}
function openPickSheet(ca) {
  const picks = (ui.coinWatch?.picks || []).filter((p) => p?.ca);
  const i = picks.findIndex((p) => p.ca === ca);
  if (i >= 0) { openSheet(pickSheetHtml(picks[i], i + 1) + followCoinBtn(ca, picks[i].symbol) + chartCard('coin:' + ca) + practiceHtml(picks[i]) + shareBtn('pick', ca), 'pick:' + ca); bindCharts($('#sheetBody')); bindFollow($('#sheetBody')); }
  const set = $('#sheetBody [data-ctl-coin]');
  if (set) set.onclick = () => openControls();
}
// ---- Charts: Detailed switch, ranges, crosshair, expand ------------------
function chartPrefs() {
  if (!ui.chartPrefs) { try { ui.chartPrefs = JSON.parse(localStorage.getItem('gd.charts') || '{}'); } catch { ui.chartPrefs = {}; } }
  return ui.chartPrefs;
}
const chartKind = (id) => String(id).split(':')[0];
function chartPref(id) {
  const p = chartPrefs()[chartKind(id)] || {};
  return { detailed: !!p.detailed, range: RANGE_KEYS.includes(p.range) ? p.range : '1d' };
}
function setChartPref(id, patch) {
  const all = chartPrefs();
  all[chartKind(id)] = { ...chartPref(id), ...patch };
  if (!DEMO) localStorage.setItem('gd.charts', JSON.stringify(all));
}
// Public candles, fetched in the browser (CORS open, no key).
const CANDLE_PLAN = {
  coin: { '1h': ['minute', 1, 60, 60e3], '1d': ['minute', 5, 288, 300e3], '1w': ['hour', 1, 168, 3600e3], all: ['day', 1, 180, 86400e3] },
  spot: { '1h': [60, 60e3], '1d': [300, 300e3], '1w': [3600, 3600e3], all: [86400, 86400e3] },
};
async function fetchJson(url, ms = 9000) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), ms);
  try { const r = await fetch(url, { signal: ctl.signal, headers: { accept: 'application/json' } }); if (!r.ok) throw new Error(String(r.status)); return await r.json(); } finally { clearTimeout(timer); }
}
async function pairFor(ca) {
  ui.pairs = ui.pairs || {};
  if (ui.pairs[ca]) return ui.pairs[ca];
  const body = await fetchJson(`https://api.dexscreener.com/latest/dex/tokens/${encodeURIComponent(ca)}`);
  const pair = (body.pairs || []).filter((p) => p.chainId === 'solana').sort((a, b) => (b.liquidity?.usd || 0) - (a.liquidity?.usd || 0))[0];
  if (!pair) throw new Error('no pair');
  ui.pairs[ca] = pair.pairAddress;
  return pair.pairAddress;
}
function loadCandles(id, range) {
  ui.candles = ui.candles || {};
  const key = `${id}|${range}`;
  const have = ui.candles[key];
  if (have && (have.state === 'loading' || Date.now() - have.at < 30e3)) return have;
  const kind = chartKind(id);
  ui.candles[key] = { state: 'loading', at: Date.now(), points: have?.points || null };
  const job = kind === 'coin' ? (async () => {
    const [tf, agg, limit] = CANDLE_PLAN.coin[range];
    const pool = await pairFor(id.slice(5));
    const body = await fetchJson(`https://api.geckoterminal.com/api/v2/networks/solana/pools/${pool}/ohlcv/${tf}?aggregate=${agg}&limit=${limit}&currency=usd`);
    return (body.data?.attributes?.ohlcv_list || []).map((c) => ({ t: c[0] * 1000, v: Number(c[4]) })).filter((p) => p.v > 0);
  })() : (async () => {
    const [g] = CANDLE_PLAN.spot[range];
    const body = await fetchJson(`https://api.exchange.coinbase.com/products/BTC-USD/candles?granularity=${g}`);
    const n = range === '1h' ? 60 : range === '1d' ? 288 : range === '1w' ? 168 : 300;
    return (Array.isArray(body) ? body : []).slice(0, n).map((c) => ({ t: c[0] * 1000, v: Number(c[4]) })).filter((p) => p.v > 0);
  })();
  job.then((points) => { ui.candles[key] = { state: 'ready', at: Date.now(), points: points.sort((a, b) => a.t - b.t) }; repaintChart(id); })
    .catch((e) => { ui.candles[key] = { state: 'error', at: Date.now(), points: have?.points || null, error: e.message }; repaintChart(id); });
  return ui.candles[key];
}
function chartModel(id) {
  const { detailed, range } = chartPref(id);
  const kind = chartKind(id);
  const now = Date.now();
  if (kind === 'bets' || kind === 'bot') {
    if (!ui.betsDoc) { loadBets(); return { state: 'loading', detailed, range }; }
    const f = ui.betsFilt || {};
    const bot = kind === 'bot' ? id.slice(4) : f.bot && f.bot !== 'all' ? f.bot : null;
    const vd = betsDocView();
    const sd = vd.simPending ? ui.betsDoc : vd;
    const s = pnlSeries(sd, { bot, range, now: Date.parse(ui.betsDoc.generatedAt) || now, counted: kind === 'bets' ? f.counted || 'all' : 'all' });
    const title = kind === 'bot' ? 'P&amp;L after fees' : `${bot ? esc(bot) : 'All bots'} · P&amp;L after fees`;
    const sub = `${s.resolution === 'line' ? 'every settled line' : 'hourly totals'} · ${sd.sim ? `<b class="simb">${esc(sd.sim.label)}</b> re-scaled lines` : 'recorded $2 lines'} · ${PAPER}`;
    return { state: 'ready', detailed, range, kind: 'pnl', points: s.points, gapMs: Infinity, title, sub, fresh: freshHtml(ui.betsDoc.generatedAt, { liveMs: 6 * 60e3, staleMs: 20 * 60e3 }, 'Runner snapshot') };
  }
  const c = loadCandles(id, range);
  const plan = kind === 'coin' ? CANDLE_PLAN.coin[range] : CANDLE_PLAN.spot[range];
  const step = kind === 'coin' ? plan[3] : plan[1];
  const title = kind === 'coin' ? 'Price, live candles' : 'BTC spot, live candles';
  const sub = kind === 'coin' ? `GeckoTerminal ${plan[1] > 1 ? plan[1] + ' ' : ''}${plan[0]} closes · gaps are minutes with no trades` : `Coinbase ${step / 60e3 >= 60 ? step / 3600e3 + 'h' : step / 60e3 + 'm'} closes`;
  const lastT = c.points?.length ? new Date(c.points[c.points.length - 1].t + step).toISOString() : null;
  return { state: c.points ? 'ready' : c.state === 'error' ? 'error' : 'loading', detailed, range, kind: 'price', points: c.points || [], gapMs: step * 3, title, sub, error: c.error, fresh: c.points ? freshHtml(lastT, { liveMs: Math.max(90e3, step * 2), staleMs: Math.max(15 * 60e3, step * 4) }, 'Last candle close') : '' };
}
function chartCard(id, size = null) {
  const m = chartModel(id);
  ui.chartW = ui.chartW || {};
  const W = size?.w || ui.chartW[chartKind(id)] || (m.detailed ? 720 : 640);
  const H = size?.h || (m.detailed ? 260 : 120);
  const pts = m.points ? (m.kind === 'pnl' ? m.points : inRange(m.points, m.range, Date.now() + 60e3)) : [];
  const marks = m.detailed && m.kind === 'price' && pts.length ? chartMarks(id, pts) : [];
  const body = m.state === 'error' && !pts.length ? `<div class="dchart-empty">Candles did not load (${esc(m.error || 'network')}). Try again in a minute.</div>` : chartSvg({ points: pts, kind: m.kind, gapMs: m.gapMs, w: Math.round(W), h: Math.round(H), label: String(m.title || '').replace(/&amp;/g, '&'), marks });
  return chartCardHtml({ id, title: m.title || '', sub: (m.sub || '') + (marks.length ? ' · ▲ entry ■ exit' : ''), detailed: m.detailed, range: m.range, body, state: m.state === 'loading' && !pts.length ? 'loading' : 'ready', fresh: m.fresh || '' });
}
function repaintChart(id) {
  document.querySelectorAll(`[data-chart-card="${CSS.escape(id)}"]`).forEach((el) => {
    const max = el.classList.contains('is-max');
    const body = el.querySelector('.dc-body');
    const size = max && body ? { w: body.clientWidth, h: Math.max(300, body.clientHeight) } : null;
    el.outerHTML = chartCard(id, size);
    const fresh = document.querySelector(`[data-chart-card="${CSS.escape(id)}"]`);
    if (fresh && max) fresh.classList.add('is-max');
  });
  bindCharts(document);
}
function bindCharts(root) {
  root.querySelectorAll('[data-detailed]').forEach((el) => (el.onchange = () => { setChartPref(el.dataset.detailed, { detailed: el.checked }); haptic(6); repaintChart(el.dataset.detailed); }));
  root.querySelectorAll('[data-range]').forEach((b) => (b.onclick = () => { setChartPref(b.dataset.chart, { range: b.dataset.range }); repaintChart(b.dataset.chart); }));
  root.querySelectorAll('[data-expand]').forEach((b) => (b.onclick = () => {
    const card = b.closest('.dcard');
    const on = !card.classList.contains('is-max');
    card.classList.toggle('is-max', on);
    const id = card.dataset.chartCard;
    if (on) requestAnimationFrame(() => repaintChart(id));
    else repaintChart(id);
  }));
  // Draw at the real pixel width so text and strokes are not stretched.
  root.querySelectorAll('.dcard:not(.is-max)').forEach((card) => {
    const body = card.querySelector('.dc-body');
    const svg = card.querySelector('svg.dchart');
    if (!body || !svg || !body.clientWidth) return;
    ui.chartW = ui.chartW || {};
    const id = card.dataset.chartCard;
    const w = body.clientWidth;
    if (Math.abs(svg.viewBox.baseVal.width - w) > 8 && ui.chartW[chartKind(id)] !== w) { ui.chartW[chartKind(id)] = w; requestAnimationFrame(() => repaintChart(id)); }
  });
  root.querySelectorAll('.dcard svg.dchart').forEach((svg) => {
    if (!svg.closest('.dcard.is-detailed') && !svg.closest('.dcard.is-max')) return;
    if (svg.dataset.bound) return;
    svg.dataset.bound = '1';
    svg.setAttribute('tabindex', '0');
    let pts = [];
    try { pts = JSON.parse(svg.dataset.points || '[]'); } catch { pts = []; }
    const vb = svg.viewBox.baseVal;
    const geo = { l: +svg.dataset.l, r: +svg.dataset.r, w: vb.width, t0: +svg.dataset.t0, t1: +svg.dataset.t1 };
    const lo = +svg.dataset.lo, hi = +svg.dataset.hi, T = +svg.dataset.t, B = +svg.dataset.b;
    const cross = svg.querySelector('.dc-cross');
    const tip = svg.parentElement.querySelector('.dc-tip');
    const kind = svg.dataset.kind;
    let idx = pts.length - 1;
    const show = (i) => {
      if (!pts[i]) return;
      idx = i;
      const [t, v] = pts[i];
      const x = geo.l + ((t - geo.t0) / Math.max(1, geo.t1 - geo.t0)) * (geo.w - geo.l - geo.r);
      const y = T + (1 - (v - lo) / (hi - lo || 1)) * (vb.height - T - B);
      cross.hidden = false;
      cross.querySelector('.dc-vx').setAttribute('x1', x); cross.querySelector('.dc-vx').setAttribute('x2', x);
      cross.querySelector('.dc-dot').setAttribute('cx', x); cross.querySelector('.dc-dot').setAttribute('cy', y);
      const prev = pts[i - 1];
      tip.hidden = false;
      tip.innerHTML = `<b>${fmtValue(v, kind)}</b><span>${new Date(t).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>${kind === 'pnl' && prev ? `<span class="${v - prev[1] >= 0 ? 'is-up' : 'is-dn'}">${fmtValue(v - prev[1], 'pnl')} this step</span>` : ''}`;
      const left = (x / geo.w) * 100;
      tip.style.left = `${Math.min(82, Math.max(2, left - 9))}%`;
    };
    const hide = () => { cross.hidden = true; tip.hidden = true; };
    svg.addEventListener('pointermove', (e) => { const r = svg.getBoundingClientRect(); const hit = nearestPoint(pts, ((e.clientX - r.left) / r.width) * geo.w, geo); if (hit) show(hit.i); });
    svg.addEventListener('pointerleave', hide);
    svg.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(Math.max(0, idx - 1)); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); show(Math.min(pts.length - 1, idx + 1)); }
      else if (e.key === 'Home') { e.preventDefault(); show(0); }
      else if (e.key === 'End') { e.preventDefault(); show(pts.length - 1); }
    });
    svg.addEventListener('focus', () => show(idx));
    svg.addEventListener('blur', hide);
  });
}
// Re-render unless the owner is typing in a field on the page.
function softRender() {
  const a = document.activeElement;
  if (a && $('#view')?.contains(a) && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName)) return;
  if (document.querySelector('.dcard.is-max')) return;
  render();
}
// Live prices straight from DexScreener for open coin lines and coin picks.
async function pollLivePrices() {
  if (ui.livePxBusy || document.hidden || ui.shotLock) return;
  const cas = [...new Set([...(ui.betsDoc?.open || []).filter((b) => b.book === 'coin' && b.ca).map((b) => b.ca), ...(ui.coinWatch?.picks || []).map((p) => p?.ca).filter(Boolean), ...(ui.alertRules || []).filter((r) => r.on && r.type === 'price' && r.target.startsWith('coin:')).map((r) => r.target.slice(5))])].slice(0, 30);
  if (!cas.length) return;
  ui.livePxBusy = true;
  try {
    const body = await fetchJson(`https://api.dexscreener.com/latest/dex/tokens/${cas.map(encodeURIComponent).join(',')}`);
    const best = {};
    for (const p of body.pairs || []) {
      const ca = p.baseToken?.address;
      if (!cas.includes(ca) || !(Number(p.priceUsd) > 0)) continue;
      if (!best[ca] || (p.liquidity?.usd || 0) > best[ca].liq) best[ca] = { px: Number(p.priceUsd), liq: p.liquidity?.usd || 0 };
    }
    ui.livePx = Object.fromEntries(Object.entries(best).map(([k, v]) => [k, v.px]));
    ui.livePxAt = new Date().toISOString();
    ui.livePxFail = 0;
    if (ui.tab === 'bets') softRender();
  } catch { ui.livePxFail = (ui.livePxFail || 0) + 1; } finally { ui.livePxBusy = false; }
}
// Committed JSON from the runner: refetch on focus and every minute.
function refreshSnapshots() {
  if (document.hidden) return;
  if (ui.bets || groupOf(ui.tab) === 'desk') loadBets(true);
  if (ui.morningState !== 'loading') { ui.morningState = null; loadMorning(); }
  if (ui.focusState !== 'loading') { ui.focusState = null; loadFocus(); }
}
let livePxWait = 20e3;
(function liveLoop() {
  setTimeout(async () => { await pollLivePrices(); livePxWait = Math.min(160e3, 20e3 * 2 ** Math.min(3, ui.livePxFail || 0)); liveLoop(); }, livePxWait);
})();
setInterval(refreshSnapshots, 60e3);
document.addEventListener('visibilitychange', () => { if (!document.hidden && ui.didPaint) { refreshSnapshots(); pollLivePrices(); } });
window.addEventListener('focus', () => { if (ui.didPaint && Date.now() - (ui.lastFocusRefresh || 0) > 15e3) { ui.lastFocusRefresh = Date.now(); refreshSnapshots(); } });

// ---- Bets: row sheet and the buy-in controls ---------------------------
function openBetSheet(id) {
  const r = viewRows(ui.betsDoc, ui.bets, betsLive()).find((x) => x.id === id);
  if (!r) return;
  const win = r.book === 'kalshi' ? replayBlock(r.ticker, r) : '';
  const mk = r.book === 'kalshi' && r.pnl == null && boardMarket(r.ticker) ? `<button type="button" class="btn" data-market-sheet="${esc(r.ticker)}">Window &amp; tickets</button>` : '';
  openSheet(betSheetHtml(r).replace('<dl class="bsh-dl">', betTicketHtml(r) + '<dl class="bsh-dl">').replace('<div class="bsh-act">', win + '<div class="bsh-act">' + mk), 'bet:' + id);
  bindBetLinks($('#sheetBody'));
  bindR6($('#sheetBody'));
}
function bindBetLinks(root) {
  root.querySelectorAll('[data-bot-filter]').forEach((b) => (b.onclick = () => {
    ui.betsFilt = { ...ui.betsFilt, bot: b.dataset.botFilter };
    haptic(8);
    if (ui.sheetKey) closeSheet();
    if (ui.tab !== 'bets') { ui.tab = 'bets'; window.scrollTo(0, 0); }
    render();
  }));
  root.querySelectorAll('[data-ctl-bot]').forEach((b) => (b.onclick = () => openControls(b.dataset.ctlBot)));
}
function controlsHtml(focusBot) {
  return controlsSheetHtml({ settings: ui.bets, doc: ui.betsDoc, picks: (ui.coinWatch?.picks || []).filter((p) => p?.ca), runner: ui.runnerSettings, focusBot, demo: DEMO }).replace('<section class="ctl-sec"><h3>Default buy-in</h3>', ctlSimTag() + '<section class="ctl-sec"><h3>Default buy-in</h3>');
}
function openControls(focusBot = null) {
  loadBets();
  ui.ctlFocus = focusBot;
  openSheet(controlsHtml(focusBot), 'controls');
  $('#sheet')?.classList.add('is-ctl');
  bindControls();
  if (focusBot) {
    const row = $('#sheetBody').querySelector(`[data-bot-buyin="${CSS.escape(focusBot)}"]`);
    if (row) { row.closest('li')?.scrollIntoView({ block: 'center' }); row.focus({ preventScroll: true }); }
  }
}
function refreshControls() {
  const body = $('#sheetBody');
  if (!body || ui.sheetKey !== 'controls') return;
  const top = body.scrollTop;
  const fid = document.activeElement && body.contains(document.activeElement) ? (document.activeElement.id || document.activeElement.dataset.botBuyin || document.activeElement.dataset.coinBuyin || document.activeElement.dataset.botOn || '') : '';
  body.innerHTML = controlsHtml(ui.ctlFocus);
  body.scrollTop = top;
  bindControls();
  if (fid) {
    const el = body.querySelector(`#${CSS.escape(fid)}`) || body.querySelector(`[data-bot-buyin="${CSS.escape(fid)}"],[data-coin-buyin="${CSS.escape(fid)}"],[data-bot-on="${CSS.escape(fid)}"]`);
    el?.focus({ preventScroll: true });
  }
}
function setBets(patch, quiet, { typing = false } = {}) {
  if (DEMO) { toast({ text: 'Demo view. Changes are off.' }); return; }
  const before = JSON.stringify(ui.bets);
  ui.bets = normalizeBetSettings({ ...ui.bets, ...patch });
  if (JSON.stringify(ui.bets) === before) return;
  saveBetSettings();
  if (isSim(ui.bets)) loadLines();
  if (typing) syncControlsLight(); else refreshControls();
  if (['bets', 'home', 'brain', 'hub'].includes(ui.tab)) render();
  else if (ui.tab === 'coins') softRender();
  const label = simLabel(ui.bets);
  if (!quiet) {
    haptic(8);
    toast({ text: label ? `Saved. ${label}: every number re-scaled on this device.` : 'Saved. Showing the recorded $2 lines.', key: 'bets' });
  }
}
// While a field is being typed in, update the sheet's own read-outs without
// replacing the input under the cursor.
function syncControlsLight() {
  const body = $('#sheetBody');
  if (!body || ui.sheetKey !== 'controls') return;
  const show = body.querySelector('#ctlDefaultShow');
  if (show) show.textContent = betMoney(ui.bets.defaultBuyIn);
  body.querySelectorAll('[data-preset]').forEach((b) => b.classList.toggle('on', Number(b.dataset.preset) === ui.bets.defaultBuyIn));
  body.querySelectorAll('[data-bot-buyin],[data-coin-buyin]').forEach((el) => { if (el !== document.activeElement) el.placeholder = String(ui.bets.defaultBuyIn); });
  const tag = body.querySelector('[data-ctl-sim]');
  if (tag) tag.outerHTML = ctlSimTag();
}
function ctlSimTag() {
  const label = simLabel(ui.bets);
  return `<p class="ctl-simtag" data-ctl-sim role="status">${label ? `<span class="simb">${esc(label)}</span> Every total, chart and bot card now uses these amounts. ${DEMO ? '' : '<button type="button" class="linkbtn" data-sim-reset>Reset to $2</button>'}` : 'Showing the recorded $2 lines.'}</p>`;
}
function bindControls() {
  const body = $('#sheetBody');
  if (!body) return;
  const num = (v) => (v === '' || v == null ? null : Number(v));
  // Save as you type (short pause), and again on change/blur. Phones often
  // close the sheet without a change event; nothing typed is lost.
  // A change (blur) only writes the cleaned value back into the field; it
  // never rebuilds the sheet, so tapping the next field keeps its focus.
  const live = (el, fn, shown) => {
    if (!el) return;
    el.oninput = () => { clearTimeout(ui.ctlTyping); ui.ctlTyping = setTimeout(() => { const v = num(el.value); if (v != null && Number.isFinite(v) && v > 0) fn(v); }, 450); };
    el.onchange = () => { clearTimeout(ui.ctlTyping); fn(num(el.value)); const v = shown(); if (el.value !== String(v ?? '')) el.value = v ?? ''; };
    el.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); el.blur(); } };
  };
  const typing = { typing: true };
  live(body.querySelector('#ctlDefault'), (v) => setBets({ defaultBuyIn: v ?? 2 }, false, typing), () => ui.bets.defaultBuyIn);
  live(body.querySelector('#ctlCap'), (v) => setBets({ dailyLossCap: v }, false, typing), () => ui.bets.dailyLossCap);
  live(body.querySelector('#ctlMaxOpen'), (v) => setBets({ maxOpen: v }, false, typing), () => ui.bets.maxOpen);
  bindSimReset(body);
  body.querySelectorAll('[data-stepper]').forEach((w) => w.querySelectorAll('[data-step]').forEach((b) => (b.onclick = () => {
    const input = w.querySelector('input');
    const dir = Number(b.dataset.step);
    const id = w.dataset.stepper;
    const cur = num(input.value);
    if (id === 'ctlDefault') setBets({ defaultBuyIn: Math.min(BUYIN_MAX, Math.max(BUYIN_MIN, (cur ?? 2) + dir * (cur >= 10 ? 1 : 0.5))) });
    else if (id === 'ctlCap') setBets({ dailyLossCap: cur == null ? (dir > 0 ? 10 : null) : Math.max(0, cur + dir * 5) || null });
    else if (id === 'ctlMaxOpen') setBets({ maxOpen: cur == null ? (dir > 0 ? 10 : null) : Math.max(0, cur + dir) || null });
  })));
  if (DEMO) body.querySelectorAll('input,[data-step]').forEach((el) => { el.disabled = true; });
  body.querySelectorAll('[data-preset]').forEach((b) => (b.onclick = () => setBets({ defaultBuyIn: Number(b.dataset.preset) })));
  body.querySelectorAll('[data-bot-buyin]').forEach((el) => live(el, (v) => {
    const buyIn = { ...ui.bets.buyIn };
    if (v == null) delete buyIn[el.dataset.botBuyin]; else buyIn[el.dataset.botBuyin] = v;
    setBets({ buyIn }, false, typing);
  }, () => ui.bets.buyIn[el.dataset.botBuyin]));
  body.querySelectorAll('[data-coin-buyin]').forEach((el) => live(el, (v) => {
    const coinBuyIn = { ...ui.bets.coinBuyIn };
    if (v == null) delete coinBuyIn[el.dataset.coinBuyin]; else coinBuyIn[el.dataset.coinBuyin] = v;
    setBets({ coinBuyIn }, false, typing);
  }, () => ui.bets.coinBuyIn[el.dataset.coinBuyin]));
  const kill = body.querySelector('#ctlKill');
  if (kill) kill.onchange = () => {
    if (kill.checked && !confirm('Turn on the kill switch? Every new paper line stops until you turn it off. Open lines settle as normal.')) { kill.checked = false; return; }
    setBets({ killSwitch: kill.checked }, true);
    haptic(kill.checked ? [20, 30, 20] : 8);
    toast({ text: kill.checked ? 'Kill switch on. No new paper lines. Send settings.json to the runner to stop it there too.' : 'Kill switch off. Paper lines can open again.', key: 'bets' });
  };
  body.querySelectorAll('[data-bot-on]').forEach((el) => (el.onchange = () => {
    const set = new Set(ui.bets.paused);
    if (el.checked) set.delete(el.dataset.botOn); else set.add(el.dataset.botOn);
    setBets({ paused: [...set] });
    toast({ text: el.checked ? `${el.dataset.botOn} is on.` : `${el.dataset.botOn} paused. Send the file to the runner to pause it there too.` });
  }));
  const text = () => settingsFileText(ui.bets);
  const ex = body.querySelector('#ctlExport');
  if (ex) ex.onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text()], { type: 'application/json' })); a.download = 'settings.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast({ text: 'Saved settings.json. Commit it as data/settings.json.' }); };
  const cp = body.querySelector('#ctlCopy');
  if (cp) cp.onclick = async () => { try { await navigator.clipboard.writeText(text()); toast({ text: 'Settings JSON copied.' }); } catch { toast({ text: 'Copy did not stick. Use Download instead.' }); } };
  const fr = body.querySelector('#ctlFromRunner');
  if (fr) fr.onclick = () => { if (ui.runnerSettings) setBets({ ...ui.runnerSettings }); toast({ text: 'Loaded the runner file.' }); };
  const rs = body.querySelector('#ctlReset');
  if (rs) rs.onclick = () => { if (!confirm('Reset every buy-in to $2 and clear the limits?')) return; setBets(normalizeBetSettings(null)); };
}
function openShortcuts() {
  openSheet(`<h2 id="sheetTitle" class="ctl-h">Keyboard</h2><dl class="keys-dl">${SHORTCUTS.map(([k, v]) => `<div><dt><kbd>${esc(k)}</kbd></dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`, 'keys');
}
function bindBets() {
  const v = $('#view');
  if (!v || ui.tab !== 'bets') return;
  v.querySelectorAll('[data-bf]').forEach((b) => (b.onclick = () => { ui.betsFilt = { ...ui.betsFilt, [b.dataset.bf]: b.dataset.v }; haptic(6); render(); }));
  const bot = $('#bfBot'); if (bot) bot.onchange = () => { ui.betsFilt = { ...ui.betsFilt, bot: bot.value }; render(); };
  const mk = $('#bfMarket'); if (mk) mk.onchange = () => { ui.betsFilt = { ...ui.betsFilt, market: mk.value }; render(); };
  const q = $('#bfSearch');
  if (q) q.oninput = () => {
    clearTimeout(ui.qTimer);
    ui.qTimer = setTimeout(() => { ui.betsFilt = { ...ui.betsFilt, q: q.value }; const pos = q.selectionStart; render(); const n = $('#bfSearch'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch { /* search input */ } } }, 180);
  };
  v.querySelectorAll('[data-sort]').forEach((b) => (b.onclick = () => {
    const k = b.dataset.sort;
    ui.betsSort = { key: k, dir: ui.betsSort.key === k && ui.betsSort.dir === 'desc' ? 'asc' : 'desc' };
    render();
    $(`[data-sort="${k}"]`)?.focus();
  }));
  v.querySelectorAll('[data-bet]').forEach((el) => {
    const open = () => openBetSheet(el.dataset.bet);
    el.onclick = open;
    el.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } };
  });
  const oc = $('#openControls'); if (oc) oc.onclick = () => openControls();
  const br = $('#betsRetry'); if (br) br.onclick = () => loadBets(true);
  bindBetLinks(v);
}
function mountSheet() {
  const d = $('#sheet');
  if (!d || d.dataset.bound) return;
  d.dataset.bound = '1';
  d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-sheet-close]')) closeSheet(); });
  d.addEventListener('cancel', (e) => { e.preventDefault(); closeSheet(); });
  d.addEventListener('close', () => d.classList.remove('is-ctl'));
  const grab = d.querySelector('.bsheet-grab');
  let y0 = null, dy = 0;
  grab.addEventListener('pointerdown', (e) => { y0 = e.clientY; dy = 0; grab.setPointerCapture(e.pointerId); d.classList.add('dragging'); });
  grab.addEventListener('pointermove', (e) => { if (y0 == null) return; dy = Math.max(0, e.clientY - y0); d.style.setProperty('--drag', dy + 'px'); });
  const end = () => { if (y0 == null) return; y0 = null; d.classList.remove('dragging'); if (dy > 90) closeSheet(); else d.style.removeProperty('--drag'); };
  grab.addEventListener('pointerup', end);
  grab.addEventListener('pointercancel', end);
}

function bind() {
  mountSheet();
  bindFreedom(document.getElementById('view'));
  bindChallenges(document.getElementById('view'));
  if (ui.tab === 'earn' && ui.earn === 'lifepath') bindLifePath(document.getElementById('view'));
  document.querySelector('#view [data-ms-open]')?.addEventListener('click', () => { haptic(6); openMascots(); });
  bindResume(document.getElementById('view'));
  document.querySelectorAll('[data-tf]').forEach((b) => (b.onclick = () => { ui.tf = b.dataset.tf; render(); }));
  document.querySelectorAll('[data-mkt]').forEach((b) => (b.onclick = () => { ui.market = b.dataset.mkt; render(); }));
  document.querySelectorAll('[data-lf]').forEach((b) => (b.onclick = () => { ui.logFilter = b.dataset.lf; render(); }));
  const at = $('#activeToggle'); if (at) at.onclick = async () => {
    const next = live.settings.activeMode !== true;
    live.settings = { ...live.settings, activeMode: next };
    if (state && state !== live) state.settings = { ...state.settings, activeMode: next };
    saveSettings(live.settings); await persist(); render();
  };
  const sb = $('#startBtn'); if (sb) sb.onclick = async () => {
    const book = live.edgeBook?.length ? live.edgeBook : (live.closed || []);
    const settings = live.settings;
    live = newState(settings, Date.now());
    live.edgeBook = book.slice(-500);
    startSession(live, Date.now());
    state = live; await persist(); render(); liveTick();
  };
  const eb = $('#endBtn'); if (eb) eb.onclick = async () => { if (!confirm('End this paper session? Open positions close at the last live price.')) return; endSession(live, Date.now()); await persist(); render(); };
  const rb = $('#replayBtn'); if (rb) rb.onclick = startReplay;
  const f = $('#sform'); if (f) f.onsubmit = (e) => {
    e.preventDefault();
    const patch = {};
    for (const [, k, type] of FIELDS) { const el = f.elements[k]; patch[k] = type === 'bool' ? el.checked : Number(el.value); }
    patch.tickSec = Math.max(15, patch.tickSec || 20);
    patch.markSec = patch.markSec ? Math.max(10, patch.markSec) : 0;
    patch.edgeMinN = Math.max(8, patch.edgeMinN || 30);
    patch.volRangeFrac = Math.min(2, Math.max(0.1, patch.volRangeFrac || 0.75));
    const r = updateSettings(live, live.settings, patch);
    if (!r.ok) return toast({ text: r.reason });
    live.settings = r.settings; saveSettings(r.settings); persist(); toast({ text: 'Rules saved. They apply to the next session.' }); render();
  };
  const d = $('#defaults'); if (d) d.onclick = () => { const r = updateSettings(live, live.settings, { ...DEFAULT_SETTINGS }); if (r.ok) { live.settings = r.settings; saveSettings(r.settings); persist(); render(); } };
  const n = $('#notify'); if (n) n.onchange = async () => { ui.notify = n.checked; if (n.checked && 'Notification' in window) { const p = await Notification.requestPermission(); ui.notify = p === 'granted'; } localStorage.setItem('gd.notify', ui.notify ? '1' : '0'); render(); };
  const w = $('#wipe'); if (w) w.onclick = async () => { if (!confirm('Erase all local paper data, including 15-minute practice calls?')) return; live = newState(loadSettings(), Date.now()); state = live; trainerBook = emptyTrainer(); localStorage.removeItem('gd.trainer'); await persist(); render(); };
  const download = (name, text, type) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); };
  const ej = $('#exportJson'); if (ej) ej.onclick = () => download('grok-desk-paper.json', JSON.stringify(exportHistory(live), null, 2), 'application/json');
  const ec = $('#exportCsv'); if (ec) ec.onclick = () => download('grok-desk-paper.csv', historyCsv([...(live.arenaClosed || []), ...(live.picksClosed || []), ...(live.closed || [])].map((r) => ({ book: r.rule ? 'arena' : 'desk', ...r }))), 'text/csv');
  const im = $('#importJson'); if (im) im.onchange = async () => {
    try {
      const doc = JSON.parse(await im.files[0].text());
      importHistory(live, doc);
      state = live; await persist(); toast({ text: 'Paper history imported.' }); render();
    } catch (e) { toast({ text: e.message }); }
  };
  const go = $('#goArena'); if (go) go.onclick = () => { ui.tab = 'arena'; document.querySelectorAll('.tabs button').forEach((x) => x.classList.toggle('on', x.dataset.tab === 'arena')); render(); };
  document.querySelectorAll('[data-tabjump]').forEach((b) => (b.onclick = () => { haptic(); ui.tab = b.dataset.tabjump; render(); window.scrollTo(0, 0); if (ui.tab === 'predict' || ui.tab === 'train') refreshKalshi(); }));
  document.querySelectorAll('[data-arena]').forEach((b) => (b.onclick = () => { ui.arena = b.dataset.arena; render(); }));
  const sound = $('#soundBtn'); if (sound) sound.onclick = () => { ui.sound = !ui.sound; localStorage.setItem('gd.sound', ui.sound ? '1' : '0'); render(); };
  const themeBtn = $('#themeBtn'); if (themeBtn) themeBtn.onclick = () => {
    const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
    document.documentElement.dataset.theme = next;
    localStorage.setItem('gd.theme', next);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = next === 'light' ? '#f4f6f8' : '#07090C';
    render();
  };
  const pro = $('#proSave'); if (pro) pro.onclick = () => {
    const email = ($('#proEmail')?.value || '').trim();
    if (email && !/^[^\s@]+@[^\s@]+$/.test(email)) return toast({ text: 'That does not look like an email. Nothing was saved.' });
    if (email) localStorage.setItem('gd.proEmail', email); else localStorage.removeItem('gd.proEmail');
    toast({ text: email ? 'Saved on this phone only.' : 'Cleared on this phone.' });
  };
  const alertBtn = $('#coinAlert'); if (alertBtn) alertBtn.onclick = async () => {
    ui.coinAlerts = !ui.coinAlerts;
    if (ui.coinAlerts && 'Notification' in window) { const p = await Notification.requestPermission(); ui.coinAlerts = p === 'granted'; }
    localStorage.setItem('gd.coinAlerts', ui.coinAlerts ? '1' : '0');
    render();
  };
  bindCopy(document);
  document.querySelectorAll('[data-bot]').forEach((el) => {
    const open = () => openBotSheet(el.dataset.bot);
    el.onclick = open;
    el.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } };
  });
  document.querySelectorAll('[data-open-pick]').forEach((b) => (b.onclick = () => openPickSheet(b.dataset.openPick)));
  document.querySelectorAll('[data-feed]').forEach((el) => {
    const open = () => { const d = (ui.feedRows || [])[Number(el.dataset.feed)]; if (d) openSheet(feedSheetHtml(d), 'feed'); };
    el.onclick = open;
    el.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } };
  });
  document.querySelectorAll('[data-away-close]').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); ui.awayShown = false; haptic(8); render(); }));
  document.querySelectorAll('[data-open-coin]').forEach((b) => (b.onclick = () => { ui.coinOpen = b.dataset.openCoin; render(); }));
  document.querySelectorAll('[data-close-sheet]').forEach((b) => (b.onclick = () => { ui.coinOpen = null; render(); }));
  bindR6(document.getElementById('view'));
  bindR7(document.getElementById('view'));
  bindR8(document.getElementById('view'));
  bindCoach(document.getElementById('view'));
  bindBreak(document.getElementById('view'));
  runCounts();
  document.querySelectorAll('img.logo').forEach((img) => {
    img.onerror = () => {
      const fallback = document.createElement('span');
      fallback.className = 'logo fallback';
      fallback.style.setProperty('--h', img.dataset.h || '200');
      fallback.textContent = img.dataset.initials || '?';
      img.replaceWith(fallback);
    };
  });
  document.querySelectorAll('[data-pick]').forEach((b) => (b.onclick = async () => {
    const market = (live.kalshiBoard?.markets || []).find((m) => m.ticker === b.dataset.ticker);
    if (!market) return;
    const res = placePick(live, market, b.dataset.pick, Date.now());
    haptic();
    if (!res.ok) toast({ text: res.reason });
    else { toast({ text: 'Paper chip recorded. Size stays $2.' }); await persist(); }
    render();
  }));
  const soundSet = $('#soundSet'); if (soundSet) soundSet.onchange = () => { ui.sound = soundSet.checked; localStorage.setItem('gd.sound', ui.sound ? '1' : '0'); };
  const hapticSet = $('#hapticSet'); if (hapticSet) hapticSet.onchange = () => { ui.haptics = hapticSet.checked; localStorage.setItem('gd.haptics', ui.haptics ? '1' : '0'); if (ui.haptics) haptic(12); };
  const motionSet = $('#motionSet'); if (motionSet) motionSet.onchange = () => {
    ui.motion = motionSet.checked;
    localStorage.setItem('gd.motion', ui.motion ? '1' : '0');
    document.documentElement.classList.toggle('motion-off', !ui.motion);
    render();
  };
  const remindSet = $('#remindSet'); if (remindSet) remindSet.onchange = () => { ui.remind = remindSet.checked; localStorage.setItem('gd.remind', ui.remind ? '1' : '0'); };
  const quoteRetry = $('#quoteRetry'); if (quoteRetry) quoteRetry.onclick = () => { haptic(); ui.quoteManual = true; refreshKalshi(); };
  const coinRetry = $('#coinRetry'); if (coinRetry) coinRetry.onclick = () => { haptic(); ui.coinsState = null; loadCoins(); };
  const brainRetry = $('#brainRetry'); if (brainRetry) brainRetry.onclick = () => { haptic(); ui.brainState = null; loadBrain(); };
  const remindOpen = $('#remindOpen'); if (remindOpen) remindOpen.onclick = () => { ui.tab = 'train'; haptic(); render(); };
  const remindSnooze = $('#remindSnooze'); if (remindSnooze) remindSnooze.onclick = () => { localStorage.setItem('gd.remindSnooze', new Date().toISOString().slice(0, 10)); render(); };
  document.querySelectorAll('[data-train]').forEach((b) => (b.onclick = () => { ui.train = b.dataset.train; haptic(); render(); }));
  document.querySelectorAll('[data-coinfilter]').forEach((b) => (b.onclick = () => { ui.coinFilter = b.dataset.coinfilter; render(); }));
  document.querySelectorAll('[data-watch]').forEach((b) => (b.onclick = (e) => {
    e.stopPropagation();
    const set = watchSet();
    if (set.has(b.dataset.watch)) set.delete(b.dataset.watch); else set.add(b.dataset.watch);
    saveWatch(set);
    haptic();
    render();
  }));
  const trainMarket = $('#trainMarket'); if (trainMarket) trainMarket.onchange = () => { ui.trainTicker = trainMarket.value; render(); };
  const lessonPick = $('#lessonPick'); if (lessonPick) lessonPick.onchange = () => { ui.lessonId = lessonPick.value; render(); };
  document.querySelectorAll('[data-side]').forEach((b) => (b.onclick = () => {
    ui.trainSide = b.dataset.side;
    const input = b.closest('form')?.confidence;
    if (input) ui.trainConf = input.value;
    haptic();
    render();
  }));
  document.querySelectorAll('[data-train-form]').forEach((form) => (form.onsubmit = (e) => {
    e.preventDefault();
    const confidence = Number(form.confidence.value);
    ui.trainConf = String(form.confidence.value);
    if (ui.trainSide !== 'yes' && ui.trainSide !== 'no') return toast({ text: 'Pick YES or NO first. Nothing was recorded.' });
    const market = (live.kalshiBoard?.markets || []).find((m) => m.ticker === form.dataset.trainForm);
    if (!market) return toast({ text: 'That window is not in the snapshot.' });
    const book = loadTrainer();
    const res = placeTrainerCall(book, market, ui.trainSide, confidence, Date.now(), {
      fetchedAt: live.kalshiBoard?.fetchedAt,
      spots: live.spots || {},
      prev: live.arenaQuotes || {},
    });
    if (!res.ok) return toast({ text: res.reason });
    saveTrainer();
    haptic([10, 20, 10]);
    toast({ text: 'Paper call recorded. The chip stays $2.' });
    if (res.levelUp) burst('level');
    render();
  }));
  document.querySelectorAll('[data-share]').forEach((b) => (b.onclick = () => {
    const row = (loadTrainer().closed || []).find((c) => c.id === b.dataset.share);
    if (row) downloadCallCard(row);
  }));
  bindBets();
  bindSimReset(document);
  bindCharts(document);
  runCounts();
  fillXp();
  paintRings();
  moveTabIndicator();
}
function maybeHealQuote() {
  if (!live || ui.replay || ui.kalshiBusy || ui.shotLock) return;
  const age = live.kalshiBoard ? quoteAge(live.kalshiBoard.fetchedAt, Date.now()) : { stale: true };
  const wait = (!live.kalshiBoard || age.stale || live.quoteError) ? 8000 : 20000;
  if (Date.now() - (ui.kalshiAt || 0) >= wait) refreshKalshi();
}
async function refreshKalshi() {
  if (!live || ui.replay || ui.kalshiBusy || ui.shotLock) return;
  ui.kalshiBusy = true;
  ui.kalshiAt = Date.now();
  const now = Date.now();
  let kind = null;
  try {
    const board = await loadKalshiBoard(fetch);
    live.kalshiBoard = board;
    live.quoteError = '';
    reviewKalshi(live, board, now);
    const show = () => { if (state === live && ['predict', 'arena', 'score', 'home', 'train', 'hub'].includes(ui.tab)) render(); };
    show();
    const [spots, book] = await Promise.all([loadSpots(fetch), loadBook(fetch)]);
    live.spots = spots;
    const lvl0 = levelOf(live.game?.xp || 0);
    reviewArena(live, board, now, spots, book);
    const lvl1 = levelOf(live.game?.xp || 0);
    const practice = loadTrainer();
    const outcome = settleTrainer(practice, board, now, spots);
    saveTrainer();
    const arenaSettled = (live.arenaClosed || []).concat(live.picksClosed || []).filter((t) => t.closedAt === now);
    if (lvl1 > lvl0 || outcome.levelUp) kind = 'level';
    else if (arenaSettled.some((t) => t.won) || outcome.settled.some((t) => t.won)) kind = 'win';
    else if (arenaSettled.length || outcome.settled.length) kind = 'loss';
    if (outcome.settled.length === 1) {
      const row = outcome.settled[0];
      toast({ text: row.won ? `Paper hit on ${row.title}. The next call is still $2.` : `Paper miss on ${row.title}. The next call is still $2.`, pnl: row.won ? 1 : -1 });
    } else if (outcome.settled.length) toast({ text: `Settled ${outcome.settled.length} paper calls. The chip stays $2.` });
    if (outcome.settled.some((t) => !t.won)) setTimeout(maybeNudge, 1500);
    if (outcome.levelUp) toast({ text: `Level ${outcome.level}. XP marks practice, not profit. Size stays $2.` });
    if (location.hash === '#shot' && !live._shot && (live.arenaOpen || []).some((p) => p.contracts >= 1)) {
      const bet = live.arenaOpen.find((p) => p.contracts >= 1);
      live._shot = true;
      reviewArena(live, { markets: [{ ticker: bet.ticker, title: bet.title, series: bet.series, result: bet.side, yesAsk: bet.ask, noAsk: 1 - bet.ask, closeTime: new Date(Date.now() + 60000).toISOString() }] }, Date.now(), spots, book);
      kind = 'win';
    }
  } catch (e) {
    if (live) {
      live.quoteError = 'The last refresh did not load. The previous snapshot stays on screen.';
      live.arenaError = live.quoteError;
    }
  } finally {
    ui.kalshiBusy = false;
    ui.quoteManual = false;
    if (kind) burst(kind);
    if (state === live) {
      await persist();
      if (['predict', 'arena', 'score', 'home', 'train', 'hub'].includes(ui.tab)) render();
    }
  }
}
document.getElementById('navControls')?.addEventListener('click', () => openControls());
// Header and Home shortcuts to the Trading lab and Me (phones hide those tabs).
document.addEventListener('click', (e) => {
  const g = e.target.closest?.('[data-go]');
  if (!g || g.closest('nav.tabs')) return;
  haptic(6);
  ui.tab = tabFor(g.dataset.go, ui.deskLast);
  render(); window.scrollTo(0, 0);
});
document.querySelectorAll('.tabs button[data-tab]').forEach((b) => (b.onclick = () => {
  haptic();
  ui.tab = tabFor(b.dataset.tab, ui.deskLast);
  document.querySelectorAll('.tabs button[data-tab]').forEach((x) => x.classList.toggle('on', x === b));
  render();
  window.scrollTo(0, 0);
  if (ui.tab === 'predict' || ui.tab === 'train') refreshKalshi();
}));
window.addEventListener('resize', () => {
  const next = layoutFor(window.innerWidth);
  if (next !== ui.layout) {
    ui.layout = next;
    document.documentElement.dataset.layout = next;
    const d = $('#sheet'); if (d) d.dataset.mode = sheetMode(window.innerWidth);
    if (state) render();
    return;
  }
  if (ui.tab === 'home' && state) drawChart($('#chart'), state);
});
function goTab(tab) {
  const btn = NAV_TABS.includes(tab) ? document.querySelector(`.tabs [data-tab="${tab}"]`) : null;
  if (btn) btn.click(); else { ui.tab = tab; render(); window.scrollTo(0, 0); }
}
document.addEventListener('keydown', (e) => {
  const t = e.target;
  const act = shortcutFor({ key: e.key, ctrlKey: e.ctrlKey, metaKey: e.metaKey, altKey: e.altKey, targetTag: t?.tagName, editable: !!t?.isContentEditable });
  if (!act) return;
  if (act.type === 'close') {
    const big = document.querySelector('.dcard.is-max');
    if (big) { e.preventDefault(); big.querySelector('[data-expand]')?.click(); return; }
    if ($('#sheet')?.open) { e.preventDefault(); closeSheet(); }
    else if (t?.id === 'bfSearch') t.blur();
    return;
  }
  if (document.getElementById('intro')?.isConnected && !document.documentElement.classList.contains('intro-done')) return;
  if ($('#sheet')?.open && act.type !== 'help') return;
  e.preventDefault();
  if (act.type === 'tab') goTab(act.tab);
  else if (act.type === 'search') { if (ui.tab !== 'bets') goTab('bets'); requestAnimationFrame(() => $('#bfSearch')?.focus()); }
  else if (act.type === 'controls') openControls();
  else if (act.type === 'help') openShortcuts();
  else if (act.type === 'refresh') { loadBets(true); ui.quoteManual = true; refreshKalshi(); toast({ text: 'Refreshing paper data.' }); }
});
document.addEventListener('visibilitychange', () => { if (!document.hidden) liveTick(); });

let splashSettled = false;
function splashMotionOk() {
  if (!motionOn()) return false;
  if (navigator.connection && navigator.connection.saveData) return false;
  return true;
}
function mountSplash() {
  const arm = () => {
    if (splashSettled || document.getElementById('splash')) return;
    const el = document.createElement('div');
    el.id = 'splash';
    el.setAttribute('aria-hidden', 'true');
    const coin = splashMotionOk() ? '<video class="splash-coin" width="96" height="96" poster="icons/icon-192.png" muted autoplay loop playsinline preload="auto"><source src="brand/coin.webm" type="video/webm"><source src="brand/coin.mp4" type="video/mp4"></video>' : '<img src="icons/icon-192.png" width="72" height="72" alt="">';
    const title = `<p class="splash-title">${coin}Questpenny<span>Learn money · play smart · paper only</span></p>`;
    if (splashMotionOk()) {
      el.innerHTML = `<video class="splash-media" width="720" height="1280" poster="splash/splash.webp" muted autoplay loop playsinline preload="metadata" fetchpriority="low"><source src="splash/splash.webm" type="video/webm"><source src="splash/splash.mp4" type="video/mp4"></video>${title}`;
      const video = el.querySelector('video');
      video.muted = true;
      video.defaultMuted = true;
      video.playsInline = true;
      video.setAttribute('webkit-playsinline', '');
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
      reduced.addEventListener?.('change', () => { if (reduced.matches) { video.removeAttribute('autoplay'); video.pause(); } });
      video.play?.().catch(() => {});
    } else {
      el.innerHTML = `<img class="splash-media" alt="" width="1080" height="1920" decoding="async" fetchpriority="low" src="splash/splash.webp">${title}`;
    }
    document.body.appendChild(el);
  };
  requestAnimationFrame(() => requestAnimationFrame(arm));
}
function dismissSplash() {
  splashSettled = true;
  const el = document.getElementById('splash');
  if (!el) return;
  el.classList.add('out');
  const drop = () => { if (el.isConnected) el.remove(); };
  el.addEventListener('transitionend', drop, { once: true });
  setTimeout(drop, 1200);
}
(async () => {
  if (new URLSearchParams(location.search).get('shot') || DEMO) document.getElementById('intro')?.remove();
  if (DEMO) { const rb = document.createElement('div'); rb.className = 'demo-ribbon'; rb.setAttribute('role', 'note'); rb.innerHTML = '<b>Demo</b> Live public paper data · nothing is saved · not advice'; document.body.prepend(rb); }
  if (localStorage.getItem('gd.intro') === '1') mountSplash();
  const saved = await idb.get('state');
  live = migrate(saved ? JSON.parse(saved) : newState(loadSettings(), Date.now()));
  if (live.settings && live.settings.activeMode == null) live.settings = { ...live.settings, activeMode: true, activeTickSec: ACTIVE.tickSec };
  if (!live.slots) live.slots = emptySlots();
  if (!Array.isArray(live.decisions)) live.decisions = [];
  state = live; render();
  // The coin journal is large; fetch it only when the desk needs it (perf budget).
  if (groupOf(ui.tab) === 'desk') loadDeskRepair(); else setTimeout(() => (window.requestIdleCallback || setTimeout)(() => { if (ui.deskRepair === undefined) loadDeskRepair(); }), 15000);
  dismissSplash();
  const q = new URLSearchParams(location.search);
  if (q.get('shot')) ui.shotLock = true;
  // Live market quotes feed the Trading lab; Home does not need them at boot (perf budget).
  if (!ui.shotLock) { if (live.running || groupOf(ui.tab) === 'desk') refreshKalshi(); else setTimeout(() => (window.requestIdleCallback || setTimeout)(() => refreshKalshi()), 20000); }
  if ('serviceWorker' in navigator) {
    // New versions install in the background (the worker skips waiting).
    // When one takes over an open page, offer a one-tap reload instead of
    // asking for a hard refresh. Checks on focus and every 15 minutes.
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController) showUpdateBar(); });
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
      const check = () => { if (!document.hidden) reg.update().catch(() => {}); };
      setInterval(check, 15 * 60e3);
      document.addEventListener('visibilitychange', check);
    }).catch(() => {});
  }
  if (q.get('replay') === '1') startReplay();
  if (q.get('tab')) { const want = q.get('tab'); const btn = NAV_TABS.includes(want) ? document.querySelector(`.tabs [data-tab="${want}"]`) : null; if (btn) btn.click(); else { ui.tab = knownTab(want) ? want : 'hub'; render(); } }
  if (q.get('shot')) applyShot(q.get('shot'));
  else if (!DEMO) showIntro();
  if (q.get('controls') === '1') { const tryOpen = (n) => { if (ui.betsDoc) openControls(); else if (n > 0) setTimeout(() => tryOpen(n - 1), 300); }; loadBets(); tryOpen(20); }
})();
function showUpdateBar() {
  if (document.querySelector('.update-bar') || ui.shotLock) return;
  const bar = document.createElement('div');
  bar.className = 'update-bar';
  bar.setAttribute('role', 'status');
  bar.innerHTML = '<span>New version ready</span><button type="button" data-upd="go">Tap to reload</button><button type="button" class="ghost" data-upd="later" aria-label="Later">Later</button>';
  bar.querySelector('[data-upd="go"]').onclick = () => location.reload();
  bar.querySelector('[data-upd="later"]').onclick = () => bar.remove();
  document.body.appendChild(bar);
}
function setInert(on) {
  for (const sel of ['header.top', 'main', 'nav.tabs', '#ticker', '#linkState', '#ptr']) {
    const node = document.querySelector(sel);
    if (node) node.inert = on;
  }
}
function showIntro() {
  const el = document.getElementById('intro');
  if (!el || localStorage.getItem('gd.intro') === '1' || ui.shotLock) { el?.remove(); return; }
  const track = el.querySelector('#introTrack');
  const pages = track ? track.children.length : 3;
  const finish = () => { localStorage.setItem('gd.intro', '1'); document.documentElement.classList.add('intro-done'); setInert(false); el.remove(); };
  const sync = () => {
    const page = Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
    el.querySelectorAll('[data-intro]').forEach((dot, i) => dot.setAttribute('aria-current', i === page ? 'true' : 'false'));
    const next = el.querySelector('#introNext');
    if (next) next.textContent = page >= pages - 1 ? 'Start paper desk' : 'Next';
  };
  const go = (page) => track.scrollTo({ left: page * track.clientWidth, behavior: motionOn() ? 'smooth' : 'auto' });
  track?.addEventListener('scroll', sync, { passive: true });
  const next = el.querySelector('#introNext');
  if (next) next.onclick = () => {
    const page = Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
    if (page >= pages - 1) finish();
    else go(page + 1);
  };
  const skip = el.querySelector('#introSkip');
  if (skip) skip.onclick = finish;
  el.querySelectorAll('[data-intro]').forEach((dot) => (dot.onclick = () => go(Number(dot.dataset.intro))));
  const copy = el.querySelector('#introCopy');
  if (copy) copy.onclick = async () => {
    const text = 'Copy the contract address from the Coins tab, then paste it into pump.fun or fomo yourself. Questpenny cannot place that order.';
    try { await navigator.clipboard.writeText(text); } catch { /* the card still says the step */ }
    haptic(12);
    toast({ kind: 'copy', text: 'Copied the reminder. Not a contract address.' });
  };
  el.addEventListener('keydown', (e) => {
    const page = Math.round((track?.scrollLeft || 0) / Math.max(1, track?.clientWidth || 1));
    if (e.key === 'Escape') finish();
    if (e.key === 'ArrowRight') go(page + 1);
    if (e.key === 'ArrowLeft') go(Math.max(0, page - 1));
  });
  setInert(true);
  sync();
  next?.focus();
}
function demoMarket(now, extra = {}) {
  return {
    ticker: 'KXBTC15M-DEMO',
    series: 'KXBTC15M',
    title: 'BTC price up in next 15 mins?',
    floorStrike: 61500,
    yesBid: 0.46,
    yesAsk: 0.52,
    noBid: 0.48,
    noAsk: 0.54,
    closeTime: new Date(now + 8 * 60 * 1000).toISOString(),
    volume: 1200,
    result: '',
    status: 'active',
    ...extra,
  };
}
function applyShot(kind) {
  ui.shotLock = true;
  const now = Date.now();
  live.spots = { BTC: { px: 61640.25, source: 'Coinbase estimate' } };
  live.kalshiBoard = { fetchedAt: new Date(now).toISOString(), via: 'snapshot', markets: [demoMarket(now)] };
  if (kind === 'lesson' || kind === 'progress') {
    const book = emptyTrainer();
    const calledAt = now - 6 * 60 * 1000;
    const past = demoMarket(calledAt, { ticker: 'KXBTC15M-PAST', closeTime: new Date(calledAt + 4 * 60 * 1000).toISOString(), floorStrike: 61500 });
    placeTrainerCall(book, past, 'yes', 64, calledAt, {
      fetchedAt: new Date(calledAt).toISOString(),
      spots: { BTC: { px: 61420, source: 'Coinbase estimate' } },
    });
    settleTrainer(book, { markets: [{ ...past, result: 'yes' }] }, now - 60 * 1000, { BTC: { px: 61640.25, source: 'Coinbase estimate' } });
    if (kind === 'progress') {
      for (let i = 0; i < 6; i++) {
        const day = i < 3 ? '2026-11-18' : '2026-11-19';
        const at = Date.parse(`${day}T12:00:00Z`) + i * 1000;
        const side = i % 2 ? 'yes' : 'no';
        const row = demoMarket(at, { ticker: `KXBTC15M-S${i}`, closeTime: new Date(at + 8 * 60 * 1000).toISOString(), floorStrike: 60000 + i });
        placeTrainerCall(book, row, side, 55 + i * 5, at, { fetchedAt: new Date(at).toISOString(), spots: { BTC: { px: 60010 + i, source: 'Coinbase estimate' } } });
        const won = i % 3 !== 0;
        settleTrainer(book, { markets: [{ ...row, result: won ? side : (side === 'yes' ? 'no' : 'yes') }] }, at + 9 * 60 * 1000, { BTC: { px: 60020 + i, source: 'Coinbase estimate' } });
      }
    }
    trainerBook = book;
    ui.tab = 'train';
    ui.train = kind === 'progress' ? 'progress' : 'lesson';
    ui.lessonId = book.closed[0]?.id;
  } else if (kind === 'call') {
    ui.tab = 'train';
    ui.train = 'call';
    ui.trainSide = '';
  } else if (kind === 'win') {
    ui.tab = 'home';
    live.arenaLog = [{ t: now, action: 'settle', rule: 'pick', title: 'BTC 15-minute', won: true, reason: 'PAPER win · result yes · fee $0.06' }];
  } else ui.tab = 'home';
  render();
  if (kind === 'win') {
    toast({ text: 'Paper win. The next chip is still $2.', pnl: 1 });
    burst('win');
  }
}
let pullY = null;
document.addEventListener('touchstart', (e) => {
  if (window.scrollY > 2) { pullY = null; return; }
  pullY = e.touches[0].clientY;
}, { passive: true });
document.addEventListener('touchmove', (e) => {
  if (pullY == null) return;
  const dy = e.touches[0].clientY - pullY;
  if (dy < 8 || window.scrollY > 8) { setPtr('off'); return; }
  setPtr(dy > 64 ? 'ready' : 'pull');
}, { passive: true });
document.addEventListener('touchend', (e) => {
  if (pullY == null) return;
  const dy = e.changedTouches[0].clientY - pullY;
  pullY = null;
  if (dy < 70 || window.scrollY > 8) { setPtr('off'); return; }
  setPtr('busy');
  haptic(10);
  const done = () => setTimeout(() => setPtr('off'), 600);
  if (ui.tab === 'coins') { ui.coinsState = null; loadCoins().finally(done); }
  else {
    if (ui.morningState) { ui.morningState = null; loadMorning(); }
    if (ui.focusState) { ui.focusState = null; loadFocus(); }
    ui.quoteManual = true;
    refreshKalshi().finally(done);
  }
}, { passive: true });
const tickerPause = document.getElementById('tickerPause');
if (tickerPause) tickerPause.addEventListener('click', () => {
  const track = document.getElementById('tickerTrack');
  const paused = track?.style.animationPlayState === 'paused';
  if (track) track.style.animationPlayState = paused ? 'running' : 'paused';
  tickerPause.textContent = paused ? 'Pause' : 'Play';
});
window.addEventListener('offline', () => { const n = $('#linkState'); if (!n) return; n.hidden = false; n.textContent = 'Offline. The saved app shell is still here. Live prices are not.'; });
window.addEventListener('online', () => { const n = $('#linkState'); if (n) n.hidden = true; });
if (localStorage.getItem('gd.theme') === 'light') document.documentElement.dataset.theme = 'light';

// ---- Round 6: calendar, tickets, replay, alerts, call-it, kill switch ----
// All paper. Nothing in this block places, sizes or gates a bet: tickets and
// the call-it card size through preTradeCheck, the calendar reads recorded
// lines, alerts only notify. Trading mode is always paper (engine/mode.js).

// P&L calendar.
function calState() {
  if (!ui.calYM) { const d = new Date(); ui.calYM = [d.getFullYear(), d.getMonth()]; }
  return ui.calYM;
}
function calTotals(recorded) {
  ui.calWanted = true;
  if (!ui.lines) { loadLines(); return null; }
  const off = localOffset();
  const slot = recorded ? 'r' : 's';
  const key = (recorded ? 'rec' : JSON.stringify(ui.bets)) + '|' + ui.linesAt + '|' + off;
  ui.calCache = ui.calCache || {};
  if (ui.calCache[slot]?.key !== key) ui.calCache[slot] = { key, totals: dayTotals(ui.lines, { settings: recorded ? null : ui.bets, offsetMin: off, recorded }) };
  return ui.calCache[slot].totals;
}
function calendarSection() {
  const [y, m] = calState();
  const sim = isSim(ui.bets);
  const totals = calTotals(!sim);
  return calendarHtml({ totals, year: y, month: m, today: dayKey(Date.now(), localOffset()), simLabel: sim ? simLabel(ui.bets) : null, pending: !totals });
}
function calendarView() {
  loadBets();
  return `${simBarHtml()}<h2 class="sec">P&amp;L calendar</h2>${calendarSection()}<p class="note cal-foot">Each day is every settled paper line that day, after the real fees. Times are this device's day. ${PAPER}</p>`;
}
function openCalDay(day) {
  const sim = isSim(ui.bets);
  const d = calTotals(!sim)?.get(day);
  if (!d) return;
  const off = localOffset();
  const rows = viewRows(ui.betsDoc, ui.bets, betsLive()).filter((r) => r.pnl != null && r.settledAt && dayKey(Date.parse(r.settledAt), off) === day).slice(0, 30);
  const list = rows.length ? `<ul class="cal-rows">${rows.map((r) => `<li><button type="button" class="cal-row" data-cal-bet="${esc(r.id)}"><span><b>${esc(r.market)}</b> <em class="side-${esc(r.side)}">${esc(String(r.side).toUpperCase())}</em><small>${esc(r.bot)} · ${esc(String(r.settledAt).slice(11, 16))} UTC</small></span><b class="is-${r.view.pnl > 0 ? 'up' : r.view.pnl < 0 ? 'dn' : 'flat'}">${betMoney(r.view.pnl, true)}</b></button></li>`).join('')}</ul>` : '';
  openSheet(daySheetHtml(d, { simLabel: sim ? simLabel(ui.bets) : null, rows: list }), 'cal:' + day);
  const body = $('#sheetBody');
  body.querySelectorAll('[data-cal-bet]').forEach((b) => (b.onclick = () => openBetSheet(b.dataset.calBet)));
  body.querySelectorAll('[data-cal-bot]').forEach((b) => (b.onclick = () => {
    ui.betsFilt = { ...ui.betsFilt, bot: b.dataset.calBot };
    closeSheet();
    ui.tab = 'bets'; render(); window.scrollTo(0, 0);
  }));
}
function bindCalendar(root) {
  root.querySelectorAll('[data-cal-step]').forEach((b) => (b.onclick = () => {
    const [y, m] = calState();
    const d = new Date(y, m + Number(b.dataset.calStep), 1);
    ui.calYM = [d.getFullYear(), d.getMonth()];
    haptic(6); render();
  }));
  root.querySelectorAll('[data-cal-day]').forEach((b) => (b.onclick = () => { haptic(6); openCalDay(b.dataset.calDay); }));
  root.querySelectorAll('[data-cal-share]').forEach((b) => (b.onclick = () => shareCalendar(b)));
}
async function drawCalendarCard(m) {
  const W = 1080, H = 1350, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d');
  const icon = await loadImg('icons/icon-192.png');
  const sans = '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif', mono = 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace';
  x.fillStyle = '#07090C'; x.fillRect(0, 0, W, H);
  x.font = `800 30px ${mono}`; const bw = x.measureText(m.badge).width + 56;
  x.fillStyle = '#ffd56a22'; x.strokeStyle = '#ffd56a'; x.lineWidth = 3; x.beginPath(); x.roundRect(72, 80, bw, 64, 32); x.fill(); x.stroke();
  x.fillStyle = '#ffd56a'; x.fillText(m.badge, 100, 123);
  x.fillStyle = '#ffffff'; x.font = `850 72px ${sans}`; x.fillText(m.title, 72, 236);
  const tone = m.net > 0.004 ? '#3dff9a' : m.net < -0.004 ? '#ff6b7d' : '#f4f7fb';
  const big = (m.net > 0.004 ? '+' : m.net < -0.004 ? '−' : '') + '$' + Math.abs(m.net).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  x.fillStyle = tone; x.font = `900 120px ${sans}`; x.fillText(big, 64, 370);
  x.fillStyle = '#8c99a8'; x.font = `600 28px ${mono}`; x.fillText(m.note, 72, 418); x.fillText(`${m.green} green · ${m.red} red · ${m.n.toLocaleString('en-US')} lines · fees $${m.fees.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 72, 456);
  const top = 520, gx = 72, cw = (W - 144 - 6 * 12) / 7, ch = Math.min(118, (H - 230 - top - (m.weeks - 1) * 12) / m.weeks);
  const maxAbs = Math.max(0.01, ...m.cells.filter((c2) => c2 && c2.net != null).map((c2) => Math.abs(c2.net)));
  x.font = `700 24px ${mono}`; x.fillStyle = '#6c7a8a';
  ['S', 'M', 'T', 'W', 'T', 'F', 'S'].forEach((d, i) => x.fillText(d, gx + i * (cw + 12) + 8, top - 14));
  m.cells.forEach((cell, i) => {
    if (!cell) return;
    const cx = gx + (i % 7) * (cw + 12), cy = top + Math.floor(i / 7) * (ch + 12);
    const a = cell.net == null ? 0 : Math.max(0.18, Math.min(1, Math.abs(cell.net) / maxAbs));
    x.fillStyle = cell.net == null ? '#ffffff08' : cell.net > 0.004 ? `rgba(61,255,154,${(0.15 + a * 0.55).toFixed(2)})` : cell.net < -0.004 ? `rgba(255,107,125,${(0.15 + a * 0.55).toFixed(2)})` : '#ffffff14';
    x.beginPath(); x.roundRect(cx, cy, cw, ch, 16); x.fill();
    x.fillStyle = '#dfe6ef'; x.font = `700 24px ${mono}`; x.fillText(String(cell.d), cx + 12, cy + 32);
    if (cell.net != null) {
      const a2 = Math.abs(cell.net);
      const v = (cell.net > 0.004 ? '+' : cell.net < -0.004 ? '−' : '') + '$' + (a2 >= 1000 ? (a2 / 1000).toFixed(1) + 'k' : a2 >= 100 ? Math.round(a2) : a2.toFixed(2));
      x.fillStyle = '#ffffff'; x.font = `800 26px ${sans}`; x.fillText(v, cx + 12, cy + ch - 18);
    }
  });
  x.fillStyle = '#ffffff14'; x.fillRect(72, H - 150, W - 144, 2);
  if (icon) x.drawImage(icon, 72, H - 124, 72, 72);
  x.fillStyle = '#ffffff'; x.font = `850 40px ${sans}`; x.fillText('Questpenny', 164, H - 80);
  x.fillStyle = '#7d8a99'; x.font = `600 24px ${mono}`; x.fillText('Paper bets at $2, after fees', 164, H - 44);
  return new Promise((ok) => c.toBlob(ok, 'image/png'));
}
async function shareCalendar(btn) {
  const rec = calTotals(true);
  if (!rec) { toast({ text: 'Still loading the lines. Try again in a moment.' }); return; }
  const [y, mo] = calState();
  const m = calendarShareModel(rec, y, mo);
  if (!m.n) { toast({ text: 'No paper lines in this month to share.' }); return; }
  if (btn) btn.disabled = true;
  try {
    const blob = await drawCalendarCard(m);
    const name = `questpenny-${m.title.replace(/\s+/g, '-').toLowerCase()}.png`;
    const file = new File([blob], name, { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: 'Questpenny · paper trading', text: `${m.title} on Questpenny (paper trading, not real money)` }).catch(() => {});
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast({ text: 'Saved the month image (recorded $2 lines).' }); }
  } finally { if (btn) btn.disabled = false; }
}

// Fee-first tickets.
function boardMarket(ticker) {
  return (state?.kalshiBoard?.markets || live?.kalshiBoard?.markets || []).find((m) => m.ticker === ticker) || null;
}
function betTicketHtml(r) {
  const stake = r.view.stake;
  const lab = stake !== RECORDED_STAKE ? simLabel(ui.bets) : null;
  if (r.book === 'coin') return ticketHtml(preTradeCoin({ entry: r.entry, stake }), { title: 'Ticket at entry', simLabel: lab });
  const m = r.pnl == null ? boardMarket(r.ticker) : null;
  const bid = m ? (r.side === 'yes' ? m.yesBid : m.noBid) : null;
  return ticketHtml(preTradeCheck({ ask: r.entry, bid, side: r.side, stake, maker: r.maker }), { title: 'Ticket at entry', simLabel: lab, note: r.pnl == null ? '' : ' Settled; this is the ticket as it was filled.' });
}
function marketSheetHtml(mk) {
  const now = Date.now();
  const stake = ui.bets.defaultBuyIn;
  const lab = stake !== RECORDED_STAKE ? simLabel(ui.bets) : null;
  const pct = Number(ui.mkPct);
  const pYes = pct >= 1 && pct <= 99 ? pct / 100 : null;
  const base = { stake, settings: ui.bets, counted: false };
  const yes = preTradeCheck({ ...base, ask: mk.yesAsk, bid: mk.yesBid, side: 'yes', pWin: pYes });
  const no = preTradeCheck({ ...base, ask: mk.noAsk, bid: mk.noBid, side: 'no', pWin: pYes == null ? null : 1 - pYes });
  const ideas = arenaIdeas(mk, now, live?.spots || {}, live?.arenaQuotes || {});
  const closed = mk.result === 'yes' || mk.result === 'no';
  const strike = Number(mk.floorStrike) > 0 ? `$${Number(mk.floorStrike).toLocaleString('en-US', { maximumFractionDigits: 2 })}` : 'not in the quote';
  return `<div class="mksh"><h2 id="sheetTitle">${esc(mk.title || mk.ticker)}</h2>
  <p class="note">${esc(mk.ticker)} · start ${strike} · ${closed ? `settled <b>${esc(mk.result.toUpperCase())}</b>` : `locks in <span class="live-clock" data-close="${esc(mk.closeTime)}">${esc(clockText(Date.parse(mk.closeTime), now))}</span>`}</p>
  ${closed ? '' : `<label class="mk-pct">Your chance it goes up <input type="number" id="mkPct" inputmode="numeric" min="1" max="99" step="1" placeholder="–" value="${pYes ? Math.round(pYes * 100) : ''}"><span>%</span></label>`}
  <div class="tk-pair">${ticketHtml(yes, { title: `YES (up) at ${betMoney(stake)}`, simLabel: lab })}${ticketHtml(no, { title: `NO (down) at ${betMoney(stake)}`, simLabel: lab })}</div>
  ${replayBlock(mk.ticker, { closeTime: mk.closeTime, floorStrike: mk.floorStrike, series: mk.series, ticker: mk.ticker })}
  <h3 class="sh-sec">Paper bot setups on this quote</h3><p class="note">${ideas.length ? ideas.map((b) => `${esc(b.rule)} ${esc(String(b.side).toUpperCase())}`).join(' · ') : 'None right now.'}</p>
  <p class="sh-note">A paper ticket. No order is placed, and live trading is off in this build (docs/LIVE_READINESS.md).</p></div>`;
}
function openMarketSheet(ticker) {
  const mk = boardMarket(ticker);
  if (!mk) { toast({ text: 'That window is not in the snapshot any more.' }); return; }
  openSheet(marketSheetHtml(mk), 'mk:' + ticker);
  bindMarketSheet(ticker);
}
function bindMarketSheet(ticker) {
  const body = $('#sheetBody');
  const inp = body.querySelector('#mkPct');
  if (inp) inp.oninput = () => {
    clearTimeout(ui.mkTimer);
    ui.mkTimer = setTimeout(() => {
      ui.mkPct = inp.value;
      const mk = boardMarket(ticker);
      if (!mk || ui.sheetKey !== 'mk:' + ticker) return;
      const tmp = document.createElement('div');
      tmp.innerHTML = marketSheetHtml(mk);
      const fresh = tmp.querySelector('.tk-pair');
      const cur = body.querySelector('.tk-pair');
      if (fresh && cur) cur.replaceWith(fresh);
    }, 300);
  };
  bindReplay(body);
}

// Window replay.
function rpData(key, win) {
  ui.rpData = ui.rpData || {};
  const have = ui.rpData[key];
  const open = win.end > Date.now();
  if (have && (have.state === 'loading' || (!open && have.state === 'ready') || Date.now() - have.at < 30e3)) return have;
  ui.rpData[key] = { state: 'loading', at: Date.now(), points: have?.points || null };
  fetchJson(coinbaseUrl(win.product, win.start - 60e3, Math.min(Date.now(), win.end + 60e3)))
    .then((rows) => { ui.rpData[key] = { state: 'ready', at: Date.now(), points: candlePoints(rows) }; paintReplay(key); })
    .catch((e) => { ui.rpData[key] = { state: 'error', at: Date.now(), points: have?.points || null, error: e.message }; paintReplay(key); });
  return ui.rpData[key];
}
function replayMarks(ticker, points) {
  const first = ui.rpSrc?.[ticker]?.id;
  const rows = ui.betsDoc ? viewRows(ui.betsDoc, ui.bets, betsLive()).filter((r) => r.ticker === ticker).sort((a, b) => (b.id === first) - (a.id === first)) : [];
  const marks = rows.slice(0, 3).flatMap((r) => lineMarks(r, points).map((m) => ({ ...m, label: `${r.bot} ${m.label}` })));
  const book = loadTrainer();
  for (const c of [...(book.open || []), ...(book.closed || [])].filter((c) => c.ticker === ticker)) {
    marks.push({ t: c.calledAt, kind: 'entry', label: `You ${c.side === 'yes' ? 'Up' : 'Down'} ${c.confidence}%` });
    if (c.won != null) marks.push({ t: Date.parse(c.closeTime), kind: 'exit', label: `You ${c.won ? 'right' : 'wrong'} ${betMoney(c.pnl, true)}`, tone: c.won ? 'up' : 'dn' });
  }
  return marks;
}
function replayBlock(ticker, src) {
  const win = windowOf(src);
  if (!win) return '';
  if (!win.product) return `<section class="rp" data-rp="${esc(ticker)}"><h3 class="sh-sec">Window replay</h3><p class="note">No public minute candles for ${esc(win.series || 'this market')}, so there is no replay.</p></section>`;
  ui.rpSrc = ui.rpSrc || {};
  ui.rpSrc[ticker] = src;
  return `<section class="rp" data-rp="${esc(ticker)}">${replayInner(ticker)}</section>`;
}
function replayInner(ticker) {
  const src = ui.rpSrc?.[ticker];
  const win = windowOf(src);
  const d = rpData(ticker, win);
  const pts = d.points || [];
  const now = Date.now();
  const openFrac = Math.min(1, Math.max(0, (now - win.start) / (win.end - win.start)));
  const settled = win.end <= now;
  ui.rpFrame = ui.rpFrame || {};
  const frame = ui.rpFrame[ticker] ?? (settled ? 1 : openFrac);
  const f = replayFrame({ points: pts, win, marks: replayMarks(ticker, pts), frame: Math.min(frame, settled ? 1 : openFrac) });
  const min = Math.round(((f.at - win.start) / 60e3) * 10) / 10;
  const svg = pts.length ? chartSvg({ points: f.points.length ? f.points : pts.slice(0, 1), kind: 'price', gapMs: 180e3, w: ui.rpW || 620, h: 220, label: 'Window replay', marks: f.marks, hline: f.strike ? { v: f.strike, label: `start $${f.strike.toLocaleString('en-US', { maximumFractionDigits: 2 })}` } : null, domain: [win.start, win.end] }) : `<div class="dchart-empty">${d.state === 'error' ? `Candles did not load (${esc(d.error || 'network')}).` : 'Loading minute candles…'}</div>`;
  const lean = f.leaning ? `<b class="is-${f.leaning === 'up' ? 'up' : f.leaning === 'down' ? 'dn' : 'flat'}">${f.leaning === 'up' ? 'above' : f.leaning === 'down' ? 'below' : 'at'} start${f.vsStrike != null ? ` by $${Math.abs(f.vsStrike).toLocaleString('en-US', { maximumFractionDigits: 2 })}` : ''}</b>` : '';
  const playing = ui.rpPlay === ticker;
  return `<div class="rp-head"><h3 class="sh-sec">Window replay <small>${settled ? 'settled' : 'live so far'} · ${esc(win.product)}</small></h3>${settled ? `<button type="button" class="btn rp-play" data-rp-play="${esc(ticker)}" aria-pressed="${playing}">${playing ? '❚❚ Pause' : '▶ Play'}</button>` : ''}</div>
    <div class="rp-chart dc-body">${svg}</div>
    <label class="rp-scrub"><span class="sr">Scrub through the window</span><input type="range" min="0" max="${REPLAY_STEPS}" step="0.25" value="${(Math.min(frame, settled ? 1 : openFrac) * REPLAY_STEPS).toFixed(2)}" data-rp-scrub="${esc(ticker)}"${pts.length ? '' : ' disabled'}></label>
    <p class="rp-read">Minute ${Math.max(0, min)} of 15${f.last ? ` · $${f.last.v.toLocaleString('en-US', { maximumFractionDigits: 4 })}` : ''} ${lean}</p>
    <p class="sh-note">Coinbase price, not Kalshi's CF Benchmarks index, so a close call can settle the other way. ▲ entry · ■ exit. Paper.</p>`;
}
function paintReplay(key) {
  document.querySelectorAll(`[data-rp="${CSS.escape(key)}"]`).forEach((el) => {
    const w = el.querySelector('.rp-chart')?.clientWidth;
    if (w && Math.abs((ui.rpW || 0) - w) > 8) ui.rpW = w;
    const focus = document.activeElement?.dataset?.rpScrub === key;
    el.innerHTML = replayInner(key);
    bindReplay(el);
    if (focus) el.querySelector('[data-rp-scrub]')?.focus();
  });
}
function bindReplay(root) {
  root.querySelectorAll('[data-rp-scrub]').forEach((el) => (el.oninput = () => {
    const k = el.dataset.rpScrub;
    ui.rpFrame = { ...(ui.rpFrame || {}), [k]: Number(el.value) / REPLAY_STEPS };
    if (ui.rpPlay === k) { clearInterval(ui.rpTimer); ui.rpPlay = null; }
    paintReplay(k);
  }));
  root.querySelectorAll('[data-rp-play]').forEach((b) => (b.onclick = () => {
    const k = b.dataset.rpPlay;
    if (ui.rpPlay === k) { clearInterval(ui.rpTimer); ui.rpPlay = null; paintReplay(k); return; }
    clearInterval(ui.rpTimer);
    ui.rpPlay = k;
    if ((ui.rpFrame?.[k] ?? 1) >= 1) ui.rpFrame = { ...(ui.rpFrame || {}), [k]: 0 };
    ui.rpTimer = setInterval(() => {
      if (!document.querySelector(`[data-rp="${CSS.escape(k)}"]`)) { clearInterval(ui.rpTimer); ui.rpPlay = null; return; }
      const next = Math.min(1, (ui.rpFrame[k] || 0) + 0.25 / REPLAY_STEPS);
      ui.rpFrame[k] = next;
      if (next >= 1) { clearInterval(ui.rpTimer); ui.rpPlay = null; }
      paintReplay(k);
    }, motionOn() ? 120 : 30);
    paintReplay(k);
  }));
  if (!root.querySelector('.rp')) return;
  root.querySelectorAll('.rp').forEach((el) => {
    const w = el.querySelector('.rp-chart')?.clientWidth;
    if (w && Math.abs((ui.rpW || 620) - w) > 8) { ui.rpW = w; requestAnimationFrame(() => paintReplay(el.dataset.rp)); }
  });
}

// Chart marks for the detailed coin and BTC charts.
function chartMarks(id, points) {
  if (!ui.betsDoc || !points?.length) return [];
  const kind = chartKind(id);
  const t0 = points[0].t, t1 = points[points.length - 1].t + 60e3;
  const rows = viewRows(ui.betsDoc, ui.bets, betsLive());
  if (kind === 'coin') return coinMarks(rows, id.slice(5)).filter((m) => m.t >= t0 && m.t <= t1).slice(-8);
  if (kind === 'spot') {
    const out = [];
    const book = loadTrainer();
    for (const c of [...(book.open || []), ...(book.closed || [])].filter((c) => c.series === 'KXBTC15M' && c.calledAt >= t0)) out.push({ t: c.calledAt, kind: 'entry', label: `You ${c.side === 'yes' ? 'Up' : 'Down'}` });
    const btc = rows.filter((r) => r.market === 'KXBTC15M' && Date.parse(r.openedAt) >= t0).slice(0, 4);
    for (const r of btc) out.push(...lineMarks(r, points).map((m) => ({ ...m, v: null, label: `${r.bot} ${m.label}` })));
    return out.filter((m) => m.t >= t0 && m.t <= t1).sort((a, b) => a.t - b.t).slice(-8);
  }
  return [];
}

// Alerts.
function alertRules() {
  if (!ui.alertRules) { try { ui.alertRules = cleanRules(JSON.parse(localStorage.getItem('gd.alertRules') || 'null') || DEFAULT_RULES); } catch { ui.alertRules = cleanRules(DEFAULT_RULES); } }
  return ui.alertRules;
}
function saveAlerts() {
  if (DEMO) return;
  localStorage.setItem('gd.alertRules', JSON.stringify(ui.alertRules || []));
  localStorage.setItem('gd.inbox', JSON.stringify(ui.inbox || []));
  localStorage.setItem('gd.alertMem', JSON.stringify(ui.alertMem || {}));
}
function inbox() {
  if (!ui.inbox) { try { ui.inbox = JSON.parse(localStorage.getItem('gd.inbox') || '[]'); } catch { ui.inbox = []; } }
  return ui.inbox;
}
function paintBell() {
  const n = unreadCount(inbox());
  const b = $('#bellN');
  if (b) { b.hidden = !n; b.textContent = n > 9 ? '9+' : String(n); }
  $('#bellBtn')?.setAttribute('aria-label', n ? `Alerts, ${n} unread` : 'Alerts');
}
async function majorPrices(rules) {
  const want = [...new Set(rules.filter((r) => r.on && r.type === 'price' && !r.target.startsWith('coin:')).map((r) => r.target))];
  const out = {};
  if (live?.spots?.BTC?.px > 0) out.BTC = live.spots.BTC.px;
  for (const sym of want) {
    if (out[sym] && sym === 'BTC' && Date.now() - (ui.kalshiAt || 0) < 60e3) continue;
    try { const t = await fetchJson(`https://api.exchange.coinbase.com/products/${sym}-USD/ticker`, 6000); if (Number(t.price) > 0) out[sym] = Number(t.price); } catch { /* keep the last */ }
  }
  return out;
}
async function checkAlerts() {
  if (ui.alertBusy || ui.shotLock || DEMO) return;
  const rules = alertRules();
  if (!rules.some((r) => r.on)) return;
  ui.alertBusy = true;
  try {
    if (!ui.alertMem) { try { ui.alertMem = JSON.parse(localStorage.getItem('gd.alertMem') || 'null') || emptyMemory(); } catch { ui.alertMem = emptyMemory(); } }
    const prices = await majorPrices(rules);
    for (const [ca, px] of Object.entries(ui.livePx || {})) prices['coin:' + ca] = px;
    const now = Date.now();
    const d = new Date(now);
    const t = ui.betsDoc?.totals;
    const ctx = { prices, markets: state?.kalshiBoard?.markets || [], decay: sheetDecayRaw(), picks: (ui.coinWatch?.picks || []).filter((p) => p?.ca), recap: t && Number.isFinite(t.todayNet) ? { net: t.todayNet, n: t.todayN || 0 } : null, localDay: dayKey(now, localOffset()), localHour: d.getHours() };
    const res = evaluateAlerts(rules, ctx, ui.alertMem, now);
    ui.alertMem = res.memory;
    if (res.events.length) {
      ui.inbox = addToInbox(inbox(), res.events);
      paintBell();
      const away = document.hidden || !document.hasFocus();
      for (const e of res.events) {
        if (away && e.notify && 'Notification' in window && Notification.permission === 'granted') {
          const opts = { body: e.body, tag: e.id, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png' };
          try { const reg = await navigator.serviceWorker?.getRegistration(); if (reg) await reg.showNotification(e.title, opts); else new Notification(e.title, opts); } catch { /* inbox still has it */ }
        }
      }
      if (!away) toast({ text: res.events.length === 1 ? `${res.events[0].title}` : `${res.events.length} new alerts in the inbox.`, key: 'alert' });
      if (ui.sheetKey === 'alerts') refreshAlerts();
    }
    saveAlerts();
  } finally { ui.alertBusy = false; }
}
function notifyState() {
  if (!('Notification' in window)) return 'unsupported';
  return Notification.permission;
}
function alertsHtml() {
  const list = inbox();
  const rules = alertRules();
  const tab = ui.alertTab || 'inbox';
  const ns = notifyState();
  const nsLine = ns === 'granted' ? 'System notifications are on for this browser while Questpenny is open.' : ns === 'denied' ? 'This browser blocked notifications. Alerts still land in this inbox.' : ns === 'unsupported' ? 'This browser has no notifications. Alerts land in this inbox.' : '<button type="button" class="btn" data-al-perm>Allow notifications</button> Only while Questpenny is open.';
  const picks = (ui.coinWatch?.picks || []).filter((p) => p?.ca).slice(0, 12);
  const inboxHtml = list.length ? `<ul class="al-list">${list.map((e) => `<li class="${e.read ? '' : 'is-new'}"><b>${esc(e.title)}</b><p>${esc(e.body)}</p><time>${esc(new Date(e.at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }))}</time></li>`).join('')}</ul><div class="ctl-act"><button type="button" class="btn" data-al-read>Mark all read</button><button type="button" class="btn dng" data-al-clear>Clear inbox</button></div>` : '<div class="empty-state" role="status"><span class="es-ic" aria-hidden="true">🔔</span><b>No alerts yet</b><p>Turn on a rule, or follow a paper bot, and alerts land here. Alerts never place or size a bet.</p></div>';
  const rulesHtml = `<ul class="al-rules">${rules.map((r) => `<li><span><b>${esc(ALERT_TYPES[r.type])}</b><small>${esc(ruleText(r))}</small></span>${r.type === 'price' ? `<button type="button" class="linkbtn" data-al-del="${esc(r.id)}" aria-label="Delete ${esc(ruleText(r))}">Delete</button>` : ''}<label class="sw"><input type="checkbox" role="switch" data-al-on="${esc(r.id)}" ${r.on ? 'checked' : ''}${DEMO ? ' disabled' : ''}><span class="sr">${esc(ruleText(r))}</span><i aria-hidden="true"></i></label></li>`).join('')}</ul>
    <form class="al-add" data-al-add><h3>Add a price alert</h3><div class="al-row"><select name="target" aria-label="What"><option value="BTC">BTC</option><option value="ETH">ETH</option><option value="SOL">SOL</option>${picks.map((p) => `<option value="coin:${esc(p.ca)}">$${esc(p.symbol)}</option>`).join('')}</select><select name="op" aria-label="Direction"><option value="above">goes above</option><option value="below">goes below</option></select><input name="level" type="number" step="any" min="0" inputmode="decimal" placeholder="price in $" aria-label="Price level" required><button class="btn pri"${DEMO ? ' disabled' : ''}>Add</button></div></form>
    <section class="al-tune"><h3>Tune</h3><label>Window warning <select data-al-tune="closing-btc:secs">${[...new Set([60, 120, 180, 300, rules.find((r) => r.id === 'closing-btc')?.secs].filter(Boolean))].sort((a, b) => a - b).map((s) => `<option value="${s}" ${rules.find((r) => r.id === 'closing-btc')?.secs === s ? 'selected' : ''}>${Math.round(s / 60)} min before</option>`).join('')}</select></label><label>Coin pick score <select data-al-tune="pick-60:minScore">${[50, 60, 70, 80].map((s) => `<option value="${s}" ${rules.find((r) => r.id === 'pick-60')?.minScore === s ? 'selected' : ''}>${s}+</option>`).join('')}</select></label><label>Recap time <select data-al-tune="recap:hour">${[...new Set([18, 20, 21, 22, 23, rules.find((r) => r.id === 'recap')?.hour].filter((h) => Number.isFinite(h)))].sort((a, b) => a - b).map((h) => `<option value="${h}" ${rules.find((r) => r.id === 'recap')?.hour === h ? 'selected' : ''}>${((h + 11) % 12) + 1}${h < 12 ? 'am' : 'pm'}</option>`).join('')}</select></label></section>`;
  return `<div class="alsh"><h2 id="sheetTitle" class="ctl-h">Alerts</h2>
  <div class="seg al-seg"><button type="button" data-al-tab="inbox" class="${tab === 'inbox' ? 'on' : ''}">Inbox${unreadCount(list) ? ` (${unreadCount(list)})` : ''}</button><button type="button" data-al-tab="follow" class="${tab === 'follow' ? 'on' : ''}">Following</button><button type="button" data-al-tab="rules" class="${tab === 'rules' ? 'on' : ''}">Rules</button></div>
  <p class="note al-ns">${nsLine}</p>
  ${tab === 'inbox' ? inboxHtml : tab === 'follow' ? followingHtml(list) : rulesHtml}
  <p class="sh-note">Checked in this browser every 15 seconds while the app is open. Alerts never place or size a bet. Push with the app closed needs a runner change; see docs/ALERTS.md.</p></div>`;
}
function openAlerts() {
  openSheet(alertsHtml(), 'alerts');
  bindAlerts();
  if ((ui.alertTab || 'inbox') === 'inbox') setTimeout(() => { if (ui.sheetKey !== 'alerts') return; ui.inbox = inbox().map((e) => ({ ...e, read: true })); saveAlerts(); paintBell(); }, 1500);
}
function refreshAlerts() { const b = $('#sheetBody'); if (!b || ui.sheetKey !== 'alerts') return; b.innerHTML = alertsHtml(); bindAlerts(); }
function setRules(next, msg) {
  if (DEMO) { toast({ text: 'Demo view. Changes are off.' }); return; }
  ui.alertRules = cleanRules(next);
  saveAlerts(); refreshAlerts();
  if (msg) toast({ text: msg, key: 'alert' });
  checkAlerts();
}
function bindAlerts() {
  const body = $('#sheetBody');
  body.querySelectorAll('[data-al-tab]').forEach((b) => (b.onclick = () => { ui.alertTab = b.dataset.alTab; refreshAlerts(); }));
  body.querySelectorAll('[data-al-on]').forEach((el) => (el.onchange = async () => {
    if (el.checked && notifyState() === 'default') { try { await Notification.requestPermission(); } catch { /* inbox only */ } }
    setRules(alertRules().map((r) => (r.id === el.dataset.alOn ? { ...r, on: el.checked } : r)), el.checked ? 'Alert on. It checks while the app is open.' : 'Alert off.');
  }));
  body.querySelectorAll('[data-al-del]').forEach((b) => (b.onclick = () => setRules(alertRules().filter((r) => r.id !== b.dataset.alDel), 'Alert deleted.')));
  body.querySelectorAll('[data-al-tune]').forEach((el) => (el.onchange = () => { const [id, k] = el.dataset.alTune.split(':'); setRules(alertRules().map((r) => (r.id === id ? { ...r, [k]: Number(el.value) } : r))); }));
  const add = body.querySelector('[data-al-add]');
  if (add) add.onsubmit = (e) => {
    e.preventDefault();
    const sel = add.target;
    const target = sel.value;
    const label = target.startsWith('coin:') ? sel.options[sel.selectedIndex].text : '';
    const rule = cleanRule({ id: `price-${Date.now().toString(36)}`, type: 'price', target, op: add.op.value, level: add.level.value, label });
    if (!rule) { toast({ text: 'Enter a price above zero.' }); return; }
    ui.alertTab = 'rules';
    setRules([...alertRules(), rule], `Added: ${ruleText(rule)}.`);
  };
  const perm = body.querySelector('[data-al-perm]');
  if (perm) perm.onclick = async () => { try { await Notification.requestPermission(); } catch { /* none */ } refreshAlerts(); };
  const rd = body.querySelector('[data-al-read]');
  if (rd) rd.onclick = () => { ui.inbox = inbox().map((e) => ({ ...e, read: true })); saveAlerts(); paintBell(); refreshAlerts(); };
  bindFollow(body);
  body.querySelectorAll('[data-tabjump]').forEach((b) => (b.onclick = () => { closeSheet(); ui.tab = b.dataset.tabjump; render(); window.scrollTo(0, 0); }));
  const cl = body.querySelector('[data-al-clear]');
  if (cl) cl.onclick = () => { ui.inbox = []; saveAlerts(); paintBell(); refreshAlerts(); };
}

// Call it: the trainer at the front of the Desk.
function callItCard() {
  const board = state?.kalshiBoard;
  const now = Date.now();
  const book = loadTrainer();
  const market = pickCallMarket(board?.markets, now);
  const stale = board ? quoteAge(board.fetchedAt, now).stale : false;
  const last = (book.closed || []).filter((r) => r.won != null).sort((a, b) => (b.settledAt || 0) - (a.settledAt || 0))[0] || null;
  return callItHtml({ market: board ? market : null, book, streak: callStreak(book, now, localOffset()), side: ui.ciSide || '', conf: Number(ui.ciConf) || 65, now, stale, last });
}
function bindCallIt(root) {
  root.querySelectorAll('[data-ci-side]').forEach((b) => (b.onclick = () => { ui.ciSide = ui.ciSide === b.dataset.ciSide ? '' : b.dataset.ciSide; haptic(8); render(); }));
  root.querySelectorAll('[data-ci-conf]').forEach((b) => (b.onclick = () => { ui.ciConf = b.dataset.ciConf; haptic(6); render(); }));
  root.querySelectorAll('[data-ci-go]').forEach((b) => (b.onclick = () => {
    if (!live) return;
    if (ui.ciSide !== 'yes' && ui.ciSide !== 'no') return toast({ text: 'Pick Up or Down first.' });
    const market = (live.kalshiBoard?.markets || []).find((m) => m.ticker === b.dataset.ciGo);
    if (!market) return toast({ text: 'That window is not in the snapshot.' });
    const book = loadTrainer();
    const res = placeTrainerCall(book, market, ui.ciSide, Number(ui.ciConf) || 65, Date.now(), { fetchedAt: live.kalshiBoard?.fetchedAt, spots: live.spots || {}, prev: live.arenaQuotes || {} });
    if (!res.ok) return toast({ text: res.reason });
    saveTrainer();
    ui.ciSide = '';
    haptic([10, 20, 10]);
    toast({ text: `Called ${res.call.side === 'yes' ? 'Up' : 'Down'}. Scored when the window settles. Size stays $2.` });
    if (res.levelUp) burst('level');
    render();
  }));
}
function bindR6(root) {
  bindCalendar(root);
  bindCallIt(root);
  bindReplay(root);
  const ko = root.querySelector('#killOff'); if (ko) ko.onclick = () => { setBets({ killSwitch: false }, true); toast({ text: 'Kill switch off. Paper lines can open again.', key: 'bets' }); };
  root.querySelectorAll('[data-market-sheet]').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); openMarketSheet(b.dataset.marketSheet); }));
}

// Live readiness, shown in Settings. Always "not ready": live is off.
function liveForward() {
  // The checklist is per bot: the counted bot closest to proof (best 90%
  // lower bound with 30+ lines, else the most lines).
  const by = new Map();
  for (const l of ui.lines || []) if (l.counted) { const a = by.get(l.bot) || []; a.push(l); by.set(l.bot, a); }
  if (!by.size) return ui.betsDoc?.totals ? { n: 0 } : null;
  const off = localOffset();
  const g = gateSummary(ui.focus);
  const stats = [...by.entries()].map(([bot, ls]) => {
    const n = ls.length;
    const mean = ls.reduce((a, l) => a + l.pnl, 0) / n;
    const sd = Math.sqrt(ls.reduce((a, l) => a + (l.pnl - mean) ** 2, 0) / Math.max(1, n - 1));
    return { bot, n, mean, lo: mean - 1.645 * sd / Math.sqrt(n), days: new Set(ls.map((l) => dayKey(l.t, off))).size, graduated: !!(g.total && g.passed) };
  });
  const ok = stats.filter((x) => x.n >= 30).sort((a, b) => b.lo - a.lo);
  return ok[0] || stats.sort((a, b) => b.n - a.n)[0];
}
function liveReadyHtml() {
  if (!ui.lines) loadLines();
  const f = liveForward();
  const r = liveReadiness({ forward: f });
  const m = resolveMode('live');
  return `<div class="card live-ready"><h2>Trading mode <b class="tk-mode">${esc(m.mode.toUpperCase())} · LIVE OFF</b></h2><p class="note">${esc(m.reason)}</p><p class="note">Live readiness: ${r.met} of ${r.total}. ${f?.bot ? `Closest bot: <b>${esc(f.bot)}</b>. ` : ''}Counted forward lines only, recorded $2, after fees.</p><ul class="lr-list">${r.items.map((i) => `<li class="${i.met ? 'is-ok' : ''}"><span class="lr-ic" aria-hidden="true">${i.met ? '✓' : '○'}</span><span><b>${esc(i.label)}</b><small>${esc(i.detail || '')}</small></span></li>`).join('')}</ul><p class="note">Live money stays off until every line is checked; the last three need work outside this app. Nothing here can place a real order.</p></div>`;
}

setInterval(checkAlerts, 15e3);
setTimeout(() => { paintBell(); checkAlerts(); }, 4000);
document.getElementById('bellBtn')?.addEventListener('click', () => openAlerts());

// ===================== Money hub 2.0: Home, Grow, Learn, Me =====================
// Money hub data stays on this device (localStorage). Rates are fetched from
// keyless public APIs and cached for 30 minutes; nothing here moves money.
function readJson(key, fb) { try { const v = JSON.parse(localStorage.getItem(key) || 'null'); return v ?? fb; } catch { return fb; } }
function accounts() { if (!ui.accounts) ui.accounts = readJson('gd.accounts', []).map((a) => cleanAccount(a)); return ui.accounts; }
function saveAccounts() { localStorage.setItem('gd.accounts', JSON.stringify(ui.accounts || [])); }
function goals() { if (!ui.goals) ui.goals = readJson('gd.goals', []).map((g) => cleanGoal(g)); return ui.goals; }
function saveGoals() { localStorage.setItem('gd.goals', JSON.stringify(ui.goals || [])); }
function goalRows() { const accts = accounts(); return goals().map((g) => ({ ...g, p: goalProgress(g, accts) })); }

const RATES_TTL = 30 * 60e3;
function loadRates(force) {
  if (!ui.rates) ui.rates = readJson('gd.rates', null) || {};
  const r = ui.rates;
  if (ui.ratesBusy || (!force && r.at && Date.now() - r.at < RATES_TTL)) return;
  ui.ratesBusy = true;
  const json = (u) => fetch(u, { cache: 'no-store' }).then((x) => (x.ok ? x.json() : null)).catch(() => null);
  const text = (u) => fetch(u, { cache: 'no-store' }).then((x) => (x.ok ? x.text() : '')).catch(() => '');
  const local = (f) => json(`data/${f}?v=${Math.floor(Date.now() / 600e3)}`);
  const now = new Date();
  const prevMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 15));
  const curve = text(CURVE_URL(yyyymm(now))).then((x) => parseCurveXml(x) || text(CURVE_URL(yyyymm(prevMonth))).then(parseCurveXml));
  // The repo's own files paint first; the public APIs fill in as they land.
  Promise.all([local('rates-curated.json'), local('yields.json')]).then(([cur, y]) => {
    ui.rates = { ...(ui.rates || {}), curated: cur || r.curated || null, yields: y || r.yields || null };
    if (['hub', 'grow', 'save'].includes(ui.tab)) softRender();
  });
  Promise.all([curve, json(IBOND_URL), json(AUCTIONS_URL), json(CPI_URL)]).then(([c, ib, au, cpi]) => {
    const cur = ui.rates || {};
    const next = { ...cur, at: Date.now(), curve: c || r.curve || null, ibond: parseIbond(ib) || r.ibond || null, auctions: au ? parseAuctions(au) : r.auctions || [], cpi: parseCpi(cpi) || (Number.isFinite(r.cpi?.yoy) ? r.cpi : null) };
    next.live = c || ib ? 'ok' : 'error';
    if (!c && !ib && !cpi) next.at = Date.now() - RATES_TTL + 2 * 60e3; // retry in 2 minutes
    ui.rates = next;
    try { localStorage.setItem('gd.rates', JSON.stringify(next)); } catch { /* full */ }
  }).finally(() => { ui.ratesBusy = false; if (['hub', 'grow', 'save'].includes(ui.tab)) softRender(); });
}
function loadReturns() {
  if (ui.returns || ui.returnsBusy) return;
  ui.returnsBusy = true;
  fetch('data/returns.json').then((x) => (x.ok ? x.json() : null)).then((d) => { ui.returns = d; }).catch(() => {}).finally(() => { ui.returnsBusy = false; if (ui.tab === 'grow') render(); });
}
// Grow > Portfolios: paper baskets valued on data/portfolio-prices.json (real
// daily closes from the runner). Saved in localStorage only; nothing trades.
const RIDE_FLOOR = 1000;
function loadSpotCandles() {
  if (ui.spot || ui.spotBusy || ui.spotFailed) return;
  ui.spotBusy = true;
  fetch(`data/spot-candles.json?v=${Math.floor(Date.now() / 600e3)}`, { cache: 'no-store' }).then((x) => (x.ok ? x.json() : null)).then((d) => { if (d && d.closes && typeof d.closes === 'object') ui.spot = d; else ui.spotFailed = true; }).catch(() => { ui.spotFailed = true; }).finally(() => { ui.spotBusy = false; });
}
function loadPortfolioPrices() {
  if (ui.pfPrices || ui.pfBusy || ui.pfFailed) return;
  ui.pfBusy = true;
  fetch(`data/portfolio-prices.json?v=${Math.floor(Date.now() / 600e3)}`, { cache: 'no-store' }).then((x) => (x.ok ? x.json() : null)).then((d) => { if (validPriceDoc(d)) ui.pfPrices = d; else ui.pfFailed = true; }).catch(() => { ui.pfFailed = true; }).finally(() => { ui.pfBusy = false; if (ui.tab === 'grow') render(); });
}
function portfolios() { if (!ui.portfolios) ui.portfolios = readJson('gd.portfolios', []).map((p) => cleanPortfolio(p)).filter((p) => p.holdings.length); return ui.portfolios; }
function savePortfolios() { localStorage.setItem('gd.portfolios', JSON.stringify(ui.portfolios || [])); }
function pfDraft() {
  if (!ui.pfDraft) { const last = ui.pfPrices ? Object.values(ui.pfPrices.tickers).map((e) => e.asOf).sort().pop() : ''; const d = last ? new Date(Date.parse(last) - 365 * 86400e3).toISOString().slice(0, 10) : ''; ui.pfDraft = { name: '', total: '1000', buyDate: d, picks: [] }; }
  return ui.pfDraft;
}
function evenPicks(ts) { const w = ts.length ? Math.floor(100 / ts.length) : 0; return ts.map((t, i) => ({ t, w: i === ts.length - 1 ? 100 - w * (ts.length - 1) : w })); }
function openPfBuilder(err = '') {
  if (!ui.pfPrices) return;
  openSheet(builderSheetHtml(pfDraft(), ui.pfPrices, err), 'pf-new');
  const b = $('#sheetBody');
  const f = b.querySelector('[data-pf-form]');
  const keep = () => { const d = pfDraft(); d.name = f.name.value; d.total = f.total.value; d.buyDate = f.buyDate.value; b.querySelectorAll('[data-pf-w]').forEach((x) => { const p = d.picks.find((q) => q.t === x.dataset.pfW); if (p) p.w = x.value; }); };
  const repaint = () => { const y = b.scrollTop; openPfBuilder(); $('#sheetBody').scrollTop = y; };
  b.querySelectorAll('[data-pf-pick]').forEach((x) => (x.onclick = () => { keep(); const d = pfDraft(); const t = x.dataset.pfPick; const ts = d.picks.some((p) => p.t === t) ? d.picks.map((p) => p.t).filter((q) => q !== t) : [...d.picks.map((p) => p.t), t]; d.picks = evenPicks(ts.slice(0, 12)); haptic(6); repaint(); }));
  b.querySelectorAll('[data-pf-unpick]').forEach((x) => (x.onclick = () => { keep(); const d = pfDraft(); d.picks = evenPicks(d.picks.map((p) => p.t).filter((q) => q !== x.dataset.pfUnpick)); repaint(); }));
  const own = b.querySelector('[data-pf-own]');
  if (own) own.onclick = () => { keep(); const t = cleanTicker(f.own.value); const d = pfDraft(); if (t && !d.picks.some((p) => p.t === t) && d.picks.length < 12) d.picks = evenPicks([...d.picks.map((p) => p.t), t]); repaint(); };
  f.onsubmit = (e) => {
    e.preventDefault();
    if (DEMO) return toast({ text: 'Demo view. Changes are off.' });
    keep();
    const d = pfDraft();
    const total = Number(d.total);
    if (!(total > 0)) return openPfBuilder('Enter a paper buy-in above $0.');
    if (!d.picks.length) return openPfBuilder('Pick at least one ticker.');
    const holdings = splitBuyIn(total, d.picks);
    if (!holdings.length) return openPfBuilder('Give at least one ticker a weight above 0%.');
    const p = cleanPortfolio({ name: d.name.trim() || 'My portfolio', buyDate: d.buyDate, holdings });
    ui.portfolios = [...portfolios(), p]; savePortfolios(); ui.pfDraft = null; haptic(10);
    toast({ text: `Started ${p.name}. Paper money, saved on this device only.` });
    closeSheet(); render();
  };
}
function openPfSheet(id) {
  const p = portfolios().find((x) => x.id === id);
  if (!p || !ui.pfPrices) return;
  openSheet(portfolioSheetHtml(p, ui.pfPrices), 'pf');
  const del = $('#sheetBody').querySelector('[data-pf-del]');
  if (del) del.onclick = () => { if (DEMO) return toast({ text: 'Demo view. Changes are off.' }); ui.portfolios = portfolios().filter((x) => x.id !== id); savePortfolios(); closeSheet(); render(); };
}
function rateRows() { const r = ui.rates || {}; return boardRows({ curve: r.curve, ibond: r.ibond, curated: r.curated, yields: r.yields }); }

function deskSwitchHtml() {
  const seg = segHtml(DESK_SEGS.map((t) => [t, DESK_LABELS[t]]), ui.tab, 'data-desk-seg');
  const extra = [['ladder', 'Bot ladder'], ['train', 'Call it'], ['arena', 'Arena'], ['calendar', 'Calendar'], ['predict', 'Predict'], ['score', 'Scoreboard'], ['more', 'More']];
  return `<nav class="desk-sw" aria-label="Desk pages">${seg}<div class="chips desk-x"><button type="button" class="chip is-coach ${ui.tab === 'coach' ? 'on' : ''}" data-tabjump="coach">◆ Trade coach</button><button type="button" class="chip is-draft" data-draft>✎ Draft a bet</button>${extra.map(([t, l]) => `<button type="button" class="chip ${ui.tab === t ? 'on' : ''}" data-tabjump="${t}">${l}</button>`).join('')}</div></nav>`;
}

function freedomProfile() { if (!ui.freedom) ui.freedom = cleanProfile(readJson(FREEDOM_KEY, {})); return ui.freedom; }
function saveFreedom(p) { ui.freedom = cleanProfile(p); try { localStorage.setItem(FREEDOM_KEY, JSON.stringify(ui.freedom)); } catch { /* full */ } }
function chStore() {
  if (!ui.ch) { const raw = readJson(CH_KEY, null); ui.ch = raw ? cleanChallenges(raw) : migrateOld({}, savingsStore()); }
  return ui.ch;
}
function saveCh(x) { ui.ch = cleanChallenges(x); try { localStorage.setItem(CH_KEY, JSON.stringify(ui.ch)); } catch { /* full */ } }
// Run the result of a check-in: XP pop, haptics and sound, and a full-screen
// moment for milestones. Celebrations queue so two never stack.
function chEvents(id, events) {
  const big = events.find((e) => e.kind === 'complete') || events.find((e) => e.kind === 'milestone');
  if (events.some((e) => e.kind === 'undo')) { haptic(4); return; }
  haptic(big ? [14, 40, 14, 40, 24] : 12); sfx(big ? 'level' : 'coin');
  if (events.some((e) => e.kind === 'freeze-used')) toast({ text: 'Streak freeze used. Your streak is safe.' });
  if (!big) { xpPop(`+${events.find((e) => e.kind === 'xp')?.xp || 10} XP`); return; }
  const run = chStore().active[id]; const p = run && progressOf(id, run); if (!p) return;
  const host = document.createElement('div'); host.innerHTML = celebrateHtml(big, p); const el = host.firstElementChild;
  document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('is-in'));
  const ok = el.querySelector('[data-ch-celeok]'); ok.focus();
  const close = () => { el.classList.remove('is-in'); setTimeout(() => el.remove(), 220); };
  ok.onclick = () => { close(); if (big.kind === 'complete') document.querySelector('.ch-catalog')?.scrollIntoView({ behavior: motionOn() ? 'smooth' : 'auto', block: 'start' }); };
  el.onkeydown = (e) => { if (e.key === 'Escape') close(); };
}
function xpPop(text) {
  if (!motionOn()) return;
  const el = document.createElement('div'); el.className = 'xp-pop'; el.textContent = text; el.setAttribute('aria-hidden', 'true');
  document.body.appendChild(el); setTimeout(() => el.remove(), 1100);
}
function bindChallenges(root) {
  const go = (id, i) => {
    const run = chStore().active[id]; const p = run && progressOf(id, run); if (!p) return;
    const done = run.done.includes(i);
    if (!done && !p.c.amount) { ui.chLog = id; render(); setTimeout(() => document.querySelector(`[data-ch-log="${id}"] input`)?.focus(), 30); return; }
    const r = checkIn(chStore(), id, i); saveCh(r.store); render(); chEvents(id, r.events);
  };
  root.querySelectorAll('[data-ch-go]').forEach((b) => (b.onclick = () => { const id = b.dataset.chGo; const p = progressOf(id, chStore().active[id]); if (p && p.next != null) go(id, p.next); }));
  root.querySelectorAll('[data-ch-step]').forEach((b) => (b.onclick = () => {
    const [id, i] = b.dataset.chStep.split(':'); const n = Number(i);
    const run = chStore().active[id]; const p = run && progressOf(id, run); if (!p) return;
    if (!('chAny' in b.dataset) && !run.done.includes(n) && n !== p.next) { haptic(4); return; }
    go(id, n);
  }));
  root.querySelectorAll('[data-ch-log]').forEach((f) => (f.onsubmit = (e) => {
    e.preventDefault(); const id = f.dataset.chLog; const v = Math.max(0, Number(new FormData(f).get('v')) || 0);
    const p = progressOf(id, chStore().active[id]); if (!p || p.next == null) return;
    const r = checkIn(chStore(), id, p.next, { logged: v }); ui.chLog = null; saveCh(r.store); render(); chEvents(id, r.events);
  }));
  root.querySelectorAll('[data-ch-logcancel]').forEach((b) => (b.onclick = () => { ui.chLog = null; render(); }));
  root.querySelectorAll('[data-ch-start]').forEach((b) => (b.onclick = () => { haptic(10); const r = startChallenge(chStore(), b.dataset.chStart); saveCh(r.store); render(); document.querySelector('.ch-list')?.scrollIntoView({ block: 'start' }); }));
  root.querySelectorAll('[data-ch-startper]').forEach((f) => (f.onsubmit = (e) => { e.preventDefault(); const per = Number(new FormData(f).get('per')) || 0; if (per <= 0) return; const r = startChallenge(chStore(), f.dataset.chStartper, { per }); saveCh(r.store); render(); }));
  root.querySelectorAll('[data-ch-custom]').forEach((f) => (f.onsubmit = (e) => {
    e.preventDefault(); const d = new FormData(f);
    const custom = { name: String(d.get('name') || '').trim() || 'My goal', target: Number(d.get('target')) || 0, steps: Number(d.get('steps')) || 12, unit: String(d.get('unit') || 'week') };
    if (custom.target < 10) return;
    const r = startChallenge(chStore(), 'custom', { custom }); saveCh(r.store); haptic(10); render();
  }));
  root.querySelectorAll('[data-ch-quit]').forEach((b) => (b.onclick = () => { if (!confirm('Stop this challenge? Its check-ins on this device are removed.')) return; saveCh(quitChallenge(chStore(), b.dataset.chQuit)); render(); }));
}
function savingsStore() { if (!ui.savings) ui.savings = cleanSavings(readJson(SAVINGS_KEY, {})); return ui.savings; }
function saveSavings(x) { ui.savings = cleanSavings(x); try { localStorage.setItem(SAVINGS_KEY, JSON.stringify(ui.savings)); } catch { /* full */ } }
function hubView() {
  loadRates();
  const accts = accounts();
  const nw = netWorth(accts);
  const rows = rateRows();
  const r = ui.rates || {};
  const chips = [];
  const best = rows.filter((x) => x.kind === 'cash').sort((a, b) => (b.rateHigh ?? b.rate) - (a.rateHigh ?? a.rate))[0];
  const t3 = curveRate(r.curve, '3M');
  if (t3 != null) chips.push({ k: '3-mo T-bill', v: `${t3.toFixed(2)}%` });
  if (best && best.id !== 't3m') chips.push({ k: 'Best cash', v: `${(best.rateHigh ?? best.rate).toFixed(2)}%` });
  if (Number.isFinite(r.cpi?.yoy)) chips.push({ k: 'Inflation', v: `${r.cpi.yoy.toFixed(1)}%` });
  const t10 = curveRate(r.curve, '10Y');
  if (t10 != null) chips.push({ k: '10-yr', v: `${t10.toFixed(2)}%` });
  const debt = priciestDebt(accts);
  const prof = freedomProfile();
  const plan = freedomPlan(prof, accts);
  const moves = moneyMoves(prof, accts);
  // Home no longer loads the bets snapshot (about 420 KB): the desk P&L lives in the Trading lab.
  const lab = `<button type="button" class="linkish" data-go="desk">Open the Trading lab ›</button>`;
  const roadmap = freedomHeroHtml(plan, { reduced: novaReduced() }) + `<div class="fr-cols">${nextMoveHtml(moves)}${moveLadderHtml(moves)}</div>` + pathCardHtml(plan);
  const quick = quickNavHtml(homeQuick());
  const money = hubHtml({ nw, accounts: accts, goals: goalRows(), brief: { chips, desk: `Paper bots and the trade desk: ${lab}`, date: new Date().toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }) }, deskCard: '', callIt: '', debtTip: debt }).replace('</section>', () => `</section>${novaHomeCardHtml(novaBriefing(novaCtx()))}`);
  return roadmap + quick + money + trustStripHtml();
}
function homeQuick() {
  return [
    ['save', 'brand/save-sm.webp', 'Smart savings', 'Budget, emergency fund, debt payoff'],
    ['earn', 'brand/earn-sm.webp', 'Career paths', 'Real BLS pay and outlook'],
    ['grow', 'brand/invest-sm.webp', 'Invest', 'Rates, portfolios, time machine'],
    ['learn', 'brand/academy-sm.webp', 'Learn & play', 'Lessons and money games'],
    ['desk', 'brand/lab-sm.webp', 'Trading lab', 'Paper bots and the trade desk'],
  ];
}
function saveView() {
  loadRates();
  const accts = accounts();
  const nw = netWorth(accts);
  const st = savingsStore();
  const cur = (ui.rates?.curated?.rows || []);
  const pick = (id) => cur.find((x) => x.id === id);
  const lbl = { hysa: 'Top high-yield savings', mmf: 'Money market funds (avg)', 'cd-top': 'Top 1-year CDs', 'cd-avg': 'National average 12-month CD' };
  const rows = ['hysa', 'mmf', 'cd-top', 'cd-avg'].map(pick).filter(Boolean).map((x) => ({ label: lbl[x.id], rate: Number(x.rate), source: x.source }));
  const acctDebts = accts.filter((a) => a.kind === 'debt' && a.balance > 0).map((a) => ({ name: a.name, balance: a.balance, apr: a.rate ?? 0, min: 0 }));
  const challenges = (ui.save || 'budget') === 'challenges' ? challengesPageHtml(chStore(), { logFor: ui.chLog || null }) : null;
  return saveHtml({ seg: ui.save || 'budget', profile: freedomProfile(), cash: st.cash ?? nw.by.cash, store: st, rates: { hysa: pick('hysa') ? { rate: Number(pick('hysa').rate) } : null, rows }, acctDebts, challenges });
}
function loadCareers() {
  if (ui.careers || ui.careersBusy) return;
  ui.careersBusy = true;
  fetch('data/careers.json').then((r) => (r.ok ? r.json() : null)).catch(() => null).then((d) => { ui.careersBusy = false; if (validCareers(d)) { ui.careers = d; if (ui.tab === 'earn' && !lfTyping()) softRender(); } else ui.careersFailed = true; });
}
function resumeStore() { if (!ui.rsDoc) { try { ui.rsDoc = cleanResume(JSON.parse(localStorage.getItem(RESUME_KEY) || 'null')); } catch { ui.rsDoc = cleanResume(null); } } return ui.rsDoc; }
// Autosave on every edit. The raw (uncleaned) doc is kept while typing so spaces are not eaten mid-word.
function saveResume(r) { ui.rsDoc = cleanResume({ ...r, updated: Date.now() }); try { localStorage.setItem(RESUME_KEY, JSON.stringify(ui.rsDoc)); } catch { /* full */ } }
function loadCareerSkills() {
  if (ui.cskills || ui.cskillsBusy) return;
  ui.cskillsBusy = true;
  fetch('data/career-skills.json').then((r) => (r.ok ? r.json() : null)).catch(() => null).then((d) => { ui.cskillsBusy = false; if (d?.occ) { ui.cskills = d; if (ui.tab === 'earn' && (ui.earn === 'resume' || ui.earn === 'lifepath') && !lfTyping()) softRenderKeep(); } });
}
function careerByTitle(t) { const q = String(t || '').trim().toLowerCase(); return q ? (ui.careers?.rows || []).find((r) => r.title.toLowerCase() === q) || null : null; }
function skillSuggest(r) {
  const row = careerByTitle(r.target);
  const o = row && ui.cskills?.occ?.[row.soc];
  if (!o) return null;
  return { title: row.title, items: [...o.tech.slice(0, 8), ...o.skills.slice(0, 8).map((x) => x[0])] };
}
function resumeView() {
  loadCareerSkills();
  const st = ui.rs || (ui.rs = { mode: 'guided', step: 0, help: '', duties: [] });
  const r = resumeStore();
  const extra = st.mode === 'import' ? importHtml({ parsed: ui.rsImp, busy: ui.rsImpBusy, error: ui.rsImpErr }) : st.mode === 'match' ? matchView() : '';
  return resumeHtml({ mode: st.mode, r, step: st.step, help: st.help, suggest: skillSuggest(r), careers: ui.careers, duties: st.duties, extra });
}
// Career match: all on the device. Nothing from the resume is sent anywhere.
function careerMatch(src = ui.rsMatchSrc || resumeStore(), raw = ui.rsMatchSrc ? ui.rsImpText || '' : '') {
  if (!ui.careers || !ui.cskills || resumeEmpty(src)) return null;
  const profile = extractProfile(src, raw);
  const res = matchCareers(profile, ui.careers, ui.cskills);
  const pay = resumeStore().pay ?? src.pay ?? null;
  let move = null;
  for (const m of res.top.slice(0, 3)) { const mv = raiseMove(m, { currentPay: pay, current: res.current }); if (mv?.kind === 'raise') { move = { ...mv, match: m }; break; } }
  if (!move && res.top[0]) move = { ...raiseMove(res.top[0], { currentPay: pay, current: res.current }), match: res.top[0] };
  if (move) move.lessons = lessonsFor(move.match, move);
  return { profile, res, move, pay };
}
function matchView() {
  loadCareers(); loadCareerSkills();
  const src = ui.rsMatchSrc || resumeStore();
  if (resumeEmpty(src)) return matchHtml({ empty: true });
  const cm = careerMatch(src);
  if (!cm) return matchHtml({ empty: false, ready: false });
  const plan = freedomPlan(freedomProfile(), accounts());
  const raise = plan.ready && cm.move?.kind === 'raise' ? raiseEffect(plan, cm.move.save, yearsToTarget) : null;
  const note = ui.rsMatchSrc?.example ? '<p class="rs-warn">Example data: this match is for the sample resume, not yours.</p>' : ui.rsMatchSrc ? '<p class="note">Matching the resume you just imported (not saved yet).</p>' : '';
  return note + matchHtml({ empty: false, ready: true, profile: cm.profile, res: cm.res, move: cm.move, plan: plan.ready ? plan : null, raise, sources: { bls: ui.careers?.sources?.table }, payInput: cm.pay });
}
async function readResumeFile(file) {
  ui.rsImpErr = ''; ui.rsImp = null;
  if (!file) return;
  const kind = kindOf(file.name, file.type);
  if (file.size > IMPORT_MAX_BYTES) { ui.rsImpErr = 'That file is over 5 MB. Try a smaller PDF or paste the text.'; softRenderKeep(); return; }
  if (kind === 'doc') { ui.rsImpErr = 'Old .doc files cannot be read here. Save it as .docx or PDF, or paste the text.'; softRenderKeep(); return; }
  if (!kind) { ui.rsImpErr = 'Use a .pdf, .docx or .txt file, or paste the text.'; softRenderKeep(); return; }
  ui.rsImpBusy = true; softRenderKeep();
  try {
    let text = '';
    if (kind === 'txt') text = await file.text();
    else if (kind === 'docx') text = await docxToText(new Uint8Array(await file.arrayBuffer()));
    else {
      const pdfjs = await import('./vendor/pdfjs/pdf.min.mjs');
      pdfjs.GlobalWorkerOptions.workerSrc = new URL('vendor/pdfjs/pdf.worker.min.mjs', location.href).href;
      text = await pdfToText(new Uint8Array(await file.arrayBuffer()), pdfjs);
    }
    if (String(text).replace(/\s/g, '').length < 40) throw new Error(kind === 'pdf' ? 'No text found. This PDF may be a scanned image. Paste the text instead.' : 'No text found in that file.');
    ui.rsImp = parseResumeText(text); ui.rsImpText = ui.rsImp.text;
    haptic([10, 20, 10]);
  } catch (e) { ui.rsImpErr = e?.message || 'Could not read that file. Paste the text instead.'; }
  ui.rsImpBusy = false; softRenderKeep();
}
function rsPaint() {
  const p = document.querySelector('[data-rs-preview]');
  if (p) p.innerHTML = resumeDocHtml(resumeStore());
  const ck = document.querySelector('.rs-checks');
  if (ck) ck.outerHTML = checksHtml(resumeStore());
}
function rsDownload(name, data, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
function printResume() {
  let el = document.getElementById('rsPrint');
  if (!el) { el = document.createElement('div'); el.id = 'rsPrint'; document.body.appendChild(el); }
  el.innerHTML = resumeDocHtml(resumeStore(), { print: true });
  document.documentElement.classList.add('rs-printing');
  const done = () => { document.documentElement.classList.remove('rs-printing'); window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  window.print();
  setTimeout(done, 1500);
}
function bindResume(root) {
  if (!root || !root.querySelector('.rs')) return;
  const st = ui.rs;
  const edit = (fn) => { saveResume(fn(structuredClone(resumeStore()))); };
  const rerender = () => softRenderKeep();
  root.querySelectorAll('[data-rs-mode]').forEach((b) => (b.onclick = () => { haptic(6); st.mode = b.dataset.rsMode; st.help = ''; render(); window.scrollTo(0, 0); }));
  root.querySelectorAll('[data-rs-f]').forEach((inp) => {
    inp.oninput = () => { const path = inp.dataset.rsF; ui.rsDoc = setPath(resumeStore(), path, inp.value); clearTimeout(ui.rsT); ui.rsT = setTimeout(() => { saveResume(resumeStore()); rsPaint(); }, 250); };
    inp.onchange = () => { clearTimeout(ui.rsT); saveResume(resumeStore()); rsPaint(); if (inp.dataset.rsF === 'target') rerender(); };
  });
  root.querySelectorAll('[data-rs-duty]').forEach((inp) => {
    inp.oninput = () => { st.duties[+inp.dataset.rsDuty] = inp.value; };
    inp.onchange = () => { st.duties[+inp.dataset.rsDuty] = inp.value; rerender(); };
    inp.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); st.duties[+inp.dataset.rsDuty] = inp.value; rerender(); } };
  });
  root.querySelectorAll('[data-rs-help]').forEach((b) => (b.onclick = () => { haptic(6); st.help = st.help === b.dataset.rsHelp ? '' : b.dataset.rsHelp; rerender(); }));
  root.querySelectorAll('[data-rs-use]').forEach((b) => (b.onclick = () => { haptic([8, 16, 8]); edit((r) => setPath(r, b.dataset.rsUse, b.dataset.rsVal)); st.help = ''; rerender(); toast({ text: 'Bullet updated. Swap the [brackets] for your real numbers.' }); }));
  root.querySelectorAll('[data-rs-push]').forEach((b) => (b.onclick = () => {
    haptic([8, 16, 8]);
    edit((r) => { if (!r.exp.length) r.exp.push({ title: '', org: '', where: '', start: '', end: '', bullets: [] }); const list = getPath(r, b.dataset.rsPush) || []; if (!list.includes(b.dataset.rsVal)) list.push(b.dataset.rsVal); return setPath(r, b.dataset.rsPush, list); });
    rerender();
  }));
  root.querySelectorAll('[data-rs-add]').forEach((b) => (b.onclick = () => {
    haptic(6);
    const path = b.dataset.rsAdd;
    const blank = { exp: { title: '', org: '', where: '', start: '', end: '', bullets: [] }, edu: { school: '', degree: '', field: '', year: '' }, certs: { name: '', org: '', year: '' } }[path];
    edit((r) => { const list = getPath(r, path) || []; list.push(blank ? { ...blank } : ''); return setPath(r, path, list); });
    rerender();
  }));
  root.querySelectorAll('[data-rs-rm]').forEach((b) => (b.onclick = () => {
    haptic(10);
    const keys = b.dataset.rsRm.split('.'); const idx = +keys.pop(); const parent = keys.join('.');
    edit((r) => { const list = getPath(r, parent) || []; list.splice(idx, 1); return setPath(r, parent, list); });
    if (st.help.startsWith(b.dataset.rsRm)) st.help = '';
    rerender();
  }));
  const sf = root.querySelector('[data-rs-skillform]');
  if (sf) sf.onsubmit = (e) => { e.preventDefault(); const add = String(sf.s.value || '').split(/[,;\n]/).map((x) => x.trim()).filter(Boolean); if (!add.length) return; edit((r) => ({ ...r, skills: [...r.skills, ...add] })); rerender(); };
  root.querySelectorAll('[data-rs-skill]').forEach((b) => (b.onclick = () => { haptic(6); edit((r) => ({ ...r, skills: [...r.skills, b.dataset.rsSkill] })); rerender(); }));
  root.querySelectorAll('[data-rs-step]').forEach((b) => (b.onclick = () => {
    haptic(6);
    st.step = Math.max(0, Math.min(GUIDED_STEPS.length - 1, st.step + Number(b.dataset.rsStep)));
    if (GUIDED_STEPS[st.step].id === 'done' && !resumeStore().summary) edit((r) => ({ ...r, summary: summaryDraft(r) }));
    render(); document.querySelector('.rs-guided')?.scrollIntoView({ block: 'start', behavior: novaReduced() ? 'auto' : 'smooth' });
  }));
  root.querySelectorAll('[data-rs-redraft]').forEach((b) => (b.onclick = () => { haptic(8); const d = summaryDraft(resumeStore()); if (!d) { toast({ text: 'Add a job title or a few skills first, then I can draft it.' }); return; } edit((r) => ({ ...r, summary: d })); rerender(); toast({ text: 'Summary drafted from your own answers. Edit it to sound like you.' }); }));
  root.querySelectorAll('[data-rs-tpl]').forEach((b) => (b.onclick = () => { haptic(6); edit((r) => ({ ...r, template: b.dataset.rsTpl })); rerender(); }));
  root.querySelectorAll('[data-rs-export]').forEach((b) => (b.onclick = async () => {
    haptic(8);
    const r = resumeStore(); const k = b.dataset.rsExport;
    if (resumeEmpty(r)) { toast({ text: 'Add some details first.' }); return; }
    if (k === 'pdf') printResume();
    else if (k === 'docx') rsDownload(`${fileBase(r)}.docx`, buildDocx(r), 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    else if (k === 'txt') rsDownload(`${fileBase(r)}.txt`, resumeText(r), 'text/plain');
    else if (k === 'copy') { try { await navigator.clipboard.writeText(resumeText(r)); toast({ text: 'Resume text copied.' }); } catch { toast({ text: 'Copy is blocked here. Use Plain text instead.' }); } }
  }));
  const file = root.querySelector('[data-rs-file]');
  if (file) file.onchange = () => readResumeFile(file.files?.[0]);
  const drop = root.querySelector('[data-rs-drop]');
  if (drop) {
    drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('is-over'); };
    drop.ondragleave = () => drop.classList.remove('is-over');
    drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove('is-over'); readResumeFile(e.dataTransfer?.files?.[0]); };
  }
  root.querySelectorAll('[data-rs-imp]').forEach((b) => (b.onclick = () => {
    haptic(8);
    const k = b.dataset.rsImp;
    if (k === 'paste') { const t = root.querySelector('[data-rs-paste]')?.value || ''; if (t.replace(/\s/g, '').length < 40) { ui.rsImpErr = 'Paste a bit more of your resume first.'; softRenderKeep(); return; } ui.rsImpErr = ''; ui.rsImp = parseResumeText(t); ui.rsImpText = ui.rsImp.text; softRenderKeep(); return; }
    if (!ui.rsImp) return;
    if (k === 'discard') { ui.rsImp = null; ui.rsImpText = ''; ui.rsMatchSrc = null; softRenderKeep(); return; }
    if (k === 'edit') {
      if (!resumeEmpty(resumeStore()) && !confirm('Replace the resume in your builder with the imported one?')) return;
      saveResume({ ...ui.rsImp.resume, template: resumeStore().template, pay: resumeStore().pay });
      ui.rsImp = null; ui.rsMatchSrc = null; st.mode = 'form'; render(); window.scrollTo(0, 0);
      toast({ text: 'Imported into the builder. Check dates and titles, then export.' });
      return;
    }
    if (k === 'match') { ui.rsMatchSrc = ui.rsImp.resume; st.mode = 'match'; render(); window.scrollTo(0, 0); }
  }));
  const pf = root.querySelector('[data-rs-payform]');
  if (pf) pf.onsubmit = (e) => { e.preventDefault(); const v = Number(pf.pay.value); saveResume({ ...resumeStore(), pay: Number.isFinite(v) && v > 0 ? v : null }); haptic(8); softRenderKeep(); };
  root.querySelectorAll('[data-rs-lesson]').forEach((b) => (b.onclick = () => { haptic(8); openLesson(b.dataset.rsLesson); }));
  root.querySelectorAll('[data-rs-example-match]').forEach((b) => (b.onclick = () => { haptic(8); ui.rsMatchSrc = EXAMPLE_RESUME; ui.rsImpText = ''; softRenderKeep(); }));
  root.querySelectorAll('[data-rs-example]').forEach((b) => (b.onclick = () => { haptic(8); saveResume(EXAMPLE_RESUME); st.mode = 'preview'; render(); toast({ text: 'Example data loaded. It is not yours: edit it or delete it anytime.' }); }));
  root.querySelectorAll('[data-rs-del]').forEach((b) => (b.onclick = () => {
    if (!confirm('Delete your resume from this device? This cannot be undone.')) return;
    try { localStorage.removeItem(RESUME_KEY); } catch { /* ignore */ }
    ui.rsDoc = null; ui.rs = { mode: 'guided', step: 0, help: '', duties: [] }; ui.rsMatchSrc = null; ui.rsImp = null; ui.rsImpText = '';
    haptic(14); render(); toast({ text: 'Resume deleted from this device.' });
  }));
}
// ---------- Nova life path (all on the device) ----------
function lpStore() { if (!ui.lp) { try { ui.lp = cleanLifePath(JSON.parse(localStorage.getItem(LP_KEY) || 'null')); } catch { ui.lp = cleanLifePath(null); } } return ui.lp; }
function saveLp(x) { ui.lp = cleanLifePath({ ...x, updated: Date.now() }); try { localStorage.setItem(LP_KEY, JSON.stringify(ui.lp)); } catch { /* full */ } }
const lfTyping = () => ui.tab === 'earn' && ui.earn === 'lifepath' && (ui.lfEdit || !hasAnswers(lpStore()));
function lifePathView() {
  loadCareers(); loadCareerSkills();
  const lp = lpStore(); const ready = !!(ui.careers && ui.cskills);
  const ranked = ready && hasAnswers(lp) ? rankPaths(lp, ui.careers, ui.cskills) : null;
  return lifePathHtml({ lp: ui.lfDraft || lp, ranked, ready, editing: !!ui.lfEdit, jobs: ui.lfJobs || 1, resumeHas: !resumeEmpty(resumeStore()) });
}
function lfFormData(f) {
  const d = new FormData(f); const work = [];
  for (let i = 0; i < 4; i++) if (d.has(`w${i}title`)) work.push({ title: d.get(`w${i}title`), org: d.get(`w${i}org`), years: d.get(`w${i}years`) === '' ? null : Number(String(d.get(`w${i}years`)).replace(',', '.')), did: d.get(`w${i}did`) });
  return { work, school: d.get('school'), field: d.get('field'), enjoy: d.get('enjoy'), goals: d.getAll('goal'), location: d.get('location') };
}
function bindLifePath(root) {
  const f = root.querySelector('[data-lf-form]');
  if (f) {
    f.onsubmit = (e) => {
      e.preventDefault();
      const x = cleanLifePath(lfFormData(f));
      if (!hasAnswers(x)) { toast({ text: 'Add one job, a field of study, or what you enjoy, and Nova can suggest paths.' }); f.querySelector('input,textarea')?.focus(); return; }
      saveLp(x); ui.lfEdit = false; ui.lfDraft = null; ui.lfJobs = 1; haptic([10, 20, 10]); sfx('level'); burst('level'); render(); window.scrollTo(0, 0);
    };
    root.querySelector('[data-lf-addjob]')?.addEventListener('click', () => { ui.lfDraft = lfFormData(f); ui.lfJobs = Math.min(4, (ui.lfDraft.work.length || 1) + 1); ui.lfEdit = true; softRenderKeep(); root.querySelector(`[name="w${ui.lfJobs - 1}title"]`)?.focus(); });
    root.querySelector('[data-lf-cancel]')?.addEventListener('click', () => { ui.lfEdit = false; ui.lfDraft = null; render(); window.scrollTo(0, 0); });
  }
  root.querySelector('[data-lf-edit]')?.addEventListener('click', () => { ui.lfEdit = true; ui.lfDraft = null; render(); window.scrollTo(0, 0); });
  root.querySelector('[data-lf-clear]')?.addEventListener('click', () => { if (!confirm('Clear your life path answers from this device?')) return; try { localStorage.removeItem(LP_KEY); } catch { /* private mode */ } ui.lp = null; ui.lfEdit = false; ui.lfDraft = null; render(); });
  root.querySelectorAll('[data-lf-resume]').forEach((b) => (b.onclick = () => {
    const row = (ui.careers?.rows || []).find((r) => r.soc === b.dataset.lfResume); if (!row) return;
    saveResume(mergeIntoResume(resumeStore(), lpStore(), row.title));
    ui.earn = 'resume'; ui.rs = { mode: 'guided', step: 0, help: '', duties: [] };
    haptic(8); render(); window.scrollTo(0, 0);
    toast({ text: `Resume started for ${row.title.toLowerCase()}. Add numbers where you see [#].` });
  }));
}
function earnView() {
  if (ui.earn === 'lifepath') return earnHtml({ seg: 'lifepath', doc: ui.careers || null, custom: lifePathView() });
  loadCareers();
  const plan = freedomPlan(freedomProfile(), accounts());
  if (ui.earn === 'resume') return earnHtml({ seg: 'resume', doc: ui.careers || null, custom: resumeView() });
  return earnHtml({ seg: ui.earn || 'explore', doc: ui.careers || null, filters: ui.erf || {}, raise: plan.ready ? raiseEffect(plan, 300, yearsToTarget) : null });
}
function openFreedomSheet() {
  openSheet(profileSheetHtml(freedomProfile()));
  const f = document.querySelector('[data-fr-form]');
  if (f) f.onsubmit = (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(f));
    saveFreedom({ ...d, example: false });
    haptic(10); closeSheet(); render(); toast({ text: 'Roadmap saved on this device.' });
  };
}
function goMove(id) {
  const m = moneyMoves(freedomProfile(), accounts()).moves.find((x) => x.id === id);
  if (!m) return;
  if (m.id === 'budget' && !moneyMoves(freedomProfile(), accounts()).moves[0].done) { openFreedomSheet(); return; }
  if (m.go.tab === 'learn' && m.go.lesson) { ui.tab = 'learn'; render(); window.scrollTo(0, 0); openLesson(m.go.lesson); return; }
  ui.tab = m.go.tab; if (m.go.seg) ui.save = m.go.seg; render(); window.scrollTo(0, 0);
}
function bindFreedom(root) {
  if (!root) return;
  root.querySelectorAll('[data-fr]').forEach((b) => (b.onclick = () => {
    haptic(8);
    const k = b.dataset.fr;
    if (k === 'setup') openFreedomSheet();
    else if (k === 'example') { saveFreedom(EXAMPLE_PROFILE); render(); toast({ text: 'Example numbers loaded. They are not yours: edit or clear them anytime.' }); }
    else if (k === 'clear') { saveFreedom({}); render(); }
  }));
  root.querySelectorAll('[data-fr-go]').forEach((b) => (b.onclick = () => { haptic(6); goMove(b.dataset.frGo); }));
  root.querySelectorAll('[data-mv-go]').forEach((b) => (b.onclick = () => {
    haptic(6);
    const m = moneyMovesList({ ...investInputs() }).find((x) => x.id === b.dataset.mvGo) || { go: { tab: b.dataset.mvGo === 'debt' ? 'save' : 'grow', seg: b.dataset.mvGo === 'debt' ? 'debt' : 'rates' } };
    const g = m.go;
    if (g.tab === 'save') ui.save = g.seg; else if (g.tab === 'grow') ui.grow = g.seg;
    ui.tab = g.tab; render(); window.scrollTo(0, 0);
  }));
  root.querySelectorAll('[data-earn-seg]').forEach((b) => (b.onclick = () => { haptic(6); ui.earn = b.dataset.earnSeg; render(); }));
  root.querySelectorAll('[data-er-cat]').forEach((b) => (b.onclick = () => { haptic(6); ui.erf = { ...(ui.erf || {}), cat: b.dataset.erCat }; render(); }));
  root.querySelectorAll('[data-er-sel]').forEach((el) => (el.onchange = () => { ui.erf = { ...(ui.erf || {}), [el.dataset.erSel]: el.value }; render(); }));
  const erq = root.querySelector('[data-er-q]');
  if (erq) erq.oninput = () => { ui.erf = { ...(ui.erf || {}), q: erq.value }; clearTimeout(ui.erqT); ui.erqT = setTimeout(() => { const pos = erq.selectionStart; render(); const n = document.querySelector('[data-er-q]'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } }, 180); };
  root.querySelectorAll('[data-career]').forEach((b) => (b.onclick = () => { haptic(6); const r = ui.careers?.rows.find((x) => x.soc === b.dataset.career); openSheet(careerSheetHtml(r, ui.careers)); }));
  root.querySelectorAll('[data-save-seg]').forEach((b) => (b.onclick = () => { haptic(6); ui.save = b.dataset.saveSeg; render(); }));
  root.querySelectorAll('[data-sv-in]').forEach((inp) => (inp.onchange = () => {
    const k = inp.dataset.svIn; const v = inp.value === '' ? null : Number(inp.value);
    if (k === 'takeHome' || k === 'spend') saveFreedom({ ...freedomProfile(), [k]: v, example: false });
    else saveSavings({ ...savingsStore(), [k]: v });
    softRenderKeep(k);
  }));
  root.querySelectorAll('[data-sv-months]').forEach((b) => (b.onclick = () => { saveSavings({ ...savingsStore(), months: Number(b.dataset.svMonths) }); render(); }));
  root.querySelectorAll('[data-sv-step]').forEach((b) => (b.onclick = () => {
    const [id, i] = b.dataset.svStep.split(':');
    const before = savingsStore().challenges[id]?.done.length || 0;
    saveSavings(toggleStep(savingsStore(), id, Number(i)));
    const after = savingsStore().challenges[id]?.done.length || 0;
    const c = CHALLENGES.find((x) => x.id === id);
    haptic(after > before ? 10 : 4);
    if (after > before && c && after === c.steps) { burst('level'); toast({ text: `${c.title} complete. That habit is yours now.` }); }
    render();
  }));
  root.querySelectorAll('[data-sv-kept]').forEach((f) => (f.onsubmit = (e) => {
    e.preventDefault(); const id = f.dataset.svKept; const v = Number(new FormData(f).get('v')) || 0; if (v <= 0) return;
    const st = savingsStore(); const cur = st.challenges[id] || { started: Date.now(), done: [], kept: 0 };
    saveSavings({ ...st, challenges: { ...st.challenges, [id]: { ...cur, kept: (cur.kept || 0) + v } } }); haptic(8); render();
  }));
  root.querySelectorAll('[data-sv-adddebt]').forEach((f) => (f.onsubmit = (e) => {
    e.preventDefault(); const d = Object.fromEntries(new FormData(f)); const st = savingsStore();
    saveSavings({ ...st, debts: [...st.debts, { name: d.name, balance: Number(d.balance), apr: Number(d.apr), min: Number(d.min) || 0 }] }); haptic(8); render();
  }));
  root.querySelectorAll('[data-sv-deldebt]').forEach((b) => (b.onclick = () => { const st = savingsStore(); saveSavings({ ...st, debts: st.debts.filter((_, i) => i !== Number(b.dataset.svDeldebt)) }); render(); }));
}
function softRenderKeep() { const y = window.scrollY; render(); window.scrollTo(0, y); }

function labBannerHtml() {
  return '<button type="button" class="lab-banner" data-go="desk"><img src="brand/lab-sm.webp" alt="" width="480" height="268" loading="lazy" decoding="async"><span><b>Trading lab</b><small>Paper bots, prediction bets, coins and the trade coach</small></span><em>PAPER</em></button>';
}
const GROW_TABS = [['today', "Today's picks"], ['moves', 'Money moves'], ['analyst', 'Analyst'], ['rates', 'Rate board'], ['portfolios', 'Portfolios'], ['time', 'Time Machine'], ['avenues', 'Avenues']];
function investInputs() {
  loadRates(); loadPortfolioPrices(); loadReturns();
  const r = ui.rates || {};
  const cur = r.curated?.rows || [];
  const num = (id) => { const x = cur.find((y) => y.id === id); return x ? Number(x.rate) : null; };
  return { hysa: num('hysa'), cardApr: num('card-apr'), t3m: curveRate(r.curve, '3M'), t10y: curveRate(r.curve, '10Y'), cpiYoy: Number.isFinite(r.cpi?.yoy) ? r.cpi.yoy : null, priceDoc: ui.pfPrices || null, lr: longRun(ui.returns) };
}
// Today's picks: data/market-brief.json is refreshed by a weekday routine; the service worker serves it network-first.
const MB_KEY = 'gd.mbrief';
function loadMarketBrief(force) {
  if (!ui.mbInit) { ui.mbInit = true; ui.mb = cleanBrief(readJson(MB_KEY, null)); ui.mbStatus = ui.mb ? 'ready' : 'loading'; }
  if (ui.mbBusy || (!force && ui.mbAt && Date.now() - ui.mbAt < 300000)) return;
  ui.mbBusy = true;
  fetch(`${BRIEF_URL}?v=${Math.floor(Date.now() / 60000)}`, { cache: 'no-store' }).then((x) => (x.ok ? x.json() : null)).catch(() => null).then((d) => {
    ui.mbBusy = false;
    const b = cleanBrief(d);
    const before = `${ui.mb?.asOf}|${ui.mbStatus}`;
    if (b) { ui.mb = b; ui.mbStatus = 'ready'; ui.mbAt = Date.now(); try { localStorage.setItem(MB_KEY, JSON.stringify(d)); } catch {} } else { ui.mbAt = Date.now() - 270000; ui.mbStatus = ui.mb ? 'offline' : 'error'; }
    if (before !== `${ui.mb?.asOf}|${ui.mbStatus}` && ui.tab === 'grow' && ['today', 'moves'].includes(ui.grow || 'moves')) render();
  });
}
function marketWatch() { if (!ui.mw) ui.mw = readWatch(localStorage); return ui.mw; }
function bindMarket(root) {
  root.querySelectorAll('[data-mb-watch]').forEach((b) => (b.onclick = () => {
    haptic(6);
    const t = mbTicker(b.dataset.mbWatch); if (!t) return;
    ui.mw = toggleWatch(marketWatch(), t, b.dataset.mbName || '');
    writeWatch(localStorage, ui.mw);
    const y = window.scrollY; render(); window.scrollTo(0, y);
  }));
  root.querySelectorAll('[data-mb-only]').forEach((b) => (b.onclick = () => { haptic(6); ui.mbOnly = b.dataset.mbOnly === '1'; const y = window.scrollY; render(); window.scrollTo(0, y); }));
  root.querySelectorAll('[data-mb-retry]').forEach((b) => (b.onclick = () => { ui.mbStatus = 'loading'; render(); loadMarketBrief(true); }));
}
function growView() {
  const seg = ui.grow || 'moves';
  const tabs = `<div class="seg sv-tabs" role="tablist" aria-label="Invest">${GROW_TABS.map(([k, l]) => `<button type="button" role="tab" data-grow-seg="${k}" class="${seg === k ? 'on' : ''}" aria-selected="${seg === k}">${l}</button>`).join('')}</div>`;
  const top = (seg === 'moves' || seg === 'analyst' ? investHeroHtml() : '') + tabs + labBannerHtml();
  if (seg === 'today') { loadMarketBrief(); return top + marketHtml({ brief: ui.mb, status: ui.mbStatus || 'loading', watch: marketWatch(), only: !!ui.mbOnly }); }
  if (seg === 'moves') { const x = investInputs(); const debt = priciestDebt(accounts()); loadMarketBrief(); return top + marketEntryHtml(ui.mb) + movesHtml(moneyMovesList({ ...x, debt: debt && (debt.rate ?? 0) >= 8 ? debt : null })); }
  if (seg === 'analyst') { const x = investInputs(); const prof = freedomProfile(); return top + analystHtml({ brief: marketBrief(x), lr: x.lr, personal: personalRead({ nw: netWorth(accounts()), profile: prof.takeHome ? prof : null, priciest: priciestDebt(accounts()), hysa: x.hysa, lr: x.lr }), hasProfile: !!prof.takeHome }); }
  if (seg === 'portfolios') { loadPortfolioPrices(); return top + portfoliosHtml({ list: portfolios(), doc: ui.pfPrices, failed: !!ui.pfFailed }); }
  if (seg === 'rates') { loadRates(); const r = ui.rates || {}; return top + rateBoardHtml({ rows: rateRows(), curve: r.curve, cpi: r.cpi, auctions: r.auctions || [], curated: r.curated, yields: r.yields, status: { live: r.live }, open: ui.mhOpen || '' }); }
  if (seg === 'time') { loadReturns(); return top + timeMachineHtml(tmParams(), ui.returns); }
  return top + avenuesHtml({ group: ui.avGroup || 'all', open: ui.mhOpen || '' });
}
function tmParams() { if (!ui.tm) ui.tm = { ...TM_DEFAULT, ...readJson('gd.tm', {}) }; return ui.tm; }

function learnView() {
  const book = loadTrainer();
  const s = callStreak(book, Date.now(), localOffset());
  const summary = academySummary(book);
  return learnSwitch() + academyHtml({ summary, streak: s, xp: book.xp || 0, level: levelOf(book.xp || 0), badges: academyBadges(summary, s), open: ui.acOpen || '', reduced: novaReduced() });
}

// Mascot options (preview only): the pick is stored on this device and changes nothing else.
function mascotPick() { try { return cleanPick(localStorage.getItem(MASCOT_KEY)); } catch { return null; } }
function openMascots() {
  openSheet(mascotSheetHtml(mascotPick(), { reduced: !motionOn() }), 'mascots');
  $('#sheetBody')?.querySelectorAll('[data-ms-pick]').forEach((b) => (b.onclick = () => {
    try { localStorage.setItem(MASCOT_KEY, b.dataset.msPick); } catch { /* private mode */ }
    haptic([10, 20, 10]); sfx('ok');
    const m = MASCOTS.find((x) => x.id === b.dataset.msPick);
    toast({ text: `Saved ${m.name} as your pick. Nothing else changes yet.` });
    const y = $('#sheetBody')?.scrollTop || 0; openMascots(); const sb = $('#sheetBody'); if (sb) sb.scrollTop = y; softRenderKeep();
  }));
}
function meView(st) {
  const on = alertRules().filter((r) => r.on).length;
  return meTopHtml({ alertsOn: on, buyIn: betMoney(ui.bets.defaultBuyIn), mode: resolveMode('live').mode.toUpperCase() }) + r8MeTiles() + mascotTileHtml(mascotPick()) + settingsView(st);
}

// ---- sheets ----
function openAccounts() { openSheet(accountsSheetHtml(accounts(), netWorth(accounts())), 'accounts'); bindMoneySheet(); }
function openGoals() { openSheet(goalsSheetHtml(goalRows()), 'goals'); bindMoneySheet(); }
function refreshMoneySheet() { if (ui.sheetKey === 'accounts') openAccounts(); else if (ui.sheetKey === 'goals') openGoals(); render(); }
function bindMoneySheet() {
  const b = $('#sheetBody');
  const add = b.querySelector('[data-mh-add]');
  if (add) add.onsubmit = (e) => {
    e.preventDefault();
    if (DEMO) return toast({ text: 'Demo view. Changes are off.' });
    const a = cleanAccount({ kind: add.kind.value, name: add.name.value.trim(), balance: add.balance.value, rate: add.rate.value });
    ui.accounts = [...accounts(), a]; saveAccounts(); haptic(10);
    toast({ text: `Added ${a.name}. Saved on this device only.` });
    refreshMoneySheet();
  };
  b.querySelectorAll('[data-mh-del]').forEach((x) => (x.onclick = () => { ui.accounts = accounts().filter((a) => a.id !== x.dataset.mhDel); saveAccounts(); refreshMoneySheet(); }));
  const gadd = b.querySelector('[data-mh-gadd]');
  if (gadd) gadd.onsubmit = (e) => {
    e.preventDefault();
    if (DEMO) return toast({ text: 'Demo view. Changes are off.' });
    const g = cleanGoal({ name: gadd.name.value.trim(), target: gadd.target.value, source: gadd.source.value, startDebt: netWorth(accounts()).debts });
    ui.goals = [...goals(), g]; saveGoals(); haptic(10); refreshMoneySheet();
  };
  const st = b.querySelector('[data-mh-starter]');
  if (st) st.onclick = () => { const debts = netWorth(accounts()).debts; ui.goals = STARTER_GOALS.map((g) => cleanGoal({ ...g, target: g.source === 'debtfree' ? Math.max(1, debts) : g.target, startDebt: debts })); saveGoals(); refreshMoneySheet(); };
  b.querySelectorAll('[data-mh-gdel]').forEach((x) => (x.onclick = () => { ui.goals = goals().filter((g) => g.id !== x.dataset.mhGdel); saveGoals(); refreshMoneySheet(); }));
  b.querySelectorAll('[data-mh-saved]').forEach((x) => (x.onchange = () => { ui.goals = goals().map((g) => (g.id === x.dataset.mhSaved ? cleanGoal({ ...g, saved: x.value }) : g)); saveGoals(); refreshMoneySheet(); }));
}
function openFit() { ui.fitAns ||= readJson('gd.fit', {}); paintFit(); }
function paintFit() {
  const ans = ui.fitAns || {};
  const done = FIT_QUESTIONS.every((q) => ans[q.id] != null);
  openSheet(fitSheetHtml(ans, done ? fitResult(ans) : null), 'fit');
  const b = $('#sheetBody');
  b.querySelectorAll('[data-fit]').forEach((x) => (x.onclick = () => { const [k, v] = x.dataset.fit.split(':'); ui.fitAns = { ...ans, [k]: v }; localStorage.setItem('gd.fit', JSON.stringify(ui.fitAns)); haptic(6); paintFit(); }));
  const back = b.querySelector('[data-fit-back]');
  if (back) back.onclick = () => { const last = [...FIT_QUESTIONS].reverse().find((q) => ans[q.id] != null); if (last) { const n = { ...ans }; delete n[last.id]; ui.fitAns = n; } paintFit(); };
  const reset = b.querySelector('[data-fit-reset]');
  if (reset) reset.onclick = () => { ui.fitAns = {}; localStorage.removeItem('gd.fit'); paintFit(); };
  b.querySelectorAll('[data-fit-av]').forEach((x) => (x.onclick = () => { closeSheet(); ui.tab = 'grow'; ui.grow = 'avenues'; ui.avGroup = 'all'; ui.mhOpen = `av:${x.dataset.fitAv}`; render(); requestAnimationFrame(() => document.querySelector(`[data-av="${x.dataset.fitAv}"]`)?.scrollIntoView({ block: 'center' })); }));
  b.querySelectorAll('[data-fit-lesson]').forEach((x) => (x.onclick = () => openLesson(x.dataset.fitLesson)));
}
// Academy lesson player (R11): cards, then each question; XP on a full pass.
function openLesson(id) {
  const st = playerStart(id);
  if (!st) return;
  ui.lp = st;
  paintLesson();
}
function paintLesson() {
  const st = ui.lp;
  if (!st) return;
  openSheet(lessonPlayerHtml(st, { reduced: novaReduced() }), 'lesson');
  const b = $('#sheetBody');
  const next = b.querySelector('[data-lp-next]');
  if (next) { next.onclick = () => { haptic(6); ui.lp = playerNext(ui.lp); paintLesson(); }; if (!novaReduced()) next.focus({ preventScroll: true }); }
  b.querySelectorAll('[data-lp-pick]').forEach((x) => (x.onclick = () => {
    const book = loadTrainer();
    const res = playerPick(ui.lp, Number(x.dataset.lpPick), book, Date.now());
    ui.lp = res;
    if (res.right) {
      haptic([10, 20, 10]);
      if (res.done) { saveTrainer(); if (res.xp) burst('level'); toast({ text: res.xp ? `Lesson done. +${res.xp} XP and today counts toward your streak.` : 'Lesson passed. Today counts toward your streak.' }); if (ui.tab === 'learn') render(); }
    } else haptic(20);
    paintLesson();
    b.querySelector('.ls-res')?.classList.add(res.right ? 'is-pop' : 'is-shake');
  }));
  const adv = b.querySelector('[data-lp-advance]');
  if (adv) adv.onclick = () => { ui.lp = playerAdvance(ui.lp); paintLesson(); };
  const nl = b.querySelector('[data-lp-nextlesson]');
  if (nl) nl.onclick = () => { const n = academySummary(loadTrainer()).next; if (n) openLesson(n.id); else closeSheet(); };
  const cl = b.querySelector('[data-lp-close]');
  if (cl) cl.onclick = () => closeSheet();
}

function bindR7(root) {
  if (!root) return;
  root.querySelectorAll('[data-desk-seg]').forEach((b) => (b.onclick = () => { haptic(6); ui.tab = b.dataset.deskSeg; render(); }));
  root.querySelectorAll('[data-grow-seg]').forEach((b) => (b.onclick = () => { haptic(6); ui.grow = b.dataset.growSeg; ui.mhOpen = ''; render(); window.scrollTo(0, 0); }));
  bindMarket(root);
  root.querySelectorAll('[data-pf-new]').forEach((b) => (b.onclick = () => openPfBuilder()));
  root.querySelectorAll('[data-pf-open]').forEach((b) => (b.onclick = () => openPfSheet(b.dataset.pfOpen)));
  root.querySelectorAll('[data-mh="accounts"]').forEach((b) => (b.onclick = openAccounts));
  root.querySelectorAll('[data-mh="goals"], [data-mh-goal]').forEach((b) => (b.onclick = openGoals));
  root.querySelectorAll('[data-mh="fit"]').forEach((b) => (b.onclick = openFit));
  root.querySelectorAll('[data-mh-jump]').forEach((b) => (b.onclick = () => { ui.tab = 'grow'; ui.grow = b.dataset.mhJump; render(); window.scrollTo(0, 0); }));
  root.querySelectorAll('[data-mh-desk]').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); ui.tab = b.dataset.mhDesk; render(); window.scrollTo(0, 0); }));
  root.querySelectorAll('[data-mh-open]').forEach((b) => (b.onclick = () => { const k = b.dataset.mhOpen; ui.mhOpen = ui.mhOpen === k ? '' : k; haptic(6); render(); }));
  root.querySelectorAll('[data-av-group]').forEach((b) => (b.onclick = () => { ui.avGroup = b.dataset.avGroup; ui.mhOpen = ''; render(); }));
  root.querySelectorAll('[data-lesson]').forEach((b) => (b.onclick = () => openLesson(b.dataset.lesson)));
  root.querySelectorAll('[data-ac-course]').forEach((b) => (b.onclick = () => { const k = b.dataset.acCourse; ui.acOpen = ui.acOpen === k ? '' : k; haptic(6); render(); }));
  root.querySelectorAll('[data-mh-me]').forEach((b) => (b.onclick = () => {
    const k = b.dataset.mhMe;
    if (k === 'controls') openControls();
    else if (k === 'alerts') openAlerts();
    else if (k === 'live') document.querySelector('.live-ready')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    else { ui.tab = 'more'; render(); window.scrollTo(0, 0); }
  }));
  // Time Machine: sliders repaint only the result so a drag never resets.
  root.querySelectorAll('[data-tm-mode]').forEach((b) => (b.onclick = () => { tmParams().mode = b.dataset.tmMode; localStorage.setItem('gd.tm', JSON.stringify(ui.tm)); render(); }));
  root.querySelectorAll('[data-tm-asset]').forEach((b) => (b.onclick = () => { tmParams().asset = b.dataset.tmAsset; localStorage.setItem('gd.tm', JSON.stringify(ui.tm)); render(); }));
  root.querySelectorAll('[data-tm]').forEach((el) => (el.oninput = () => {
    const p = tmParams();
    p[el.dataset.tm] = Number(el.value);
    const out = $('#tmOut'); if (out && ui.returns) out.innerHTML = tmOutHtml(p, ui.returns);
    const lbl = root.querySelector(`[data-tm-v="${el.dataset.tm}"]`);
    if (lbl) { const tmp = document.createElement('div'); tmp.innerHTML = tmControlsHtml(p, ui.returns); const fresh = tmp.querySelector(`[data-tm-v="${el.dataset.tm}"]`); if (fresh) lbl.textContent = fresh.textContent; }
    clearTimeout(ui.tmSave); ui.tmSave = setTimeout(() => localStorage.setItem('gd.tm', JSON.stringify(p)), 400);
  }));
}

// ---- Round 8: AI Desk office, bot ladder, Draft a bet, follow, trust, data status ----
// Display and paper practice only. Statuses and stages come from bets.json,
// focus.json and settings; the draft only fills a ticket until Confirm, which
// logs a $2 paper practice call through the trainer.
const R8_TABS = ['office', 'ladder', 'trust', 'status'];
function follows() { if (!ui.follows) ui.follows = loadFollows(localStorage); return ui.follows; }
function setFollows(f) { ui.follows = saveFollows(localStorage, f); }
function deskSettings() {
  const a = ui.bets || {};
  const b = ui.runnerSettings || {};
  return { ...b, ...a, killSwitch: a.killSwitch === true || b.killSwitch === true, paused: [...new Set([...(a.paused || []), ...(b.paused || [])])], dailyLossCap: a.dailyLossCap ?? b.dailyLossCap ?? null };
}
function roster() {
  return officeRoster({ betsDoc: ui.betsDoc, focus: ui.focus, settings: deskSettings(), follows: follows(), since: ui.brainDoc?.experimentSince || null, now: Date.now() });
}
function r8Load() { loadBets(); loadFocus(); loadDesk(); }
function updatedText() { const at = Date.parse(ui.betsDoc?.generatedAt || ''); return Number.isFinite(at) ? `records ${ageText(Date.now() - at)}` : ''; }
function officeView() {
  r8Load();
  const list = ui.betsDoc ? roster() : [];
  return deskSwitchHtml() + officeHtml({ roster: list, filter: ui.officeFilter || 'all', updated: updatedText() });
}
function ladderView() {
  r8Load();
  return deskSwitchHtml() + ladderHtml({ roster: ui.betsDoc ? roster() : [], open: ui.ladderOpen || '', updated: updatedText() });
}
function meBack() { return '<button type="button" class="linkish me-back" data-mh-desk="me">‹ Me</button>'; }
function trustView() {
  r8Load();
  return meBack() + trustHtml({ liveCount: 0, botCount: ui.betsDoc ? Object.keys(ui.betsDoc.bots || {}).length : null });
}
function statusView() {
  r8Load(); loadRates(); loadMorning();
  const r = ui.rates || {};
  const feeds = dataFeeds({
    kalshi: ui.today?.kalshiFetchedAt || ui.betsDoc?.generatedAt,
    kalshiLive: live?.kalshiBoard?.fetchedAt,
    coins: ui.coinWatch?.updatedAt || ui.today?.memeFetchedAt,
    bets: ui.betsDoc?.generatedAt,
    focus: ui.focus?.generatedAt,
    curve: r.curve?.date,
    cpi: r.cpi?.month ? `${r.cpi.month}-01` : null,
    curated: r.curated?.asOf,
    yields: r.yields?.fetchedAt,
  });
  return meBack() + statusHtml(feeds);
}
function r8MeTiles() {
  return `<section class="more-grid mh-me-tiles r8-tiles"><button type="button" class="tile" data-tabjump="trust" style="--ac:#3dff9a;--i:4"><span class="tile-ic" aria-hidden="true">✓</span><b>How it works</b><small>Why you can trust it</small></button><button type="button" class="tile" data-tabjump="status" style="--ac:#38e1ff;--i:5"><span class="tile-ic" aria-hidden="true">◷</span><b>Data status</b><small>Every feed's freshness</small></button><button type="button" class="tile" data-tabjump="office" style="--ac:#b98cff;--i:6"><span class="tile-ic" aria-hidden="true">▣</span><b>AI Desk office</b><small>Paper bots at work</small></button><button type="button" class="tile" data-tabjump="ladder" style="--ac:#ffc94d;--i:7"><span class="tile-ic" aria-hidden="true">🔒</span><b>Bot ladder</b><small>What live would take</small></button></section>`;
}
function trustStripHtml() {
  return `<section class="trust-strip" aria-label="Our promises"><span><i aria-hidden="true">◎</i>Paper money only</span><span><i aria-hidden="true">⌂</i>We hold no money</span><span><i aria-hidden="true">⚖</i>No leverage</span><span><i aria-hidden="true">▣</i>No fake traders</span><button type="button" class="linkish" data-tabjump="trust">How it works ›</button></section>`;
}
function followBotBtn(id) {
  const on = follows().bots.includes(id);
  return `<button type="button" class="btn ${on ? 'ghost' : ''} follow-btn" data-follow-bot="${esc(id)}" aria-pressed="${on}">${on ? 'Following ✓' : 'Follow this paper bot'}</button>`;
}
function followCoinBtn(ca, symbol) {
  const on = follows().coins.some((c) => c.ca === ca);
  return `<button type="button" class="btn ${on ? 'ghost' : ''} follow-btn" data-follow-coin="${esc(ca)}" data-follow-sym="${esc(symbol || '')}" aria-pressed="${on}">${on ? 'Following ✓' : 'Follow this pick'}</button>`;
}
function bindFollow(root) {
  if (!root) return;
  root.querySelectorAll('[data-follow-bot]').forEach((b) => (b.onclick = (e) => {
    e.stopPropagation();
    const id = b.dataset.followBot;
    const was = follows().bots.includes(id);
    setFollows(toggleBot(follows(), id));
    haptic(8);
    toast({ text: was ? `Unfollowed ${id}.` : `Following ${id}. Its settled paper lines land in Alerts › Following.`, key: 'follow' });
    refreshFollowUi(b);
    checkFollows(true);
  }));
  root.querySelectorAll('[data-follow-coin]').forEach((b) => (b.onclick = (e) => {
    e.stopPropagation();
    const ca = b.dataset.followCoin;
    const was = follows().coins.some((c) => c.ca === ca);
    setFollows(toggleCoin(follows(), ca, b.dataset.followSym));
    haptic(8);
    toast({ text: was ? 'Unfollowed the pick.' : 'Following this pick. Its 15 min, 1 hr and 4 hr results after fees land in Alerts › Following.', key: 'follow' });
    refreshFollowUi(b);
    checkFollows(true);
  }));
}
function refreshFollowUi(btn) {
  if (ui.sheetKey?.startsWith('office:')) { openOfficeBot(ui.sheetKey.slice(7)); }
  else if (btn) {
    const tmp = document.createElement('div');
    tmp.innerHTML = btn.dataset.followBot ? followBotBtn(btn.dataset.followBot) : followCoinBtn(btn.dataset.followCoin, btn.dataset.followSym);
    const fresh = tmp.firstElementChild; btn.replaceWith(fresh); bindFollow(fresh.parentElement);
  }
  if (ui.sheetKey === 'alerts') refreshAlerts();
  if (R8_TABS.includes(ui.tab)) softRender();
}
async function checkFollows(force = false) {
  const f = follows();
  if (DEMO || ui.shotLock || (!f.bots.length && !f.coins.length)) return;
  if (!force && Date.now() - (ui.followAt || 0) < 90e3) return;
  ui.followAt = Date.now();
  const get = (p) => fetch(`data/${p}?v=` + Date.now(), { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const [betsDoc, coinWatch] = await Promise.all([f.bots.length ? get('bets.json') : null, f.coins.length ? get('coin-watch.json') : null]);
  if (!ui.followMem) { try { ui.followMem = JSON.parse(localStorage.getItem('gd.followMem') || 'null') || {}; } catch { ui.followMem = {}; } }
  const res = followEvents(f, { betsDoc: betsDoc?.paper === true ? betsDoc : null, coinWatch: coinWatch?.paper === true ? coinWatch : null }, ui.followMem, Date.now());
  ui.followMem = res.memory;
  try { localStorage.setItem('gd.followMem', JSON.stringify(res.memory)); } catch {}
  if (res.events.length) {
    ui.inbox = addToInbox(inbox(), res.events);
    saveAlerts(); paintBell();
    if (ui.sheetKey === 'alerts') refreshAlerts();
  }
}
setInterval(() => checkFollows(), 30e3);
setTimeout(() => checkFollows(), 6000);
function followingHtml(list) {
  const f = follows();
  const feed = list.filter((e) => e.type === 'follow');
  const who = [...f.bots.map((id) => `<li><span><b>${esc(id)}</b><small>Paper bot · real record</small></span><button type="button" class="linkbtn" data-follow-bot="${esc(id)}">Unfollow</button></li>`), ...f.coins.map((c) => `<li><span><b>$${esc(c.symbol || c.ca.slice(0, 4))}</b><small>Coin pick · after-fee marks</small></span><button type="button" class="linkbtn" data-follow-coin="${esc(c.ca)}" data-follow-sym="${esc(c.symbol)}">Unfollow</button></li>`)].join('');
  const feedHtml = feed.length ? `<ul class="al-list">${feed.map((e) => `<li class="${e.read ? '' : 'is-new'}"><b>${esc(e.title)}</b><p>${esc(e.body)}</p><time>${esc(new Date(e.at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }))}</time></li>`).join('')}</ul>` : `<div class="empty-state" role="status"><span class="es-ic" aria-hidden="true">◌</span><b>${who ? 'Nothing new yet' : 'Follow a paper bot or a coin pick'}</b><p>${who ? 'New settled lines and pick results show up here, checked every couple of minutes while the app is open.' : 'Open a bot in the AI Desk office, or a coin pick, and tap Follow. Every bot is a labeled paper bot with its real record.'}</p>${who ? '' : '<button type="button" class="btn" data-tabjump="office">Open the office</button>'}</div>`;
  return `${feedHtml}${who ? `<h3>You follow</h3><ul class="al-rules">${who}</ul>` : ''}`;
}
function openOfficeBot(id) {
  const r = roster().find((x) => x.id === id);
  if (!r) return;
  openSheet(officeBotSheetHtml(r), 'office:' + id);
  const body = $('#sheetBody');
  bindFollow(body);
  body.querySelectorAll('[data-ladder-go]').forEach((b) => (b.onclick = () => { ui.ladderOpen = b.dataset.ladderGo; closeSheet(); ui.tab = 'ladder'; render(); window.scrollTo(0, 0); }));
  body.querySelectorAll('[data-ladder-open]').forEach((b) => (b.disabled = true));
}
function openDraft() {
  const board = live?.kalshiBoard || state?.kalshiBoard || null;
  const age = board ? quoteAge(board.fetchedAt, Date.now()) : { stale: true };
  let d;
  if (!board) { d = { ok: false, text: 'Market prices are still loading. Try again in a few seconds.' }; refreshKalshi(); }
  else if (age.stale) { d = { ok: false, text: 'The market snapshot is older than 15 minutes, so there is no live window to draft.' }; refreshKalshi(); }
  else d = draftBet({ markets: board.markets, now: Date.now(), spots: live?.spots || {}, prev: live?.arenaQuotes || {}, betsDoc: ui.betsDoc, focus: ui.focus, settings: deskSettings() });
  if (d && d.why === 'no-window') refreshKalshi();
  ui.draft = d;
  paintDraft(false);
}
function paintDraft(confirmed) {
  const d = ui.draft;
  if (ui.sheetKey === 'draft') { $('#sheetBody').innerHTML = draftSheetHtml(d, { confirmed }); } else openSheet(draftSheetHtml(d, { confirmed }), 'draft');
  const body = $('#sheetBody');
  body.querySelector('[data-draft-again]')?.addEventListener('click', openDraft);
  body.querySelector('[data-draft-cancel]')?.addEventListener('click', () => { closeSheet(); toast({ text: 'Skipped. Nothing was recorded.' }); });
  const ok = body.querySelector('[data-draft-confirm]');
  if (ok) ok.onclick = () => {
    const board = live?.kalshiBoard || state?.kalshiBoard;
    const market = (board?.markets || []).find((m) => m.ticker === ok.dataset.draftConfirm);
    if (!market) return toast({ text: 'That window left the snapshot. Nothing was recorded.' });
    const book = loadTrainer();
    const res = placeTrainerCall(book, market, ok.dataset.draftSide, Number(ok.dataset.draftConf), Date.now(), { fetchedAt: board.fetchedAt, spots: live?.spots || {}, prev: live?.arenaQuotes || {} });
    if (!res.ok) return toast({ text: `${res.reason} Nothing was recorded.` });
    saveTrainer();
    haptic([10, 20, 10]);
    toast({ text: 'Paper practice call logged at $2. It settles on the real result.' });
    paintDraft(true);
    if (['hub', 'home', 'train', 'office'].includes(ui.tab)) softRender();
  };
}
// Trade coach (R11): ideas from the desk's own rules and records, each with
// the math shown, a pre-trade checklist, Confirm, then a journal entry.
function coachJournal() { if (!ui.coachJ) { try { ui.coachJ = cleanJournal(JSON.parse(localStorage.getItem(COACH_JOURNAL_KEY) || '[]')); } catch { ui.coachJ = []; } } return ui.coachJ; }
function setCoachJournal(list) { ui.coachJ = cleanJournal(list); try { localStorage.setItem(COACH_JOURNAL_KEY, JSON.stringify(ui.coachJ)); } catch {} }
function loadCoachData() {
  r8Load(); loadPortfolioPrices(); loadReturns();
  if (!ui.coinWatch && !ui.coachCwBusy) {
    ui.coachCwBusy = true;
    fetch('data/coin-watch.json?v=' + Date.now(), { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((d) => { if (d?.paper === true && !ui.coinWatch) ui.coinWatch = d; }).catch(() => {}).finally(() => { ui.coachCwBusy = false; if (ui.tab === 'coach') render(); });
  }
  const board = live?.kalshiBoard || state?.kalshiBoard || null;
  if (!board || quoteAge(board.fetchedAt, Date.now()).stale) refreshKalshi();
}
function coachModel() {
  const board = live?.kalshiBoard || state?.kalshiBoard || null;
  const stale = !board || quoteAge(board.fetchedAt, Date.now()).stale;
  return coachFeed({ markets: board?.markets || [], now: Date.now(), spots: live?.spots || {}, prev: live?.arenaQuotes || {}, betsDoc: ui.betsDoc, focus: ui.focus, settings: deskSettings(), coinWatch: ui.coinWatch, priceDoc: ui.pfPrices, returnsDoc: ui.returns, stale });
}
function coachView() {
  loadCoachData();
  const ready = !!ui.betsDoc && (ui.pfPrices || ui.pfFailed) && (ui.focus || ui.focusState === 'error') && (ui.coinWatch || ui.coachCwBusy === false);
  if (!ready) { clearTimeout(ui.coachWait); ui.coachWait = setTimeout(() => { if (ui.tab === 'coach') render(); }, 1500); }
  const feed = ready ? coachModel() : null;
  ui.coachFeed = feed;
  const rows = journalRows(coachJournal(), loadTrainer());
  return deskSwitchHtml() + coachHtml({ feed, journal: rows, stats: journalStats(rows), reduced: novaReduced(), loading: !ready });
}
function openCoachTrade(id) {
  const x = (ui.coachFeed?.trades || []).concat(ui.coachFeed?.etfs || []).find((i) => i.id === id);
  if (!x) return toast({ text: 'That idea moved on. Pull to refresh the coach.' });
  if (x.kind === 'etf') {
    const d = pfDraft();
    d.picks = evenPicks([...new Set([...d.picks.map((p) => p.t), x.ticker])].slice(0, 12));
    if (!d.name) d.name = `${x.ticker} practice`;
    haptic(8);
    toast({ text: `${x.ticker} added to a paper portfolio draft. Review it, then tap Create.` });
    return openPfBuilder();
  }
  ui.coachT = { id, acks: {}, confirmed: false, entryId: '', mood: '', why: '' };
  paintCoachTrade();
}
function paintCoachTrade() {
  const c = ui.coachT;
  const x = c && (ui.coachFeed?.trades || []).find((i) => i.id === c.id);
  if (!x) return;
  openSheet(coachTicketHtml(x, { nudges: preTradeNudges(x, loadTrainer(), { now: Date.now() }), ...c }), 'coach');
  const b = $('#sheetBody');
  b.querySelectorAll('[data-coach-ack]').forEach((el) => (el.onchange = () => {
    c.acks[el.dataset.coachAck] = el.checked; haptic(5);
    const btn = b.querySelector('[data-coach-confirm]');
    const all = ACKS.every((a) => c.acks[a.id]);
    if (btn) { btn.disabled = !all; btn.setAttribute('aria-disabled', String(!all)); }
  }));
  b.querySelectorAll('[data-coach-cancel]').forEach((el) => (el.onclick = () => { closeSheet(); toast({ text: 'Skipped. Not trading is a fine call.' }); }));
  b.querySelectorAll('[data-coach-break]').forEach((el) => (el.onclick = () => { closeSheet(); openBreak('coach'); }));
  const ok = b.querySelector('[data-coach-confirm]');
  if (ok) ok.onclick = () => {
    if (!ACKS.every((a) => c.acks[a.id])) return;
    let entry;
    if (x.kind === 'kalshi') {
      const board = live?.kalshiBoard || state?.kalshiBoard;
      const market = (board?.markets || []).find((m) => m.ticker === x.ticker);
      if (!market) return toast({ text: 'That window left the snapshot. Nothing was recorded.' });
      const book = loadTrainer();
      const conf = Math.min(99, Math.max(51, Math.round((x.ticket.pMarket || 0.5) * 100)));
      const res = placeTrainerCall(book, market, x.side, conf, Date.now(), { fetchedAt: board.fetchedAt, spots: live?.spots || {}, prev: live?.arenaQuotes || {} });
      if (!res.ok) return toast({ text: `${res.reason} Nothing was recorded.` });
      saveTrainer();
      entry = { id: `j:${res.call.id}`, at: Date.now(), kind: 'kalshi', title: x.title, callId: res.call.id, edge: x.edge };
    } else {
      if (!follows().coins.some((k) => k.ca === x.ca)) setFollows(toggleCoin(follows(), x.ca, x.symbol));
      checkFollows(true);
      entry = { id: `j:${x.ca}:${Date.now()}`, at: Date.now(), kind: 'coin', title: x.title, callId: null, edge: false };
    }
    setCoachJournal(addJournal(coachJournal(), entry));
    haptic([10, 20, 10]);
    c.confirmed = true; c.entryId = entry.id;
    paintCoachTrade();
    if (ui.tab === 'coach') softRender();
  };
  b.querySelectorAll('[data-coach-mood]').forEach((el) => (el.onclick = () => { c.why = b.querySelector('[data-coach-why]')?.value || c.why; c.mood = el.dataset.coachMood; haptic(6); paintCoachTrade(); }));
  const save = b.querySelector('[data-coach-save]');
  if (save) save.onclick = () => {
    c.why = b.querySelector('[data-coach-why]')?.value || '';
    setCoachJournal(noteJournal(coachJournal(), c.entryId, { mood: c.mood || null, why: c.why.trim() }));
    closeSheet();
    toast({ text: c.mood === 'revenge' ? 'Saved. Consider a break before the next one.' : 'Saved to your journal.' });
    if (ui.tab === 'coach') softRender();
  };
}
function bindCoach(root) {
  if (!root) return;
  root.querySelectorAll('[data-coach-trade]').forEach((b) => (b.onclick = () => { haptic(8); openCoachTrade(b.dataset.coachTrade); }));
}
// ---------- Take a break (R11) ----------
// Breathing, step-away nudges and four mini games. Break XP and badges live in
// gd.break on this device. Nothing here reads or writes money, bots or trades.
function learnSwitch() { return `<nav class="lrn-sw" aria-label="Learn pages">${segHtml([['learn', 'Academy'], ['break', 'Take a break']], ui.tab, 'data-learn-seg')}</nav>`; }
function breakStore() { if (!ui.brkS) { try { ui.brkS = cleanBreak(JSON.parse(localStorage.getItem(BREAK_KEY) || 'null')); } catch { ui.brkS = cleanBreak(null); } } return ui.brkS; }
function arcadeStore() { if (!ui.arc) { try { ui.arc = cleanArcade(JSON.parse(localStorage.getItem(ARCADE_KEY) || 'null')); } catch { ui.arc = cleanArcade(null); } } return ui.arc; }
function saveArcade(a) { ui.arc = cleanArcade(a); try { localStorage.setItem(ARCADE_KEY, JSON.stringify(ui.arc)); } catch { /* full */ } }
const todayKey = () => new Date().toLocaleDateString('en-CA');
// Game sounds: tiny WebAudio synth, no files. Off with the arcade mute toggle.
function sfx(name, n = 0) {
  if (!arcadeStore().sfx || !ui.gestured) return;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  try {
    const ctx = audioCtx || (audioCtx = new Ctx());
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime;
    const tone = (f, at, dur, type = 'sine', vol = 0.06) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t + at); g.gain.setValueAtTime(0.0001, t + at); g.gain.exponentialRampToValueAtTime(vol, t + at + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + at + dur); o.connect(g); g.connect(ctx.destination); o.start(t + at); o.stop(t + at + dur + 0.03); };
    const arp = (fs, gap, dur, vol) => fs.forEach((f, i) => tone(f, i * gap, dur, 'triangle', vol));
    const S = {
      ok: () => { tone(660, 0, 0.12, 'triangle'); tone(990, 0.07, 0.16, 'triangle'); },
      combo: () => { const b = 523 * 2 ** (Math.min(n, 8) / 12); arp([b, b * 1.26, b * 1.5, b * 2], 0.05, 0.14, 0.05); },
      bad: () => { tone(196, 0, 0.18, 'sawtooth', 0.035); tone(147, 0.08, 0.22, 'sawtooth', 0.03); },
      coin: () => { tone(988, 0, 0.07, 'square', 0.025); tone(1319, 0.06, 0.12, 'square', 0.025); },
      gold: () => arp([1047, 1319, 1568, 2093], 0.04, 0.12, 0.04),
      fee: () => tone(110, 0, 0.22, 'sawtooth', 0.045),
      jump: () => tone(440, 0, 0.08, 'sine', 0.03),
      buy: () => { tone(740, 0, 0.08, 'triangle'); tone(1110, 0.05, 0.12, 'triangle'); },
      end: () => arp([523, 659, 784], 0.09, 0.2, 0.05),
      best: () => arp([523, 659, 784, 1047], 0.08, 0.26, 0.06),
      level: () => arp([392, 523, 659, 784, 1047, 1319], 0.08, 0.32, 0.06),
    };
    S[name]?.();
  } catch { /* audio blocked */ }
}
// Score juice: a floating "+150 ×2" over the card. Skipped with reduced motion.
function juice(text, cls = '') {
  const b = $('#sheetBody');
  const host = b?.querySelector('.so-card, .sc-msg, .hl-card, .fg-ev, .ty-shop, .fg-hud');
  if (!host) return;
  const el = document.createElement('span');
  el.className = `jz-pop ${cls}`; el.textContent = text; el.setAttribute('aria-hidden', 'true');
  host.appendChild(el);
  setTimeout(() => el.remove(), novaReduced() ? 700 : 1100);
}
function countUp(el) {
  if (!el || novaReduced()) return;
  const to = Number(el.dataset.count) || 0; const txt = el.textContent; if (to < 10) return;
  const money = /\$/.test(txt); const t0 = performance.now();
  const step = (now) => { const k = Math.min(1, (now - t0) / 700); const v = Math.round(to * (1 - (1 - k) ** 3)); el.textContent = money ? `$${v.toLocaleString('en-US')}` : `${v.toLocaleString('en-US')} pts`; if (k < 1 && el.isConnected) requestAnimationFrame(step); else el.textContent = txt; };
  requestAnimationFrame(step);
}
function saveBreak(st) { ui.brkS = cleanBreak(st); try { localStorage.setItem(BREAK_KEY, JSON.stringify(ui.brkS)); } catch {} }
function breakView() { loadReturns(); const st = breakStore(); const a = arcadeStore(); const day = todayKey(); return learnSwitch() + breakHtml({ store: st, badges: breakBadges(st), reduced: novaReduced(), nudge: ui.brkNudge || null, arcade: a, day, streak: dailyStreakNow(a, day), level: levelInfo(st.xp).level, lb: ui.azLb || 'freedom' }); }
function openBreak(from) {
  ui.brkFrom = from || '';
  if (ui.sheetKey) closeSheet();
  ui.tab = 'break'; render(); window.scrollTo(0, 0);
}
function stopBreakTimers() { ui.play?.stop(); ui.play = null; clearTimeout(ui.cardTimer); ui.cardTimer = null; clearInterval(ui.brTimer); ui.brTimer = null; if (ui.rnRaf) cancelAnimationFrame(ui.rnRaf); ui.rnRaf = null; ui.rnJump = null; }
function finishGame(game, score, max, extra = {}) {
  const before = new Set(breakBadges(breakStore()).filter((b) => b.earned).map((b) => b.id));
  const xpBefore = breakStore().xp;
  const res = recordPlay(breakStore(), game, { score, max, perfect: !!extra.perfect });
  let st = res.store; let xp = res.xp;
  const day = todayKey();
  const lbScore = extra.pts ?? score;
  const lb = addScore(arcadeStore(), game, lbScore, day, extra.note);
  const d = checkDaily(lb.store, game, lbScore, day);
  if (d.done) { st = { ...st, xp: st.xp + DAILY_XP }; xp += DAILY_XP; }
  saveBreak(st); saveArcade(d.store);
  const nb = breakBadges(st).filter((b) => b.earned && !before.has(b.id)).map((b) => b.title);
  const lvA = levelInfo(st.xp);
  const levelUp = lvA.level > levelInfo(xpBefore).level ? lvA : null;
  const unlocks = newUnlocks(xpBefore, st.xp);
  haptic([10, 20, 10]);
  sfx(levelUp ? 'level' : res.isBest || lb.rank === 1 ? 'best' : 'end');
  if (nb.length || res.isBest || levelUp || d.done) burst('level');
  if (ui.tab === 'break') softRender();
  return { xp, isBest: res.isBest, newBadges: nb, rank: lbScore > 0 ? lb.rank : null, daily: d.done, dstreak: d.streak, levelUp, unlocks, pts: extra.pts ?? null };
}
function armCardTimer(g) {
  clearTimeout(ui.cardTimer);
  if (!g || !g.limit || g.last || g.done || !['sort', 'scam', 'hilo'].includes(g.game)) return;
  if (g.armedFor === g.i) return;
  g.armedFor = g.i; g.cardT0 = performance.now();
  const idx = g.i;
  ui.cardTimer = setTimeout(() => { if (ui.brk === g && g.i === idx && !g.last && !g.done) quizAnswer(g, null); }, g.limit);
}
function quizAnswer(g, pick) {
  clearTimeout(ui.cardTimer);
  const ms = performance.now() - (g.cardT0 || performance.now());
  let res;
  if (g.game === 'sort') { const it = g.deck[g.i]; res = pick == null ? { ...sortPick(it, '__none'), timeout: true } : sortPick(it, pick); }
  else if (g.game === 'scam') { const c = g.deck[g.i]; res = pick == null ? { ...scamPick(c, !c.scam), timeout: true } : scamPick(c, pick === '1'); }
  else { const r = g.deck[g.i]; if (pick == null) { const up = hiloPick(r, true); res = { ...(up.right ? hiloPick(r, false) : up), timeout: true }; } else res = hiloPick(r, pick === '1'); }
  const cp = comboPoints({ right: res.right, combo: g.combo || 0, ms, limit: g.limit || 8000, hard: g.hard });
  g.last = res; if (res.right) g.score += 1;
  g.pts = (g.pts || 0) + cp.pts; g.combo = cp.combo; g.maxCombo = Math.max(g.maxCombo || 0, cp.combo);
  haptic(res.right ? [8, 16, 8] : 20);
  sfx(res.right ? (cp.combo >= 3 ? 'combo' : 'ok') : 'bad', cp.combo);
  paintBreakGame();
  const card = $('#sheetBody')?.querySelector('.so-card, .sc-msg, .hl-card');
  card?.classList.add(res.right ? 'is-pop' : 'is-shake');
  if (res.right) juice(`+${cp.pts}${cp.mult > 1 ? ` ×${cp.mult}` : ''}${cp.speed >= 30 ? ' ⚡' : ''}`, cp.combo >= 3 ? 'is-hot' : '');
  else juice(res.timeout ? 'Too slow!' : 'Combo lost', 'is-bad');
}
function quizNext(g) { g.last = null; g.i += 1; g.limit = cardLimit(g.game, g.i, { hard: g.hard, relaxed: g.relaxed }); }
function quizMode(game) { const a = arcadeStore(); const hard = a.hard && unlocked(breakStore().xp, 'hard'); return { pts: 0, combo: 0, maxCombo: 0, hard, relaxed: a.relaxed, limit: cardLimit(game, 0, { hard, relaxed: a.relaxed }) }; }
function startGame(id) {
  stopBreakTimers();
  if (id === 'breathe') ui.brk = { game: 'breathe', t0: performance.now(), cycles: BREATH_CYCLES };
  else if (id === 'sort') ui.brk = { game: 'sort', deck: sortDeal(), i: 0, score: 0, last: null, ...quizMode('sort') };
  else if (id === 'scam') ui.brk = { game: 'scam', deck: scamDeal(), i: 0, score: 0, last: null, ...quizMode('scam') };
  else if (id === 'hilo') {
    if (!ui.returns) { loadReturns(); toast({ text: 'Loading real market history…' }); setTimeout(() => { if (ui.returns) startGame('hilo'); }, 1500); return; }
    ui.brk = { game: 'hilo', deck: hiloDeal(ui.returns), i: 0, score: 0, last: null, ...quizMode('hilo') };
  } else if (id === 'runner') ui.brk = { game: 'runner', ...runnerStart(), started: false };
  else if (id === 'ride') {
    // Real closes: stock and ETF daily history, plus Coinbase minute closes for crypto.
    loadPortfolioPrices(); loadSpotCandles();
    if (!ui.pfPrices && !ui.pfFailed) { if (!ui.rdWait) toast({ text: 'Loading real price history…' }); ui.rdWait = (ui.rdWait || 0) + 1; if (ui.rdWait < 10) setTimeout(() => { if (ui.rdWait) startGame('ride'); }, 600); return; }
    ui.rdWait = 0;
    const win = rideWindow({ stocks: ui.pfPrices, crypto: ui.spot }, Date.now() % 1e9);
    if (!win) { toast({ text: 'Price history is not available offline yet. Try again once you are online.' }); return; }
    ui.brk = { game: 'ride', win, started: false };
  } else if (id === 'catch') ui.brk = { game: 'catch', started: false };
  else if (id === 'freedom') {
    loadCareers();
    if (!ui.returns || !ui.careers) { loadReturns(); if (!ui.fgWait) toast({ text: 'Loading real careers and market history…' }); ui.fgWait = (ui.fgWait || 0) + 1; if (ui.fgWait < 8) setTimeout(() => { if (ui.fgWait) startGame('freedom'); }, 600); else ui.fgWait = 0; return; }
    ui.fgWait = 0;
    const rows = ui.careers.rows.slice();
    const choices = [];
    while (choices.length < 3 && rows.length) choices.push(rows.splice(Math.floor(Math.random() * rows.length), 1)[0]);
    ui.brk = { game: 'freedom', phase: 'pick', choices, seed: (Date.now() % 1e9) | 1 };
  } else if (id === 'tycoon') ui.brk = { game: 'tycoon', st: tyStart((Date.now() % 1e9) | 1) };
  else return;
  haptic(8);
  paintBreakGame();
}
function paintBreakGame() {
  const g = ui.brk;
  if (!g) return;
  const reduced = novaReduced();
  if (g.game === 'breathe') {
    const at = g.done ? { done: true } : breathAt((performance.now() - g.t0) / 1000, g.cycles);
    openSheet(breatheHtml({ ...g, ...at, done: g.done }, { reduced }), 'break');
    if (!g.done && !ui.brTimer) {
      let phase = at.phase?.id, cyc = at.cycle;
      ui.brTimer = setInterval(() => {
        const b = $('#sheetBody');
        if (!b || ui.sheetKey !== 'break' || ui.brk !== g) return stopBreakTimers();
        const a = breathAt((performance.now() - g.t0) / 1000, g.cycles);
        if (a.done) { stopBreakTimers(); const r = finishGame('breathe', 1, 1); g.done = true; g.xp = r.xp; return paintBreakGame(); }
        if (a.phase.id !== phase || a.cycle !== cyc) { phase = a.phase.id; cyc = a.cycle; haptic(4); const stage = b.querySelector('.br-stage'); if (stage) { stage.className = `br-stage is-${phase} ${reduced ? 'is-still' : ''}`; stage.style.setProperty('--dur', `${a.phase.s}s`); } const lb = b.querySelector('.br-label b'); if (lb) lb.textContent = a.phase.label; const sub = b.querySelector('.bk-h .cx-sub'); if (sub) sub.textContent = `Cycle ${a.cycle} of ${g.cycles}`; }
        const left = b.querySelector('.br-label span'); if (left) left.textContent = String(a.left);
        const pb = b.querySelector('.ac-bar i'); if (pb) pb.style.width = `${Math.round(a.progress * 100)}%`;
      }, 200);
    }
  } else if (g.game === 'sort') openSheet(sortHtml(g), 'break');
  else if (g.game === 'scam') openSheet(scamHtml(g), 'break');
  else if (g.game === 'hilo') openSheet(hiloHtml(g), 'break');
  else if (g.game === 'runner') openSheet(runnerHtml(g), 'break');
  else if (g.game === 'ride') openSheet(rideHtml(g), 'break');
  else if (g.game === 'catch') openSheet(catchHtml(g), 'break');
  else if (g.game === 'freedom') openSheet(g.done ? breakEndHtml('freedom', g) : g.phase === 'pick' ? freedomPickHtml(g.choices, ui.careers?.sources?.table) : freedomTurnHtml(g.st, freedomEvent(g.st)), 'break');
  else if (g.game === 'tycoon') openSheet(g.done ? breakEndHtml('tycoon', g) : tycoonHtml(g.st), 'break');
  bindBreakSheet();
  armCardTimer(g);
  if (g.done) countUp($('#sheetBody')?.querySelector('.bk-big'));
}
function bindBreakSheet() {
  const b = $('#sheetBody');
  const g = ui.brk;
  if (!b || !g) return;
  b.querySelectorAll('[data-brk-close]').forEach((x) => (x.onclick = () => { stopBreakTimers(); ui.brk = null; closeSheet(); }));
  b.querySelectorAll('[data-brk-again]').forEach((x) => (x.onclick = () => startGame(g.game)));
  const next = (sel, fn) => b.querySelectorAll(sel).forEach((x) => (x.onclick = fn));
  const end = (score, max, text, lesson, extra = {}) => { clearTimeout(ui.cardTimer); const quizPts = ['sort', 'scam', 'hilo'].includes(g.game) ? g.pts || 0 : undefined; const r = finishGame(g.game, score, max, { pts: quizPts, ...extra }); Object.assign(g, { done: true, max, text, lesson, ...r, pts: r.pts ?? g.pts }); paintBreakGame(); };
  if (g.game === 'sort') {
    next('[data-so-pick]', (e) => quizAnswer(g, e.currentTarget.dataset.soPick));
    next('[data-so-next]', () => { quizNext(g); if (g.i >= g.deck.length) return end(g.score, g.deck.length, g.score === g.deck.length ? 'A perfect budget. Needs first, then future you, then the fun.' : `${g.deck.length - g.score} to review. Needs come first, then savings, then wants.`, 'A common rough guide is 50% needs, 30% wants, 20% savings and extra debt payments.', { perfect: g.score === g.deck.length }); paintBreakGame(); });
  } else if (g.game === 'scam') {
    next('[data-sc-pick]', (e) => quizAnswer(g, e.currentTarget.dataset.scPick));
    next('[data-sc-next]', () => { quizNext(g); if (g.i >= g.deck.length) return end(g.score, g.deck.length, 'The big tells: pressure to act now, payment by gift card, crypto or wire, a stranger offering returns, and requests for passwords or your SSN.', 'When in doubt, contact the company through a number or app you already trust.'); paintBreakGame(); });
  } else if (g.game === 'hilo') {
    next('[data-hl-pick]', (e) => quizAnswer(g, e.currentTarget.dataset.hlPick));
    next('[data-hl-next]', () => { quizNext(g); if (g.i >= g.deck.length) return end(g.score, g.deck.length, hiloLesson(g.score, g.deck.length), 'Over long stretches US stocks have risen, but any single year is close to a coin flip.'); paintBreakGame(); });
  } else if (g.game === 'freedom' && !g.done) {
    next('[data-fg-career]', (e) => {
      const c = g.choices[Number(e.currentTarget.dataset.fgCareer)];
      const H = ui.returns;
      g.st = freedomStart({ career: c, seed: g.seed, history: { sp500: H.series.sp500, cpi: H.series.cpi, start: H.start } });
      g.phase = 'play'; haptic(8); sfx('buy'); paintBreakGame();
    });
    next('[data-fg-pick]', (e) => {
      g.st = freedomTurn(g.st, e.currentTarget.dataset.fgPick);
      const yrs = g.st.lastEvent?.years || [];
      const down = yrs.some((y) => y.mk < 0);
      sfx(down ? 'bad' : 'ok'); haptic(down ? 18 : 8);
      if (g.st.done) {
        const st = g.st; const pts = freedomScore(st);
        const pct = Math.round(Math.min(1, Math.max(0, st.invest + st.cash - st.debt) / fiTarget(st)) * 100);
        return end(pts, 5000, st.won ? `Financially free at ${st.age} on the ${st.career.toLowerCase()} path. Joy ${Math.round(st.joy)}.` : `Age ${st.age} and ${pct}% of the way to freedom.`, 'Savings rate, low fees, no high-interest debt and staying invested through crashes did most of the work. Market luck mattered less than habits.', { pts, note: st.won ? `Free at ${st.age}` : `${pct}% at ${st.age}` });
      }
      paintBreakGame();
      juice(down ? 'Rough market' : 'Good years', down ? 'is-bad' : '');
    });
  } else if (g.game === 'tycoon' && !g.done) {
    next('[data-ty-buy]', (e) => { const before = g.st.cash; g.st = tyBuy(g.st, e.currentTarget.dataset.tyBuy); if (g.st.cash !== before) { sfx('buy'); haptic(8); paintBreakGame(); juice(`−$${(before - g.st.cash).toLocaleString('en-US')}`); } else { sfx('bad'); haptic(14); } });
    next('[data-ty-next]', (e) => {
      g.st = tyMonth(g.st, Number(e.currentTarget.dataset.tyNext) || 0);
      const l = g.st.last; sfx(l && l.gross > l.cost ? 'coin' : 'bad');
      if (g.st.done) { const w = tyWorth(g.st); g.worth = w; return end(w, 12000, `Worth ${'$' + w.toLocaleString('en-US')} after 12 months: ${'$' + g.st.cash.toLocaleString('en-US')} cash, ${'$' + Math.round(g.st.paid).toLocaleString('en-US')} paid to you.`, 'Upgrades that pay back in a few months compound. Insurance is boring until the month it saves you.', { pts: w, note: `${g.st.owned.length} upgrades` }); }
      paintBreakGame();
      if (l) juice(`+$${Math.max(0, l.gross - l.cost).toLocaleString('en-US')}`, l.gross > l.cost ? '' : 'is-bad');
    });
  } else if (g.game === 'ride' && !g.done) {
    const cv = b.querySelector('[data-rd-canvas]'); const hb = b.querySelector('[data-rd-hold]'); const hud = b.querySelector('[data-rd-hud]');
    const go = () => {
      if (g.started) return; g.started = true; b.querySelector('[data-rd-start]')?.remove();
      ui.play = mountRide(cv, g.win, {
        reduced: novaReduced(), haptic, sfx,
        onHud: (st, on) => { if (hb) { hb.setAttribute('aria-pressed', String(on)); hb.classList.toggle('is-on', on); hb.textContent = on ? 'Riding · let go' : 'Hold to ride'; } if (hud && st.last && !on) hud.textContent = `Last ride ${st.last.pnl >= 0 ? '+' : '−'}$${Math.abs(st.last.pnl).toFixed(2)} (${st.last.pct < 0 ? '−' : '+'}${Math.abs(st.last.pct * 100).toFixed(1)}%)${st.combo > 1 ? ` · ×${st.combo} winning streak` : ''}`; },
        onEnd: (st, res) => {
          ui.play = null;
          const r = finishGame('ride', Math.round(res.you), Math.round(Math.max(res.hold, RIDE_FLOOR) * 1.1), { pts: res.pts, note: g.win.ticker });
          Object.assign(g, st, res, { done: true, text: res.beat ? `You beat buy-and-hold by $${(res.you - res.hold).toFixed(2)}.` : `Buy-and-hold beat you by $${(res.hold - res.you).toFixed(2)}.`, ...r, pts: res.pts });
          paintBreakGame();
        },
      });
    };
    const startBtn = b.querySelector('[data-rd-start]'); if (startBtn) startBtn.onclick = go;
    if (cv) cv.addEventListener('pointerdown', () => go(), { capture: true });
    if (hb) {
      const on = (e) => { e.preventDefault(); go(); hb.setPointerCapture?.(e.pointerId); ui.play?.hold(true); };
      const off = () => ui.play?.hold(false);
      hb.addEventListener('pointerdown', on); hb.addEventListener('pointerup', off); hb.addEventListener('pointercancel', off); hb.addEventListener('lostpointercapture', off);
      hb.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); e.stopPropagation(); go(); ui.play?.hold(true); } });
      hb.addEventListener('keyup', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); ui.play?.hold(false); } });
    }
  } else if (g.game === 'catch' && !g.done) {
    const cv = b.querySelector('[data-cc-canvas]');
    const go = () => {
      if (g.started) return; g.started = true; b.querySelector('[data-cc-start]')?.remove();
      ui.play = mountCatch(cv, {
        reduced: novaReduced(), haptic, sfx,
        onEnd: (st, res) => { ui.play = null; const r = finishGame('catch', Math.round(res.saved), 300, { pts: Math.round(res.saved) }); Object.assign(g, st, res, { done: true, text: st.hearts <= 0 ? 'Out of hearts. Fees add up fast.' : `Time! You saved $${res.saved.toFixed(2)}.`, ...r, pts: Math.round(res.saved) }); paintBreakGame(); },
      });
    };
    const startBtn = b.querySelector('[data-cc-start]'); if (startBtn) startBtn.onclick = go;
    if (cv) cv.addEventListener('pointerdown', () => go(), { capture: true });
    const nudge = (d) => { go(); const st = ui.play; if (!st) return; ui.ccX = Math.max(0.06, Math.min(0.94, (ui.ccX ?? 0.5) + d)); st.moveTo(ui.ccX); };
    b.querySelector('[data-cc-left]')?.addEventListener('click', () => nudge(-0.18));
    b.querySelector('[data-cc-right]')?.addEventListener('click', () => nudge(0.18));
  } else if (g.game === 'runner') {
    const cv = b.querySelector('[data-rn-canvas]');
    const start = b.querySelector('[data-rn-start]');
    if (cv) drawRunner(cv, null);
    if (start) start.onclick = () => { g.started = true; start.remove(); runRunner(cv); };
    const jb = b.querySelector('[data-rn-jump]');
    if (jb) jb.onclick = () => { if (!g.started) { g.started = true; b.querySelector('[data-rn-start]')?.remove(); runRunner(cv); } ui.rnJump?.(); };
    if (cv) cv.onpointerdown = (e) => { e.preventDefault(); if (!g.started) { g.started = true; b.querySelector('[data-rn-start]')?.remove(); runRunner(cv); } ui.rnJump?.(); };
  }
}
// The runner: one second is one year; green coins add savings, red fee blocks
// cost 1% of the balance. Reduced motion slows it down and drops the parallax.
function drawRunner(cv, w) {
  const ctx = cv.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = cv.clientWidth || 600, H = Math.round(W * 0.46);
  if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.height = `${H}px`; }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const ground = H - 34;
  const bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#120f24'); bg.addColorStop(1, '#07090c');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  const t = w ? w.t : 0;
  if (!w || !w.reduced) {
    ctx.fillStyle = '#a78bfa14';
    for (let i = 0; i < 4; i++) { const x = ((i * 260 - t * 30) % (W + 260) + W + 260) % (W + 260) - 130; ctx.beginPath(); ctx.ellipse(x, ground + 10, 160, 70, 0, Math.PI, 0); ctx.fill(); }
  }
  ctx.fillStyle = '#ffffff22';
  for (let i = 0; i < 24; i++) { const x = (i * 97) % W, y = (i * 53) % (ground - 40); ctx.fillRect(x, y, 1.5, 1.5); }
  const gr = ctx.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, '#3dff9a'); gr.addColorStop(1, '#f5c842');
  ctx.fillStyle = gr; ctx.fillRect(0, ground, W, 3);
  if (!w) return;
  for (const it of w.items) {
    if (it.k === 'coin') {
      ctx.fillStyle = it.gold ? '#ffd56a' : '#3dff9a'; ctx.shadowColor = it.gold ? '#ffd56a' : '#3dff9a'; ctx.shadowBlur = w.reduced ? 0 : 12;
      ctx.beginPath(); ctx.arc(it.x, it.y, it.r, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
      ctx.fillStyle = '#04150c'; ctx.font = '800 13px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('$', it.x, it.y + 1);
    } else {
      ctx.fillStyle = it.hit ? '#ff5d6c66' : '#ff5d6c'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(it.x, it.y - it.h, it.w, it.h, 6) : ctx.rect(it.x, it.y - it.h, it.w, it.h); ctx.fill();
      ctx.fillStyle = '#2a0a0f'; ctx.font = '800 9px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('FEE', it.x + it.w / 2, it.y - it.h / 2);
    }
  }
  for (const p of w.parts) { ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.c; ctx.font = '800 12px system-ui'; ctx.fillText(p.txt, p.x, p.y); ctx.globalAlpha = 1; }
  const p = w.p;
  ctx.save(); ctx.translate(p.x, p.y - p.r); if (!w.reduced) ctx.rotate(t * 6);
  if (w.img?.complete && w.img.naturalWidth) ctx.drawImage(w.img, -p.r, -p.r, p.r * 2, p.r * 2);
  else { ctx.fillStyle = '#f5c842'; ctx.beginPath(); ctx.arc(0, 0, p.r, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
  if (w.flash > 0) { ctx.fillStyle = `rgba(255,93,108,${w.flash * 0.25})`; ctx.fillRect(0, 0, W, H); }
}
function runRunner(cv) {
  const g = ui.brk;
  if (!cv || !g || g.game !== 'runner') return;
  const reduced = novaReduced();
  const W = cv.clientWidth || 600, H = Math.round(W * 0.46), ground = H - 34;
  const skin = arcadeStore().skin; const xpNow = breakStore().xp;
  const img = new Image(); img.src = skin === 'nova' && unlocked(xpNow, 'skin-nova') ? 'nova/nova-96.webp' : 'brand/mark-96.webp';
  const goldTrail = skin === 'gold' && unlocked(xpNow, 'skin-gold');
  const w = { t: 0, items: [], parts: [], p: { x: 64, y: ground, vy: 0, r: 17 }, img, reduced, flash: 0 };
  const base = reduced ? 170 : 240;
  let spawn = 0.4, yearT = 0, last = performance.now();
  ui.rnJump = () => { if (w.p.y >= ground - 0.5) { w.p.vy = -580; w.jumps = 1; haptic(4); sfx('jump'); } else if (w.jumps === 1) { w.p.vy = -470; w.jumps = 2; haptic(4); sfx('jump'); } };
  const hud = () => { const b = $('#sheetBody'); if (!b) return; const s = (k, v) => { const el = b.querySelector(`[data-rn-${k}]`); if (el) el.textContent = v; }; s('year', g.year); s('bal', `$${Math.round(g.balance).toLocaleString('en-US')}`); s('fee', `$${Math.round(g.fees).toLocaleString('en-US')}`); };
  const step = (now) => {
    if (ui.brk !== g || g.done || ui.sheetKey !== 'break') return stopBreakTimers();
    const dt = Math.min(0.05, (now - last) / 1000); last = now; w.t += dt;
    const speed = base + g.year * (reduced ? 2 : 6);
    if (goldTrail && !reduced && Math.random() < 0.5) w.parts.push({ x: w.p.x - 14, y: w.p.y - w.p.r, txt: '•', c: '#ffd56a', life: 0.6 });
    yearT += dt;
    if (yearT >= 1) { yearT -= 1; Object.assign(g, runnerYear(g)); hud(); if (g.year >= RUNNER_YEARS) { stopBreakTimers(); const s = runnerSummary(g); const r = finishGame('runner', Math.round(s.balance), 60000, { pts: Math.round(s.balance), note: `${g.coins} coins, ${g.hits} fees` }); Object.assign(g, { done: true, text: s.text, lesson: s.lesson, ...r }); return paintBreakGame(); } }
    spawn -= dt;
    if (spawn <= 0) { spawn = 0.5 + Math.random() * 0.55; const fee = Math.random() < 0.34; const gold = !fee && Math.random() < 0.1; w.items.push(fee ? { k: 'fee', x: W + 20, y: ground, w: 28, h: 30 } : { k: 'coin', gold, x: W + 20, y: Math.random() < 0.5 ? ground - 16 : ground - 104, r: gold ? 13 : 11 }); spawn = Math.max(0.32, spawn - g.year * 0.008); }
    w.p.vy += 1500 * dt; w.p.y = Math.min(ground, w.p.y + w.p.vy * dt); if (w.p.y >= ground) w.p.vy = 0;
    const cx = w.p.x, cy = w.p.y - w.p.r;
    for (const it of w.items) {
      it.x -= speed * dt;
      if (it.hit) continue;
      if (it.k === 'coin' && Math.hypot(it.x - cx, it.y - cy) < w.p.r + it.r) { it.hit = true; Object.assign(g, runnerCoin(g, it.gold ? 1000 : undefined)); hud(); sfx(it.gold ? 'gold' : 'coin'); if (!reduced) w.parts.push({ x: it.x, y: it.y - 10, txt: it.gold ? '+$1,000 match!' : '+$500', c: it.gold ? '#ffd56a' : '#3dff9a', life: 1 }); }
      if (it.k === 'fee' && Math.abs(cx - (it.x + it.w / 2)) < w.p.r + it.w / 2 - 6 && w.p.y > ground - it.h + 4) { it.hit = true; Object.assign(g, runnerFee(g)); hud(); haptic(18); sfx('fee'); w.flash = 1; if (!reduced) w.parts.push({ x: it.x, y: it.y - it.h - 8, txt: '−1%', c: '#ff5d6c', life: 1 }); }
    }
    w.items = w.items.filter((it) => it.x > -40 && !(it.hit && it.k === 'coin'));
    for (const p of w.parts) { p.y -= 40 * dt; p.life -= dt * 1.4; }
    w.parts = w.parts.filter((p) => p.life > 0);
    w.flash = Math.max(0, w.flash - dt * 3);
    drawRunner(cv, w);
    ui.rnRaf = requestAnimationFrame(step);
  };
  ui.rnRaf = requestAnimationFrame(step);
}
document.addEventListener('keydown', (e) => { if (ui.brk?.game === 'runner' && ui.sheetKey === 'break' && (e.code === 'Space' || e.key === 'ArrowUp')) { e.preventDefault(); if (ui.rnJump) ui.rnJump(); } });
$('#sheet')?.addEventListener('close', () => { if (ui.brk) { stopBreakTimers(); ui.brk = null; } });
// Step-away nudges: after a losing run of paper calls, or a long desk session.
ui.sessionStart = Date.now();
function maybeNudge() {
  const st = breakStore();
  const n = stepAwayNudge({ closed: loadTrainer().closed || [], sessionStart: ui.sessionStart, now: Date.now(), lastNudgeAt: st.lastNudgeAt });
  if (!n) return;
  if (n.kind === 'long' && groupOf(ui.tab) !== 'desk') return;
  saveBreak({ ...st, lastNudgeAt: Date.now() });
  ui.brkNudge = n;
  showNudge(n);
}
function showNudge(n) {
  document.getElementById('bkNudgeFloat')?.remove();
  const el = document.createElement('div');
  el.id = 'bkNudgeFloat'; el.className = 'bk-float'; el.setAttribute('role', 'status');
  el.innerHTML = `<img src="nova/nova-calm.webp" alt="" width="44" height="44"><div><b>${esc(n.title)}</b><p>${esc(n.text)}</p><div class="bk-float-acts"><button type="button" class="btn ok" data-nudge-go>Take a break</button><button type="button" class="btn ghost" data-nudge-no>Not now</button></div></div>`;
  document.body.appendChild(el);
  el.querySelector('[data-nudge-go]').onclick = () => { el.remove(); openBreak('nudge'); };
  el.querySelector('[data-nudge-no]').onclick = () => el.remove();
  setTimeout(() => el.remove(), 30e3);
}
setInterval(() => { if (!document.hidden) maybeNudge(); }, 60e3);
function questStartHtml() {
  const s = academySummary(loadTrainer());
  const cards = [
    ['learn', 'brand/academy-sm.webp', 'Academy', s.next ? `Next: ${s.next.title}` : 'Every course finished', `${s.finished}/${s.lessons} lessons`],
    ['coach', 'brand/coach-sm.webp', 'Trade coach', 'Ideas with the math shown', 'Paper only'],
    ['break', 'brand/break-sm.webp', 'Take a break', 'Breathe or play a money game', `${breakStore().xp} break XP`],
  ];
  return `<section class="qs" aria-label="Quick starts">${cards.map(([t, img, title, sub, tag], i) => `<button type="button" class="qs-card" data-qs="${t}" style="--i:${i}"><img src="${img}" alt="" width="480" height="268" loading="lazy" decoding="async"><span><b>${esc(title)}</b><small>${esc(sub)}</small><em>${esc(tag)}</em></span></button>`).join('')}</section>`;
}
function bindBreak(root) {
  if (!root) return;
  root.querySelectorAll('[data-qs]').forEach((b) => (b.onclick = () => { haptic(8); ui.tab = b.dataset.qs; render(); window.scrollTo(0, 0); }));
  root.querySelectorAll('[data-learn-seg]').forEach((b) => (b.onclick = () => { ui.tab = b.dataset.learnSeg; haptic(6); render(); window.scrollTo(0, 0); }));
  root.querySelectorAll('[data-brk]').forEach((b) => (b.onclick = () => { if (b.dataset.locked) { haptic(14); sfx('bad'); toast({ text: `Reach level ${b.dataset.locked} to unlock. Every game you finish earns XP.` }); return; } startGame(b.dataset.brk); }));
  const tgl = (sel, key) => root.querySelectorAll(sel).forEach((b) => (b.onclick = () => { const a = arcadeStore(); saveArcade({ ...a, [key]: !a[key] }); haptic(6); if (key === 'sfx' && !a.sfx) { ui.gestured = true; sfx('ok'); } render(); }));
  tgl('[data-az-sfx]', 'sfx'); tgl('[data-az-relaxed]', 'relaxed'); tgl('[data-az-hard]', 'hard');
  root.querySelectorAll('[data-az-skin]').forEach((b) => (b.onclick = () => { const xp = breakStore().xp; const opts = ['coin', ...(unlocked(xp, 'skin-nova') ? ['nova'] : []), ...(unlocked(xp, 'skin-gold') ? ['gold'] : [])]; const a = arcadeStore(); saveArcade({ ...a, skin: opts[(opts.indexOf(a.skin) + 1) % opts.length] }); haptic(6); sfx('buy'); render(); }));
  root.querySelectorAll('[data-az-lb]').forEach((b) => (b.onclick = () => { ui.azLb = b.dataset.azLb; haptic(6); render(); }));
}

function bindR8(root) {
  if (!root) return;
  root.querySelectorAll('[data-office-bot]').forEach((el) => {
    el.onclick = () => openOfficeBot(el.dataset.officeBot);
    el.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openOfficeBot(el.dataset.officeBot); } };
  });
  root.querySelectorAll('[data-office-filter]').forEach((b) => (b.onclick = () => { ui.officeFilter = b.dataset.officeFilter; haptic(6); render(); }));
  root.querySelectorAll('[data-office-retry]').forEach((b) => (b.onclick = () => { loadBets(true); toast({ text: 'Checking for bot records…' }); }));
  root.querySelectorAll('[data-ladder-open]').forEach((b) => (b.onclick = () => { const k = b.dataset.ladderOpen; ui.ladderOpen = ui.ladderOpen === k ? '' : k; haptic(6); render(); }));
  root.querySelectorAll('[data-draft]').forEach((b) => (b.onclick = (e) => { e.preventDefault(); haptic(8); openDraft(); }));
  bindFollow(root);
  root.querySelectorAll('[data-nova-open]').forEach((b) => (b.onclick = () => openNova()));
}


// ---- R9: Nova, the in-app manager ----
// Words -> typed action (engine/manager.js) -> preview card -> Confirm writes
// the stores -> Undo puts the "before" values back. Paper only; no action can
// move money, and real-money words are hard-blocked.
const novaStore = {
  goals: { get: () => goals(), set: (v) => { ui.goals = v; saveGoals(); } },
  budgets: { get: () => cleanBudgets(readJson('gd.budgets', [])), set: (v) => localStorage.setItem('gd.budgets', JSON.stringify(cleanBudgets(v))) },
  plans: { get: () => cleanPlans(readJson('gd.plans', [])), set: (v) => localStorage.setItem('gd.plans', JSON.stringify(cleanPlans(v))) },
  portfolios: { get: () => portfolios(), set: (v) => { ui.portfolios = (v || []).map((p) => cleanPortfolio(p)); savePortfolios(); } },
  alertRules: { get: () => alertRules(), set: (v) => { ui.alertRules = cleanRules(v || []); saveAlerts(); } },
  follows: { get: () => follows(), set: (v) => setFollows(v || {}) },
  bets: { get: () => ({ ...ui.bets }), set: (v) => setBets(normalizeBetSettings(v), true) },
  checkin: { get: () => cleanCheckin(readJson('gd.checkin', null)), set: (v) => { if (v) localStorage.setItem('gd.checkin', JSON.stringify(cleanCheckin(v))); else localStorage.removeItem('gd.checkin'); } },
  tm: { get: () => ({ ...tmParams() }), set: (v) => { ui.tm = { ...TM_DEFAULT, ...(v || {}) }; localStorage.setItem('gd.tm', JSON.stringify(ui.tm)); } },
  hustles: { get: () => cleanHustles(readJson('gd.hustles', [])), set: (v) => localStorage.setItem('gd.hustles', JSON.stringify(cleanHustles(v))) },
  tickerWatch: { get: () => cleanTickerWatch(readJson('gd.tickerWatch', [])), set: (v) => localStorage.setItem('gd.tickerWatch', JSON.stringify(cleanTickerWatch(v))) },
};
function novaReduced() { return !ui.motion || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
function novaCtx() {
  const rows = rateRows();
  const best = rows.filter((x) => x.kind === 'cash' && Number.isFinite(x.rateHigh ?? x.rate)).sort((a, b) => (b.rateHigh ?? b.rate) - (a.rateHigh ?? a.rate))[0];
  return {
    now: Date.now(), accounts: accounts(), goals: goals(), budgets: novaStore.budgets.get(), plans: novaStore.plans.get(), portfolios: portfolios(), pfPrices: ui.pfPrices || null,
    bets: ui.bets, follows: follows(), alertRules: alertRules(), checkin: novaStore.checkin.get(), tm: tmParams(), tickerWatch: novaStore.tickerWatch.get(), hustles: novaStore.hustles.get(),
    betsDoc: ui.betsDoc || null, focus: ui.focus || null, bots: Object.keys(ui.betsDoc?.bots || {}), coins: (ui.coinWatch?.picks || []).map((c) => ({ ca: c.ca, symbol: c.symbol })).filter((c) => c.ca && c.symbol),
    spots: live?.spots || {}, bestCash: best ? { rate: best.rateHigh ?? best.rate, name: best.name } : null, cpi: ui.rates?.cpi?.yoy,
  };
}
function novaState() { if (!ui.nova) ui.nova = { feed: [], seq: 0, plans: {} }; return ui.nova; }
function novaHistory() { return cleanHistory(readJson(HISTORY_KEY, [])); }
function saveNovaHistory(h) { try { localStorage.setItem(HISTORY_KEY, JSON.stringify(cleanHistory(h))); } catch {} }
function novaHero() {
  const accts = accounts();
  if (!accts.length) return { now: Date.now(), reduced: novaReduced() };
  const nw = netWorth(accts);
  const g = goalRows();
  return { net: nw.net, sub: g.length ? `Net worth · ${g.filter((x) => x.p.done).length} of ${g.length} goals done` : 'Net worth, from the balances you entered', now: Date.now(), reduced: novaReduced() };
}
function paintNova({ scroll = true } = {}) {
  const d = $('#nova');
  if (!d) return;
  const st = novaState();
  const body = $('#novaBody');
  const wrap = body.querySelector('.nv-wrap');
  if (wrap) wrap.classList.toggle('nv-compact', st.feed.length > 1);
  if (!wrap) body.innerHTML = novaHtml({ hero: novaHero(), feed: st.feed, busy: st.busy, ai: ui.novaEndpoint ? (novaAiOn() ? 'on' : 'off') : '' });
  else { $('#novaFeed').innerHTML = st.feed.map(entryHtml).join('') + (st.busy ? `<p class="nv-typing" aria-label="${MANAGER_NAME} is thinking"><i></i><i></i><i></i></p>` : ''); }
  bindNova(body);
  if (scroll) { const f = $('#novaFeed'); const last = f?.lastElementChild; if (last) last.scrollIntoView({ block: 'end', behavior: novaReduced() ? 'auto' : 'smooth' }); }
}
function novaMood(kind) {
  const v = $('#novaBody [data-nv-vid]');
  if (!v || novaReduced()) return;
  const src = kind === 'work' ? 'nova/nova-work' : 'nova/nova-idle';
  if (v.dataset.mood === kind) return;
  v.dataset.mood = kind;
  v.innerHTML = `<source src="${src}.webm" type="video/webm"><source src="${src}.mp4" type="video/mp4">`;
  v.load(); v.play?.().catch(() => {});
}
function openNova(first) {
  const d = $('#nova');
  if (!d) return;
  r8Load(); loadRates(); loadPortfolioPrices(); if (!ui.coinWatch) loadCoins?.();
  const st = novaState();
  if (!st.feed.length) st.feed.push({ kind: 'brief', live: true, items: novaBriefing(novaCtx()) });
  // Data files land a moment after open; refresh the first plan while it is still the only card.
  for (const ms of [1500, 4000]) setTimeout(() => { const s2 = novaState(); if (s2.feed.length === 1 && s2.feed[0].live && $('#nova')?.open) { s2.feed[0].items = novaBriefing(novaCtx()); paintNova({ scroll: false }); } }, ms);
  $('#novaBody').innerHTML = '';
  if (!d.open) { if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', ''); }
  document.documentElement.classList.add('nova-open');
  paintNova();
  if (first) novaAsk(first);
  else setTimeout(() => { if (window.innerWidth >= 900) $('#novaIn')?.focus(); }, 60);
  haptic(10);
}
function closeNova() {
  const d = $('#nova');
  if (!d?.open) return;
  d.classList.add('closing');
  setTimeout(() => { d.classList.remove('closing'); d.close?.(); d.removeAttribute('open'); document.documentElement.classList.remove('nova-open'); }, novaReduced() ? 0 : 220);
  if (ui.tab === 'nova') { ui.tab = 'hub'; }
  render();
}
// Optional model endpoint from nova-config.json (no keys, just a URL).
function novaAiOn() { return !!ui.novaEndpoint && localStorage.getItem(AI_KEY) !== '0'; }
fetch(`nova-config.json?v=${Math.floor(Date.now() / 600e3)}`, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((c) => { ui.novaEndpoint = cleanEndpoint(c?.endpoint); }).catch(() => { ui.novaEndpoint = ''; });
function novaAsk(text) {
  const st = novaState();
  const q = String(text || '').trim();
  if (!q) return;
  st.feed.push({ kind: 'me', text: q });
  const ri = resumeIntent(q);
  if (ri) { novaResume(ri); return; }
  st.busy = true; novaMood('work'); paintNova();
  const t0 = Date.now();
  const ctx = novaCtx();
  understand(q, ctx, { endpoint: ui.novaEndpoint || '', enabled: novaAiOn(), online: navigator.onLine !== false }).then((action) => {
    const wait = Math.max(0, (novaReduced() ? 0 : 520) - (Date.now() - t0));
    setTimeout(() => {
      st.busy = false;
      novaRun(action, novaCtx());
      setTimeout(() => novaMood('idle'), 2400);
    }, wait);
  });
}
// "build my resume" / "what career fits me": answered on the device. The
// resume is never sent to Nova's model endpoint.
function novaResume(kind, tries = 0) {
  const st = novaState();
  const empty = resumeEmpty(resumeStore());
  if (kind === 'build') st.feed.push({ kind: 'career', title: "Let's build your resume", text: 'Answer a few questions or fill in the full form. I turn plain duties into strong bullets, and it all stays on this device.', actions: [['guided', 'Start guided'], ['form', 'Full form'], ['import', 'Import mine']] });
  else if (kind === 'import' || empty) st.feed.push({ kind: 'career', title: kind === 'import' ? 'Import your resume' : 'First I need a resume to read', text: 'Import a PDF, Word or text file, or build one in a few questions. I read it on this device; nothing is uploaded.', actions: kind === 'import' ? [['import', 'Import a resume'], ['guided', 'Build one instead']] : [['guided', 'Build my resume'], ['import', 'Import a resume']] });
  else {
    loadCareers(); loadCareerSkills();
    const cm = careerMatch(resumeStore(), '');
    if (!cm) { if (tries < 8) { st.busy = true; paintNova(); setTimeout(() => novaResume(kind, tries + 1), 400); return; } st.busy = false; st.feed.push({ kind: 'need', text: 'I could not load the career data. Try again in a moment.' }); paintNova(); return; }
    st.feed.push({ kind: 'career', title: 'Careers that fit your resume', text: novaRead(cm.profile, cm.res), top: cm.res.top.slice(0, 3).map((m) => ({ title: m.row.title, pay: m.row.pay, growth: m.row.growth, score: m.score })), actions: [['match', 'See skills to build and the money move'], ['form', 'Edit my resume']] });
  }
  st.busy = false;
  if (st.feed.length > 40) st.feed = st.feed.slice(-40);
  novaMood('happy'); setTimeout(() => novaMood('idle'), 1800);
  paintNova();
}
function novaRun(action, ctx = novaCtx()) {
  const st = novaState();
  if (action.type === 'undo.last') { novaUndo(); return; }
  const p = novaPlan(action, ctx);
  if (!p.ok) st.feed.push({ kind: 'need', text: p.need });
  else if (p.kind === 'blocked') { st.feed.push({ kind: 'blocked', plan: p }); haptic([20, 40, 20]); }
  else if (p.brief) st.feed.push({ kind: 'brief', items: p.brief });
  else if (p.summary) st.feed.push({ kind: 'summary', summary: p.summary });
  else if (p.explain) st.feed.push({ kind: 'explain', explain: p.explain });
  else if (p.help) st.feed.push({ kind: 'help', plan: p });
  else { const id = `n${++st.seq}`; p.via = action.via; st.plans[id] = p; st.feed.push({ kind: 'preview', id, plan: p, state: 'pending' }); }
  if (st.feed.length > 40) st.feed = st.feed.slice(-40);
  paintNova();
}
function novaApply(id) {
  const st = novaState();
  const e = st.feed.find((x) => x.id === id);
  if (!e || e.state !== 'pending') return;
  if (DEMO) { toast({ text: 'Demo view. Changes are off.' }); return; }
  const p = e.plan;
  const before = {};
  for (const o of p.ops) before[o.store] = novaStore[o.store].get();
  for (const o of p.ops) novaStore[o.store].set(o.after);
  if (p.ops.length) saveNovaHistory(novaRecord(novaHistory(), p, before));
  e.state = 'done';
  haptic([10, 20, 10]);
  if (p.nav?.open === 'draft') { closeNova(); openDraft(); return; }
  if (p.nav?.open === 'fit') { closeNova(); openFit(); return; }
  if (p.nav?.open === 'market') { closeNova(); ui.tab = 'grow'; ui.grow = 'today'; ui.mbOnly = false; render(); window.scrollTo(0, 0); return; }
  if (p.nav?.open === 'lifepath') {
    closeNova(); ui.tab = 'earn'; ui.earn = 'lifepath';
    const lp = lpStore(); const loc = p.nav.location || lp.location;
    if (p.nav.location && hasAnswers(lp)) saveLp({ ...lp, location: p.nav.location });
    if (!hasAnswers(lp)) ui.lfDraft = { ...lp, location: loc, field: p.nav.title || lp.field };
    render(); window.scrollTo(0, 0); return;
  }
  if (p.nav?.tab) {
    const tab = p.nav.tab;
    if (['rates', 'portfolios', 'time', 'avenues'].includes(tab)) { ui.grow = tab; ui.tab = 'grow'; } else if (tab === 'games') ui.tab = 'break'; else if (tab === 'challenges') { ui.tab = 'save'; ui.save = 'challenges'; } else if (tab === 'lifepath') { ui.tab = 'earn'; ui.earn = 'lifepath'; } else ui.tab = tab;
    if (!p.ops.length) { closeNova(); window.scrollTo(0, 0); return; }
  }
  if (p.type === 'portfolio.create' || p.type === 'portfolio.rebalance') ui.grow = 'portfolios';
  novaFlash('happy');
  paintNova({ scroll: false });
  render();
  toast({ text: `${p.title}. Saved on this device. Undo is on the card.` });
}
function novaFlash(mood) {
  const av = $('#novaBody .nv-av');
  if (!av) return;
  av.classList.remove('is-happy'); void av.offsetWidth; av.classList.add(`is-${mood}`);
  setTimeout(() => av.classList.remove(`is-${mood}`), 1400);
}
function novaUndo(id) {
  const st = novaState();
  const res = undoLast(novaHistory());
  if (!res.ok) { st.feed.push({ kind: 'need', text: 'Nothing to undo yet.' }); paintNova(); return; }
  for (const o of res.ops) novaStore[o.store].set(o.after);
  saveNovaHistory(res.history);
  const card = id ? st.feed.find((x) => x.id === id) : [...st.feed].reverse().find((x) => x.kind === 'preview' && x.state === 'done' && x.plan.ops.length);
  if (card) card.state = 'undone';
  st.feed.push({ kind: 'note', text: `Undone: ${res.title}. Everything is back the way it was.` });
  haptic(8); paintNova(); render();
}
function novaDownload(name, text, type) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
function bindNova(root) {
  root.querySelectorAll('[data-nova-close]').forEach((b) => (b.onclick = closeNova));
  root.querySelectorAll('[data-nv-rs]').forEach((b) => (b.onclick = () => { haptic(8); closeNova(); ui.tab = 'earn'; ui.earn = 'resume'; ui.rs = { ...(ui.rs || { step: 0, help: '', duties: [] }), mode: b.dataset.nvRs }; render(); window.scrollTo(0, 0); }));
  root.querySelectorAll('[data-nv-cmd]').forEach((b) => (b.onclick = () => { const c = b.dataset.nvCmd; if (c === 'open accounts') { closeNova(); openAccounts(); return; } novaAsk(c); }));
  root.querySelectorAll('[data-nv-confirm]').forEach((b) => (b.onclick = () => novaApply(b.dataset.nvConfirm)));
  root.querySelectorAll('[data-nv-cancel]').forEach((b) => (b.onclick = () => { const e = novaState().feed.find((x) => x.id === b.dataset.nvCancel); if (e) e.state = 'cancelled'; haptic(6); paintNova({ scroll: false }); }));
  root.querySelectorAll('[data-nv-undo]').forEach((b) => (b.onclick = () => novaUndo(b.dataset.nvUndo)));
  root.querySelectorAll('[data-nv-export]').forEach((b) => (b.onclick = () => { novaDownload('settings.json', settingsFileText(ui.bets), 'application/json'); toast({ text: 'Saved settings.json. Commit it as data/settings.json for the runner.' }); }));
  root.querySelectorAll('[data-nv-ics]').forEach((b) => (b.onclick = () => { const c = novaStore.checkin.get(); if (c) { novaDownload('questpenny-check-in.ics', checkinIcs(c), 'text/calendar'); toast({ text: 'Calendar file saved. Open it to add the weekly check-in.' }); } }));
  root.querySelectorAll('[data-nv-ai]').forEach((b) => (b.onclick = () => { localStorage.setItem(AI_KEY, novaAiOn() ? '0' : '1'); toast({ text: novaAiOn() ? 'AI on. Unclear requests go to the model; you still confirm every change.' : 'AI off. Nova uses its keyword rules only.' }); $('#novaBody').innerHTML = ''; paintNova({ scroll: false }); }));
  const f = root.querySelector('[data-nv-ask]');
  if (f) f.onsubmit = (e) => { e.preventDefault(); const v = f.q.value; f.q.value = ''; novaAsk(v); };
}
function novaCheckin() {
  const c = novaStore.checkin.get();
  const last = localStorage.getItem('gd.checkinLast');
  if (!checkinDue(c, last, Date.now())) return;
  localStorage.setItem('gd.checkinLast', new Date().toISOString());
  const items = novaBriefing(novaCtx());
  ui.inbox = addToInbox(inbox(), [{ id: `checkin-${new Date().toISOString().slice(0, 10)}`, type: 'checkin', title: `${MANAGER_NAME}: weekly money check-in`, body: items.slice(0, 3).map((i) => i.title).join(' · ') || 'Open Nova for your plan.', at: Date.now(), read: false }]);
  saveAlerts(); paintBell();
  const orb = $('#novaOrb'); if (orb) orb.classList.add('has-news');
}
setInterval(() => novaCheckin(), 60e3);
setTimeout(() => novaCheckin(), 8000);
(function bootNova() {
  const orb = $('#novaOrb');
  if (orb) orb.onclick = () => { orb.classList.remove('has-news'); openNova(); };
  const d = $('#nova');
  if (d) { d.addEventListener('cancel', (e) => { e.preventDefault(); closeNova(); }); d.addEventListener('click', (e) => { if (e.target === d) closeNova(); }); }
  const q = new URLSearchParams(location.search);
  if (q.get('tab') === 'nova' || q.get('nova')) setTimeout(() => openNova(q.get('ask') || ''), 400);
})();
