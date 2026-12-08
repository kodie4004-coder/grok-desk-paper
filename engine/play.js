// Two real-time arcade games. Pure rules are exported for tests; mountRide and
// mountCatch drive a <canvas> with requestAnimationFrame and call back on end.
//  - Ride the chart: a real price history prints live. Hold to be in, let go
//    to cash out. You race a plain buy-and-hold of the same window.
//  - Coin catcher: catch savings, dodge fees and impulse buys. Three hearts.
// Reduced motion: slower, no shake, fewer particles. Paper only, no money.

// ---------- Ride the chart: rules ----------
export const RIDE_START = 1000;
export const RIDE_FEE = 0.001; // a made-up 0.1% each time you jump in or out, to show what churn costs
export const RIDE_POINTS = 120;
function rng(seed = 1) { let a = seed >>> 0 || 1; return () => { a ^= a << 13; a ^= a >>> 17; a ^= a << 5; return ((a >>> 0) % 1e9) / 1e9; }; }

// Pick a window of real closes. Stocks: daily closes. Crypto: 1-minute closes.
export function rideWindow({ stocks = null, crypto = null } = {}, seed = Date.now()) {
  const r = rng(seed); for (let k = 0; k < 8; k++) r();
  const pool = [];
  for (const [t, v] of Object.entries(stocks?.tickers || {})) if (Array.isArray(v?.c) && v.c.length > RIDE_POINTS + 5) pool.push({ kind: 'stock', t, v });
  const cryptoPool = Object.entries(crypto?.closes || {}).filter(([, v]) => Array.isArray(v) && v.length > RIDE_POINTS * 2);
  const useCrypto = cryptoPool.length && (!pool.length || r() < 0.25);
  if (useCrypto) {
    const [t, v] = cryptoPool[Math.floor(r() * cryptoPool.length)];
    const step = 3; const len = RIDE_POINTS * step; const i0 = Math.floor(r() * (v.length - len));
    const pts = []; for (let i = 0; i < RIDE_POINTS; i++) pts.push(v[i0 + i * step].px);
    return { kind: 'crypto', ticker: t, prices: pts, from: v[i0].t, to: v[i0 + len - step].t, every: '3-minute', source: 'Coinbase' };
  }
  if (!pool.length) return null;
  const { t, v } = pool[Math.floor(r() * pool.length)];
  const i0 = Math.floor(r() * (v.c.length - RIDE_POINTS));
  return { kind: 'stock', ticker: t, prices: v.c.slice(i0, i0 + RIDE_POINTS), from: v.d[i0], to: v.d[i0 + RIDE_POINTS - 1], every: 'daily', source: 'Yahoo Finance' };
}
export function rideStart(win) { return { win, i: 0, cash: RIDE_START, units: 0, inAt: null, rides: 0, wins: 0, fees: 0, combo: 0, maxCombo: 0, last: null, done: false }; }
export const rideValue = (st, i = st.i) => st.cash + st.units * st.win.prices[Math.min(i, st.win.prices.length - 1)];
export function rideHold(st, on) {
  const px = st.win.prices[st.i];
  if (st.done || !px) return st;
  if (on && st.units === 0) { const fee = st.cash * RIDE_FEE; return { ...st, units: (st.cash - fee) / px, cash: 0, fees: st.fees + fee, inAt: rideValue(st) }; }
  if (!on && st.units > 0) {
    const gross = st.units * px; const fee = gross * RIDE_FEE; const cash = gross - fee;
    const pnl = cash - st.inAt; const win = pnl > 0;
    const combo = win ? st.combo + 1 : 0;
    return { ...st, units: 0, cash, fees: st.fees + fee, rides: st.rides + 1, wins: st.wins + (win ? 1 : 0), combo, maxCombo: Math.max(st.maxCombo, combo), last: { pnl, pct: pnl / st.inAt }, inAt: null };
  }
  return st;
}
export function rideTick(st) {
  if (st.done) return st;
  const i = st.i + 1;
  if (i >= st.win.prices.length) { const out = rideHold({ ...st }, false); return { ...out, i: st.win.prices.length - 1, done: true }; }
  return { ...st, i };
}
export function rideResult(st) {
  const p = st.win.prices; const hold = RIDE_START * (1 - RIDE_FEE) * (p[p.length - 1] / p[0]) * (1 - RIDE_FEE);
  const you = rideValue(st, p.length - 1);
  const beat = you > hold + 0.005;
  const lesson = st.rides === 0 ? 'You sat out the whole ride. Cash is safe, but it never grows.'
    : beat ? 'You beat buy-and-hold this time. Over many tries, most people who trade in and out end up behind: fees add up and the best days are easy to miss.'
      : 'Buy-and-hold won this one. Jumping in and out costs fees and often misses the best days. Morningstar\'s yearly Mind the Gap study finds the average fund investor earns less than the funds they own, mostly from timing.';
  return { you, hold, beat, pts: Math.round(you), lesson };
}

// ---------- Coin catcher: rules ----------
export const CATCH_SECONDS = 60;
export const CATCH_HEARTS = 3;
export const ITEMS = Object.freeze({
  coin: { v: 1, w: 50, r: 13, good: true, label: '+$1' },
  bill: { v: 5, w: 16, r: 16, good: true, label: '+$5' },
  gold: { v: 20, w: 3, r: 15, good: true, label: '+$20 match!' },
  fee: { v: -5, w: 15, r: 15, bad: true, heart: true, label: '−$5 fee' },
  bag: { v: -10, w: 11, r: 17, bad: true, label: '−$10 impulse buy' },
  shield: { v: 0, w: 2.5, r: 15, power: 'shield', label: 'Emergency fund!' },
  magnet: { v: 0, w: 2.5, r: 15, power: 'magnet', label: 'Auto-save!' },
});
export function pickItem(r = Math.random()) {
  const tot = Object.values(ITEMS).reduce((a, b) => a + b.w, 0); let x = r * tot;
  for (const [k, v] of Object.entries(ITEMS)) { x -= v.w; if (x <= 0) return k; }
  return 'coin';
}
export const catchMult = (combo) => (combo >= 20 ? 3 : combo >= 10 ? 2 : combo >= 5 ? 1.5 : 1);
export function catchStart() { return { t: 0, saved: 0, hearts: CATCH_HEARTS, combo: 0, maxCombo: 0, caught: 0, fees: 0, impulse: 0, shield: false, magnetT: 0, done: false }; }
export function catchHit(st, kind) {
  const it = ITEMS[kind]; if (!it || st.done) return { st, fx: null };
  const s = { ...st };
  if (it.power === 'shield') { s.shield = true; return { st: s, fx: { kind: 'power', label: it.label } }; }
  if (it.power === 'magnet') { s.magnetT = 5; return { st: s, fx: { kind: 'power', label: it.label } }; }
  if (it.bad) {
    if (s.shield) { s.shield = false; return { st: s, fx: { kind: 'block', label: 'Blocked by your emergency fund' } }; }
    s.saved = Math.max(0, s.saved + it.v); s.combo = 0;
    if (kind === 'fee') s.fees += 1; else s.impulse += 1;
    if (it.heart) s.hearts -= 1;
    if (s.hearts <= 0) s.done = true;
    return { st: s, fx: { kind: 'bad', label: it.label } };
  }
  s.combo += 1; s.maxCombo = Math.max(s.maxCombo, s.combo); s.caught += 1;
  const m = catchMult(s.combo); const v = Math.round(it.v * m * 100) / 100; s.saved += v;
  return { st: s, fx: { kind: kind === 'gold' ? 'gold' : 'good', label: m > 1 ? `+$${v} ×${m}` : it.label, mult: m } };
}
export function catchMiss(st, kind) { const it = ITEMS[kind]; if (!it?.good || st.done) return st; return { ...st, combo: 0 }; }
export function catchResult(st) {
  const lesson = st.fees + st.impulse === 0 ? 'Not one leak. That is how savings stack up: catch the small stuff and dodge fees.'
    : `${st.fees} fee${st.fees === 1 ? '' : 's'} and ${st.impulse} impulse buy${st.impulse === 1 ? '' : 's'} got through. Small leaks are the easiest money to win back: autosave first (the magnet) and keep an emergency fund (the shield).`;
  return { pts: Math.round(st.saved * 10), saved: st.saved, lesson };
}

// ---------- shared canvas helpers ----------
function fit(cv, ratio, maxH) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = cv.clientWidth || 360; const H = Math.round(Math.min(maxH || 9999, W * ratio));
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.height = `${H}px`; }
  const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, W, H };
}
const money = (n, d = 2) => (n < 0 ? '−$' : '$') + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); }

// ---------- Ride the chart: engine ----------
export function mountRide(cv, win, { reduced = false, haptic = () => {}, sfx = () => {}, onEnd = () => {}, onHud = () => {} } = {}) {
  let st = rideStart(win); let holding = false; let raf = 0; let acc = 0; let last = performance.now(); let alive = true;
  const parts = []; const pops = []; let shake = 0; let flash = 0; let flashC = '61,255,154';
  const tickMs = reduced ? 330 : 250;
  const rides = []; let rideFrom = 0;
  const lo0 = Math.min(...win.prices), hi0 = Math.max(...win.prices);
  const set = (on) => {
    if (!alive || st.done || on === holding) return;
    const before = st; st = rideHold(st, on); holding = on;
    if (on) { rideFrom = st.i; haptic(8); sfx('buy'); }
    else if (before.units > 0) {
      rides.push([rideFrom, st.i]);
      const pnl = st.last?.pnl || 0;
      pops.push({ txt: `${pnl >= 0 ? '+' : ''}${money(pnl)}${st.combo >= 2 ? `  ×${st.combo} combo` : ''}`, c: pnl >= 0 ? '#3dff9a' : '#ff6b7d', life: 1.4, y: 0 });
      if (pnl >= 0) { haptic([10, 30, 10]); sfx(st.combo >= 2 ? 'combo' : 'coin', st.combo); flash = 1; flashC = '61,255,154'; if (!reduced) for (let k = 0; k < 18; k++) parts.push({ a: Math.random() * 6.28, v: 60 + Math.random() * 140, life: 1, c: k % 3 ? '#3dff9a' : '#ffd56a' }); }
      else { haptic(24); sfx('bad'); flash = 1; flashC = '255,107,125'; if (!reduced) shake = 8; }
    }
    onHud(st, holding);
  };
  const down = (e) => { if (e.button > 0) return; e.preventDefault(); cv.setPointerCapture?.(e.pointerId); set(true); };
  const up = () => set(false);
  const key = (e) => { if (e.code === 'Space') { e.preventDefault(); set(e.type === 'keydown'); } };
  cv.addEventListener('pointerdown', down); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('lostpointercapture', up);
  window.addEventListener('keydown', key); window.addEventListener('keyup', key);
  const draw = (dt) => {
    const { ctx, W, H } = fit(cv, 0.72, 420);
    ctx.save();
    if (shake > 0) { ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake); shake = Math.max(0, shake - dt * 40); }
    ctx.fillStyle = '#0a0a0b'; ctx.fillRect(-10, -10, W + 20, H + 20);
    ctx.strokeStyle = '#ffffff0d'; ctx.lineWidth = 1;
    for (let k = 1; k < 5; k++) { const y = Math.round((H * k) / 5) + 0.5; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    const pad = 16, top = 56, bot = H - 26;
    const shown = win.prices.slice(0, st.i + 1);
    const lo = Math.min(lo0, ...shown) * 0.998, hi = Math.max(hi0, ...shown) * 1.002;
    const X = (i) => pad + (i / (win.prices.length - 1)) * (W - pad * 2 - 64);
    const Y = (v) => bot - ((v - lo) / (hi - lo || 1)) * (bot - top);
    // Fill the part of the chart you rode.
    ctx.lineJoin = 'round'; ctx.lineWidth = 2.5;
    const up = shown[shown.length - 1] >= shown[0];
    ctx.beginPath(); shown.forEach((v, i) => (i ? ctx.lineTo(X(i), Y(v)) : ctx.moveTo(X(i), Y(v))));
    ctx.strokeStyle = holding ? '#3dff9a' : '#f4f3ef'; ctx.shadowColor = holding ? '#3dff9a' : 'transparent'; ctx.shadowBlur = holding && !reduced ? 12 : 0; ctx.stroke(); ctx.shadowBlur = 0;
    // Shade the stretches you rode: green when they paid, red when they cost you.
    const segs = holding ? [...rides, [rideFrom, st.i]] : rides;
    for (const [a, b] of segs) {
      if (b <= a) continue;
      const gain = win.prices[b] >= win.prices[a];
      ctx.beginPath(); ctx.moveTo(X(a), bot); for (let i = a; i <= b; i++) ctx.lineTo(X(i), Y(win.prices[i])); ctx.lineTo(X(b), bot); ctx.closePath();
      ctx.fillStyle = gain ? '#3dff9a26' : '#ff6b7d26'; ctx.fill();
    }
    const x = X(st.i), y = Y(shown[shown.length - 1]);
    ctx.fillStyle = holding ? '#3dff9a' : '#ff5a1f'; ctx.beginPath(); ctx.arc(x, y, 6 + (reduced ? 0 : Math.sin(performance.now() / 140) * 1.5), 0, 6.28); ctx.fill();
    // Price tag on the right edge.
    const tag = shown[shown.length - 1];
    ctx.font = '700 12px ui-monospace,Menlo,monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    rr(ctx, W - 70, y - 11, 64, 22, 6); ctx.fillStyle = up ? '#123d29' : '#3d1219'; ctx.fill();
    ctx.fillStyle = up ? '#3dff9a' : '#ff6b7d'; ctx.fillText(tag >= 1000 ? tag.toFixed(0) : tag.toFixed(2), W - 64, y + 1);
    // HUD: value and state.
    const val = rideValue(st); const pnl = val - RIDE_START;
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillStyle = '#97979c'; ctx.font = '700 10px ui-monospace,Menlo,monospace'; ctx.fillText('PAPER VALUE', pad, 12);
    ctx.fillStyle = pnl >= 0 ? '#f4f3ef' : '#ff6b7d'; ctx.font = '800 22px ui-monospace,Menlo,monospace'; ctx.fillText(money(val), pad, 24);
    ctx.textAlign = 'right'; ctx.font = '800 12px ui-monospace,Menlo,monospace';
    rr(ctx, W - 92, 14, 80, 26, 13); ctx.fillStyle = holding ? '#3dff9a' : '#1c1c1f'; ctx.fill();
    ctx.fillStyle = holding ? '#04140a' : '#f4f3ef'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(holding ? 'RIDING' : 'IN CASH', W - 52, 27);
    ctx.fillStyle = '#97979c'; ctx.font = '700 10px ui-monospace,Menlo,monospace'; ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(`${st.i + 1}/${win.prices.length} · ${win.every}`, W - 8, H - 8);
    // Particles and pops.
    for (const p of parts) { p.life -= dt * 1.6; const d = (1 - p.life) * p.v; ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.c; ctx.fillRect(x + Math.cos(p.a) * d, y + Math.sin(p.a) * d, 4, 4); }
    ctx.globalAlpha = 1;
    for (const p of pops) { p.life -= dt; p.y += dt * 36; ctx.globalAlpha = Math.max(0, Math.min(1, p.life)); ctx.fillStyle = p.c; ctx.font = '900 18px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.fillText(p.txt, W / 2, H / 2 - p.y); }
    ctx.globalAlpha = 1;
    if (flash > 0) { ctx.fillStyle = `rgba(${flashC},${flash * 0.12})`; ctx.fillRect(0, 0, W, H); flash = Math.max(0, flash - dt * 3); }
    if (!holding && st.i < 6 && !st.rides) { ctx.fillStyle = '#f4f3efcc'; ctx.font = '800 15px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.fillText('Hold to ride · let go to cash out', W / 2, H - 46); }
    ctx.restore();
    for (let k = parts.length - 1; k >= 0; k--) if (parts[k].life <= 0) parts.splice(k, 1);
    for (let k = pops.length - 1; k >= 0; k--) if (pops[k].life <= 0) pops.splice(k, 1);
  };
  const loop = (now) => {
    if (!alive) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now; acc += dt * 1000;
    while (acc >= tickMs && !st.done) {
      acc -= tickMs; const prev = rideValue(st); st = rideTick(st);
      if (holding && rideValue(st) > prev && !reduced) haptic(2);
      onHud(st, holding);
    }
    draw(dt);
    if (st.done) { alive = false; cleanup(); draw(0); onEnd(st, rideResult(st)); return; }
    raf = requestAnimationFrame(loop);
  };
  const cleanup = () => { cancelAnimationFrame(raf); cv.removeEventListener('pointerdown', down); cv.removeEventListener('pointerup', up); cv.removeEventListener('pointercancel', up); cv.removeEventListener('lostpointercapture', up); window.removeEventListener('keydown', key); window.removeEventListener('keyup', key); };
  raf = requestAnimationFrame(loop);
  return { stop: () => { alive = false; cleanup(); }, hold: set, state: () => st };
}

// ---------- Coin catcher: engine ----------
// Items are drawn as shapes, so they look the same on every phone (no emoji fonts needed).
function star(ctx, r) { ctx.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5; const d = k % 2 ? r * 0.45 : r; ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d); } ctx.closePath(); }
function heart(ctx, x, y, r, full) {
  ctx.save(); ctx.translate(x, y); ctx.beginPath(); ctx.moveTo(0, r * 0.9);
  ctx.bezierCurveTo(-r * 1.4, 0, -r * 0.9, -r * 1.1, 0, -r * 0.35); ctx.bezierCurveTo(r * 0.9, -r * 1.1, r * 1.4, 0, 0, r * 0.9);
  ctx.fillStyle = full ? '#ff4d6d' : '#ffffff22'; ctx.fill(); ctx.strokeStyle = full ? '#ffb3c1' : '#ffffff55'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore();
}
function drawItem(ctx, k, r) {
  ctx.lineWidth = 2;
  if (k === 'coin' || k === 'gold') {
    if (k === 'gold') { ctx.fillStyle = '#ffd56a'; star(ctx, r * 1.1); ctx.fill(); ctx.strokeStyle = '#fff3c4'; ctx.stroke(); ctx.fillStyle = '#7a4b00'; ctx.font = `900 ${Math.round(r * 0.7)}px system-ui,sans-serif`; ctx.fillText('20', 0, 1); return; }
    ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.28); ctx.fillStyle = '#f2b534'; ctx.fill(); ctx.strokeStyle = '#ffe08a'; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, r * 0.68, 0, 6.28); ctx.strokeStyle = '#b97a10'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#7a4b00'; ctx.font = `900 ${Math.round(r * 1.05)}px system-ui,sans-serif`; ctx.fillText('$', 0, 1); return;
  }
  if (k === 'bill') { rr(ctx, -r * 1.3, -r * 0.7, r * 2.6, r * 1.4, 4); ctx.fillStyle = '#2fbf71'; ctx.fill(); ctx.strokeStyle = '#b7f5d0'; ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, r * 0.45, 0, 6.28); ctx.fillStyle = '#1b8a50'; ctx.fill(); ctx.fillStyle = '#e9ffe9'; ctx.font = `900 ${Math.round(r * 0.75)}px system-ui,sans-serif`; ctx.fillText('5', 0, 1); return; }
  if (k === 'fee') {
    ctx.beginPath(); ctx.arc(0, 2, r, 0, 6.28); ctx.fillStyle = '#2a0f17'; ctx.fill(); ctx.strokeStyle = '#ff4d6d'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(r * 0.5, -r * 0.6); ctx.quadraticCurveTo(r * 0.9, -r * 1.3, r * 1.2, -r * 1.1); ctx.stroke();
    ctx.fillStyle = '#ffd56a'; ctx.beginPath(); ctx.arc(r * 1.2, -r * 1.1, 3, 0, 6.28); ctx.fill();
    ctx.fillStyle = '#ff8fa3'; ctx.font = `900 ${Math.round(r * 0.62)}px system-ui,sans-serif`; ctx.fillText('FEE', 0, 3); return;
  }
  if (k === 'bag') {
    ctx.strokeStyle = '#ffc2e2'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -r * 0.55, r * 0.45, Math.PI, 0); ctx.stroke();
    rr(ctx, -r * 0.85, -r * 0.55, r * 1.7, r * 1.5, 5); ctx.fillStyle = '#e8459b'; ctx.fill(); ctx.strokeStyle = '#ffc2e2'; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = `900 ${Math.round(r * 0.6)}px system-ui,sans-serif`; ctx.fillText('BUY', 0, r * 0.22); return;
  }
  if (k === 'shield') {
    ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(r * 0.9, -r * 0.6); ctx.quadraticCurveTo(r * 0.8, r * 0.6, 0, r); ctx.quadraticCurveTo(-r * 0.8, r * 0.6, -r * 0.9, -r * 0.6); ctx.closePath();
    ctx.fillStyle = '#3d7bff'; ctx.fill(); ctx.strokeStyle = '#cfe0ff'; ctx.stroke(); ctx.fillStyle = '#fff'; ctx.font = `900 ${Math.round(r * 0.8)}px system-ui,sans-serif`; ctx.fillText('+', 0, 0); return;
  }
  if (k === 'magnet') {
    ctx.lineCap = 'butt'; ctx.lineWidth = r * 0.55; ctx.strokeStyle = '#ff5a5a'; ctx.beginPath(); ctx.arc(0, -r * 0.1, r * 0.62, Math.PI, 0, true); ctx.stroke();
    ctx.strokeStyle = '#e8eef5'; ctx.beginPath(); ctx.moveTo(-r * 0.62, -r * 0.1); ctx.lineTo(-r * 0.62, -r * 0.55); ctx.moveTo(r * 0.62, -r * 0.1); ctx.lineTo(r * 0.62, -r * 0.55); ctx.stroke();
  }
}
export function mountCatch(cv, { reduced = false, haptic = () => {}, sfx = () => {}, onEnd = () => {}, onHud = () => {} } = {}) {
  let st = catchStart(); let raf = 0; let last = performance.now(); let alive = true;
  const items = []; const parts = []; const pops = []; let spawn = 0.3; let shake = 0; let squash = 0; let flash = 0;
  const jar = { x: 0.5, tx: 0.5 };
  const keys = { l: false, r: false };
  const move = (e) => { const r = cv.getBoundingClientRect(); jar.tx = Math.max(0.06, Math.min(0.94, (e.clientX - r.left) / r.width)); };
  const down = (e) => { e.preventDefault(); cv.setPointerCapture?.(e.pointerId); move(e); };
  const key = (e) => { if (e.key === 'ArrowLeft' || e.key === 'a') { keys.l = e.type === 'keydown'; e.preventDefault(); } if (e.key === 'ArrowRight' || e.key === 'd') { keys.r = e.type === 'keydown'; e.preventDefault(); } };
  cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move);
  window.addEventListener('keydown', key); window.addEventListener('keyup', key);
  const loop = (now) => {
    if (!alive) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const { ctx, W, H } = fit(cv, 1.15, Math.max(360, Math.min(560, window.innerHeight * 0.62)));
    st = { ...st, t: st.t + dt }; if (st.magnetT > 0) st.magnetT = Math.max(0, st.magnetT - dt);
    if (keys.l) jar.tx = Math.max(0.06, jar.tx - dt * 1.2); if (keys.r) jar.tx = Math.min(0.94, jar.tx + dt * 1.2);
    jar.x += (jar.tx - jar.x) * Math.min(1, dt * 18);
    const level = Math.min(1, st.t / CATCH_SECONDS); const fall = (reduced ? 150 : 190) + level * (reduced ? 120 : 230);
    spawn -= dt;
    if (spawn <= 0) { spawn = Math.max(0.26, 0.75 - level * 0.45) * (0.7 + Math.random() * 0.6); const k = pickItem(); items.push({ k, x: 24 + Math.random() * (W - 48), y: -20, vy: fall * (0.85 + Math.random() * 0.3), rot: Math.random() * 6, vr: (Math.random() - 0.5) * 3 }); }
    const jx = jar.x * W, jy = H - 48, jw = 70;
    for (const it of items) {
      it.y += it.vy * dt; it.rot += it.vr * dt;
      if (st.magnetT > 0 && ITEMS[it.k].good) it.x += (jx - it.x) * Math.min(1, dt * 3);
      if (!it.gone && it.y > jy - 26 && it.y < jy + 10 && Math.abs(it.x - jx) < jw / 2 + ITEMS[it.k].r * 0.6) {
        it.gone = true; const r = catchHit(st, it.k); st = r.st; const fx = r.fx;
        if (fx) {
          const good = fx.kind === 'good' || fx.kind === 'gold';
          pops.push({ x: it.x, y: jy - 40, txt: fx.label, c: good ? (fx.kind === 'gold' ? '#ffd56a' : '#3dff9a') : fx.kind === 'bad' ? '#ff6b7d' : '#9ec5ff', life: 1 });
          if (good) { squash = 1; haptic(fx.kind === 'gold' ? [10, 20, 10] : 6); sfx(fx.kind === 'gold' ? 'gold' : st.combo >= 5 && st.combo % 5 === 0 ? 'combo' : 'coin', Math.floor(st.combo / 5)); if (!reduced) for (let k = 0; k < (fx.kind === 'gold' ? 16 : 6); k++) parts.push({ x: it.x, y: jy - 20, vx: (Math.random() - 0.5) * 220, vy: -Math.random() * 260, life: 0.8, c: fx.kind === 'gold' ? '#ffd56a' : '#3dff9a' }); }
          else if (fx.kind === 'bad') { haptic([30, 40, 30]); sfx('fee'); flash = 1; if (!reduced) shake = 10; }
          else { haptic(12); sfx('buy'); }
          onHud(st);
        }
      }
      if (!it.gone && it.y > H + 30) { it.gone = true; st = catchMiss(st, it.k); }
    }
    for (let k = items.length - 1; k >= 0; k--) if (items[k].gone) items.splice(k, 1);
    if (st.t >= CATCH_SECONDS) st = { ...st, done: true };
    // Draw.
    ctx.save();
    if (shake > 0) { ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake); shake = Math.max(0, shake - dt * 50); }
    const bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#1b1240'); bg.addColorStop(1, '#0a1a24'); ctx.fillStyle = bg; ctx.fillRect(-10, -10, W + 20, H + 20);
    ctx.fillStyle = '#ffffff18'; for (let k = 0; k < 30; k++) ctx.fillRect((k * 89) % W, (k * 47 + (reduced ? 0 : st.t * 8)) % H, 2, 2);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const it of items) { ctx.save(); ctx.translate(it.x, it.y); if (!reduced) ctx.rotate(Math.sin(it.rot) * 0.35); drawItem(ctx, it.k, ITEMS[it.k].r); ctx.restore(); }
    // The jar squashes when it catches something.
    squash = Math.max(0, squash - dt * 5); const sw = 1 + squash * 0.12, sh = 1 - squash * 0.1;
    ctx.save(); ctx.translate(jx, jy); ctx.scale(sw, sh);
    if (st.shield) { ctx.strokeStyle = '#9ec5ff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, -8, 48, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke(); }
    if (st.magnetT > 0) { ctx.strokeStyle = '#ffd56a88'; ctx.setLineDash([4, 6]); ctx.beginPath(); ctx.arc(0, -8, 58, Math.PI, 0); ctx.stroke(); ctx.setLineDash([]); }
    const glass = ctx.createLinearGradient(-35, 0, 35, 0); glass.addColorStop(0, '#9ef0ff55'); glass.addColorStop(0.5, '#ffffff22'); glass.addColorStop(1, '#9ef0ff55');
    rr(ctx, -jw / 2, -34, jw, 52, 14); ctx.fillStyle = glass; ctx.fill(); ctx.strokeStyle = '#d8faffcc'; ctx.lineWidth = 2; ctx.stroke();
    const fill = Math.min(1, st.saved / 400); rr(ctx, -jw / 2 + 4, 14 - 44 * fill, jw - 8, 44 * fill, 10); ctx.fillStyle = '#ffd56acc'; ctx.fill();
    rr(ctx, -jw / 2 - 4, -40, jw + 8, 10, 5); ctx.fillStyle = '#3dff9a'; ctx.fill();
    ctx.restore();
    for (const p of parts) { p.vy += 600 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.c; ctx.fillRect(p.x, p.y, 4, 4); }
    for (const p of pops) { p.y -= dt * 50; p.life -= dt * 0.9; ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.c; ctx.font = '900 16px system-ui,sans-serif'; ctx.fillText(p.txt, Math.max(60, Math.min(W - 60, p.x)), p.y); }
    ctx.globalAlpha = 1;
    // HUD
    ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillStyle = '#f4f7fb'; ctx.font = '900 22px ui-monospace,Menlo,monospace'; ctx.fillText(money(st.saved), 12, 10);
    ctx.font = '700 11px ui-monospace,Menlo,monospace'; ctx.fillStyle = '#c9d3de'; ctx.fillText(`${Math.max(0, Math.ceil(CATCH_SECONDS - st.t))}s${st.combo >= 5 ? `  ·  ×${catchMult(st.combo)} combo` : ''}`, 12, 36);
    for (let k = 0; k < CATCH_HEARTS; k++) heart(ctx, W - 22 - (CATCH_HEARTS - 1 - k) * 26, 22, 9, k < st.hearts);
    if (st.shield) { ctx.save(); ctx.translate(W - 22, 48); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; drawItem(ctx, 'shield', 8); ctx.restore(); }
    if (st.t < 3) { ctx.textAlign = 'center'; ctx.fillStyle = '#f4f7fbdd'; ctx.font = '800 15px system-ui,sans-serif'; ctx.fillText('Drag to move the jar', W / 2, H / 2); }
    if (flash > 0) { ctx.fillStyle = `rgba(255,107,125,${flash * 0.22})`; ctx.fillRect(0, 0, W, H); flash = Math.max(0, flash - dt * 3); }
    ctx.restore();
    for (let k = parts.length - 1; k >= 0; k--) if (parts[k].life <= 0) parts.splice(k, 1);
    for (let k = pops.length - 1; k >= 0; k--) if (pops[k].life <= 0) pops.splice(k, 1);
    if (st.done) { alive = false; cleanup(); onEnd(st, catchResult(st)); return; }
    raf = requestAnimationFrame(loop);
  };
  const cleanup = () => { cancelAnimationFrame(raf); cv.removeEventListener('pointerdown', down); cv.removeEventListener('pointermove', move); window.removeEventListener('keydown', key); window.removeEventListener('keyup', key); };
  raf = requestAnimationFrame(loop);
  return { stop: () => { alive = false; cleanup(); }, state: () => st, moveTo: (f) => { jar.tx = f; } };
}
