// Mobile smoke: money hub (net worth, notice), Grow (rates, paper portfolios, time machine), Learn, Me, then the desk home (hero, status, bots, gate, live log), the detail fold
// with the cockpit, arena, pick, bots, scoreboard, settings. Paper labels only.
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { contrastAudit } from './contrast-audit.js';

const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.webm': 'video/webm', '.mp4': 'video/mp4', '.ico': 'image/vnd.microsoft.icon' };
const root = fileURLToPath(new URL('..', import.meta.url));
const server = createServer(async (req, res) => {
  const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html';
  const file = join(root, rel);
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(body);
  } catch {
    res.writeHead(404); res.end('missing');
  }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const fails = [];
const logs = [];
page.on('pageerror', (e) => logs.push('pageerror ' + e.message + ' ' + (e.stack || '').split('\n').slice(1, 4).join(' | ')));
page.on('console', (m) => { if (m.type() === 'error') logs.push('console ' + m.text()); });
try {
  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'domcontentloaded' });
  const intro = page.locator('#introSkip');
  if (await intro.count()) await intro.click();
  await page.waitForSelector('.mh-hero-btn', { timeout: 6000 }).catch((e) => logs.push(e.message));
  const hub = await page.locator('#view').innerText();
  if (!/net worth/i.test(hub) || !/not financial advice/i.test(hub) || !/today/i.test(hub)) fails.push('home hub\n' + hub.slice(0, 400));
  if ((await page.locator('nav.tabs button[data-tab]').count()) !== 7) fails.push('nav should have seven tabs (five on phones plus the lab and Me)');
  if (!(await page.locator('.fr-hero').count()) || !(await page.locator('.fr-ladder .fr-step').count())) fails.push('freedom roadmap missing on Home');
  await page.locator('[data-fr="example"]').click();
  await page.waitForSelector('.fr-chart', { timeout: 4000 }).catch((e) => logs.push(e.message));
  if (!/example numbers/i.test(await page.locator('.fr-hero').innerText())) fails.push('example roadmap must be labeled');
  if (!/fi number/i.test(await page.locator('.fr-hero').innerText())) fails.push('FI number missing');
  await page.locator('nav.tabs button[data-tab="save"]').click();
  await page.waitForSelector('.sv-stack', { timeout: 4000 }).catch((e) => logs.push(e.message));
  for (const seg of ['emergency', 'hysa', 'debt', 'challenges']) { await page.locator(`[data-save-seg="${seg}"]`).click(); await page.waitForTimeout(80); }
  // Savings challenges: start one, check in from Today, see XP and the streak.
  await page.locator('[data-ch-start="day5"]').click();
  await page.locator('[data-ch-go="day5"]').click();
  const chs = await page.evaluate(() => JSON.parse(localStorage.getItem('gd.challenges') || '{}'));
  if (chs.xp !== 10 || chs.streak?.n !== 1 || chs.active?.day5?.done?.length !== 1) fails.push('challenge check-in ' + JSON.stringify(chs).slice(0, 200));
  if (!/Done for today/.test(await page.locator('#view').innerText())) fails.push('challenge Today card after check-in');
  await page.locator('[data-save-seg="hysa"]').click();
  await page.waitForSelector('.sv-vs', { timeout: 6000 }).catch((e) => logs.push(e.message));
  if (!/fdic/i.test(await page.locator('#view').innerText())) fails.push('high-yield planner must cite FDIC');
  await page.locator('nav.tabs button[data-tab="earn"]').click();
  await page.waitForSelector('.er-card', { timeout: 6000 }).catch((e) => logs.push(e.message));
  if ((await page.locator('.er-card').count()) < 40) fails.push('career explorer should list the BLS careers');
  await page.locator('[data-er-cat="trades"]').click();
  if ((await page.locator('.er-card').count()) !== 6) fails.push('trades filter');
  await page.locator('.er-card').first().click();
  await page.waitForSelector('.er-sheet', { timeout: 4000 }).catch((e) => logs.push(e.message));
  if (!/bls\.gov\/ooh/.test(await page.locator('.er-sheet').innerHTML().catch(() => ''))) fails.push('career sheet must cite BLS');
  await page.keyboard.press('Escape');
  await page.locator('[data-earn-seg="resume"]').click();
  await page.waitForSelector('.rs-guided', { timeout: 4000 }).catch((e) => logs.push(e.message));
  if (!/stays on this device/i.test(await page.locator('#view').innerText())) fails.push('resume privacy note');
  await page.fill('[data-rs-f="contact.name"]', 'Smoke Tester');
  await page.locator('[data-rs-f="contact.name"]').blur();
  await page.waitForTimeout(400);
  if (!/Smoke Tester/.test(await page.locator('[data-rs-preview]').innerText().catch(() => ''))) fails.push('resume live preview');
  await page.locator('[data-rs-step="1"]').click();
  await page.locator('[data-rs-step="1"]').click();
  await page.locator('[data-rs-step="1"]').click();
  await page.fill('[data-rs-duty="0"]', 'helped customers find products');
  await page.press('[data-rs-duty="0"]', 'Enter');
  await page.waitForSelector('[data-rs-push]', { timeout: 3000 }).catch((e) => logs.push(e.message));
  await page.locator('[data-rs-push]').first().click();
  if (!/Helped customers find products/.test(await page.locator('[data-rs-preview]').innerText().catch(() => ''))) fails.push('bullet helper');
  await page.locator('[data-rs-mode="preview"]').click();
  if ((await page.locator('[data-rs-tpl]').count()) < 3) fails.push('resume templates');
  await page.locator('[data-rs-tpl="compact"]').click();
  if (!(await page.locator('.rs-doc.t-compact').count())) fails.push('template switch');
  if (!(await page.evaluate(() => JSON.parse(localStorage.getItem('gd.resume') || '{}').contact?.name === 'Smoke Tester'))) fails.push('resume autosave');
  await page.locator('[data-rs-mode="import"]').click();
  await page.setInputFiles('[data-rs-file]', new URL('../tests/fixtures/resume-example.pdf', import.meta.url).pathname);
  await page.waitForSelector('.rs-imp-res', { timeout: 15000 }).catch((e) => logs.push(e.message));
  if (!/2 jobs/.test(await page.locator('.rs-found').innerText().catch(() => ''))) fails.push('PDF import (pdf.js)');
  await page.setInputFiles('[data-rs-file]', new URL('../tests/fixtures/resume-example.docx', import.meta.url).pathname);
  await page.waitForTimeout(600);
  if (!/2 jobs/.test(await page.locator('.rs-found').innerText().catch(() => ''))) fails.push('DOCX import');
  await page.locator('[data-rs-imp="match"]').click();
  await page.waitForSelector('.mt-card', { timeout: 8000 }).catch((e) => logs.push(e.message));
  if ((await page.locator('.mt-card').count()) !== 5) fails.push('career match cards');
  const mt = await page.locator('#view').innerText();
  if (!/Electricians/.test(mt) || !/not a prediction/i.test(mt) || !/O\*NET/.test(mt)) fails.push('career match content');
  page.once('dialog', (d) => d.accept());
  await page.locator('[data-rs-del]').click();
  await page.waitForTimeout(300);
  if (await page.evaluate(() => localStorage.getItem('gd.resume'))) fails.push('delete my resume');
  // Nova life path: answers -> three paths with real job-search links -> a resume aimed at one.
  await page.locator('[data-earn-seg="lifepath"]').click();
  await page.waitForSelector('[data-lf-form]', { timeout: 4000 }).catch((e) => logs.push(e.message));
  await page.fill('[name="w0title"]', 'Warehouse associate');
  await page.fill('[name="w0did"]', 'Forklift; inventory counts; shipping and receiving');
  await page.locator('.lf-chip:has(input[value="pay"])').click();
  await page.fill('[name="location"]', 'Tampa, FL');
  await page.locator('[data-lf-form] button[type="submit"]').click();
  await page.waitForSelector('.lf-path', { timeout: 8000 }).catch((e) => logs.push(e.message));
  if ((await page.locator('.lf-path').count()) !== 3) fails.push('life path should show three paths');
  if (!(await page.locator('.lf-path a[href*="indeed.com/jobs?q="][href*="Tampa"]').count())) fails.push('life path Indeed link near the location');
  if (!/stay on this device/i.test(await page.locator('#view').innerText())) fails.push('life path privacy note');
  await page.locator('[data-lf-resume]').first().click();
  await page.waitForTimeout(400);
  if (!(await page.locator('[data-earn-seg="resume"].on').count())) fails.push('life path resume button should open the resume');
  await page.locator('[data-earn-seg="paths"]').click();
  if (!/education pays/i.test(await page.locator('#view').innerText())) fails.push('education pays card');
  await page.locator('nav.tabs button[data-tab="grow"]').click();
  // The board renders before live rates land, so wait for the full list instead of the first card.
  await page.waitForFunction(() => document.querySelectorAll('.mv-card').length >= 4, null, { timeout: 8000 }).catch((e) => logs.push(e.message));
  if ((await page.locator('.mv-card').count()) < 4) fails.push('money moves');
  if (!/not personal advice/i.test(await page.locator('#view').innerText())) fails.push('money moves notice');
  await page.locator('button[data-grow-seg="analyst"]').click();
  await page.waitForSelector('.an-card', { timeout: 6000 }).catch((e) => logs.push(e.message));
  if ((await page.locator('.an-card').count()) < 4) fails.push('analyst market brief');
  await page.locator('button[data-grow-seg="rates"]').click();
  await page.waitForSelector('.mh-rates', { timeout: 6000 }).catch((e) => logs.push(e.message));
  const grow = await page.locator('#view').innerText();
  await page.waitForSelector('.mh-hk', { timeout: 8000 }).catch((e) => logs.push(e.message));
  if (!/where cash sits/i.test(grow) || !/hand-kept/i.test(await page.locator('#view').innerText())) fails.push('rate board\n' + grow.slice(0, 400));
  // Portfolios: build a paper basket from the real daily closes file, then check the card and its details sheet.
  await page.locator('button[data-grow-seg="portfolios"]').click();
  await page.waitForSelector('.pf-empty [data-pf-new]', { timeout: 6000 }).catch((e) => logs.push(e.message));
  if (!/practice · paper/i.test(await page.locator('#view').innerText())) fails.push('portfolios paper pill');
  await page.locator('.pf-empty [data-pf-new]').click();
  await page.waitForSelector('[data-pf-form]', { timeout: 4000 }).catch((e) => logs.push(e.message));
  await page.locator('[data-pf-pick="VTI"]').click();
  await page.locator('[data-pf-pick="BND"]').click();
  await page.locator('[data-pf-form] input[name="own"]').fill('zzzq');
  await page.locator('[data-pf-own]').click();
  if (!/not in the daily price file/i.test(await page.locator('#sheetBody').innerText())) fails.push('typed ticker without data should say so');
  await page.locator('[data-pf-form] button[type="submit"]').click();
  await page.waitForSelector('.pf-card .pf-big', { timeout: 4000 }).catch((e) => logs.push(e.message));
  const pf = await page.locator('.pf-card').first().innerText().catch(() => '');
  if (!/\$\d/.test(pf) || !/practice · paper/i.test(pf) || !/VTI/.test(pf) || !/BND/.test(pf) || !/no price data/i.test(pf) || !(await page.locator('.pf-card .pf-spark').count()) || !(await page.locator('.pf-card .pf-alloc i').count())) fails.push('portfolio card\n' + pf.slice(0, 400));
  if (!/past performance is not a promise/i.test(await page.locator('#view').innerText())) fails.push('portfolios past-performance line');
  if (!(await page.evaluate(() => (JSON.parse(localStorage.getItem('gd.portfolios') || '[]')[0]?.holdings || []).length === 3))) fails.push('portfolio not saved in localStorage');
  await page.locator('.pf-card [data-pf-open]').first().click();
  await page.waitForSelector('.pfs .pf-ds', { timeout: 4000 }).catch((e) => logs.push(e.message));
  const pfs = await page.locator('#sheetBody').innerText().catch(() => '');
  if (!/yahoo|nasdaq|stooq/i.test(pfs) || !/as of/i.test(pfs) || !/past performance is not a promise/i.test(pfs) || !/paper shares/i.test(pfs)) fails.push('portfolio sheet\n' + pfs.slice(0, 400));
  await page.locator('[data-sheet-close]').click();
  await page.waitForTimeout(350);
  await page.setViewportSize({ width: 1280, height: 860 });
  await page.waitForTimeout(150);
  if ((await page.locator('.pf-card').first().evaluate((el) => el.getBoundingClientRect().width).catch(() => 0)) < 300) fails.push('portfolio card on laptop');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('button[data-grow-seg="time"]').click();
  await page.waitForSelector('.tm-big', { timeout: 6000 }).catch((e) => logs.push(e.message));
  if (!/not a forecast/i.test(await page.locator('#view').innerText())) fails.push('time machine');
  await page.locator('button[data-grow-seg="avenues"]').click();
  if ((await page.locator('.av').count()) < 15) fails.push('avenue explorer');
  await page.locator('nav.tabs button[data-tab="learn"]').click();
  if ((await page.locator('.ac-card').count()) !== 11) fails.push('academy courses');
  await page.locator('.ac-cta').click();
  await page.waitForSelector('.lp-card', { timeout: 4000 }).catch((e) => logs.push(e.message));
  for (let i = 0; i < 3; i++) await page.locator('[data-lp-next]').click();
  if (!(await page.locator('[data-lp-pick]').count())) fails.push('academy quiz');
  await page.keyboard.press('Escape');
  await page.locator('[data-learn-seg="break"]').click();
  if ((await page.locator('.bk-game').count()) !== 8) fails.push('break games');
  if (!(await page.locator('.az-top .az-daily').count()) || !(await page.locator('.az-lb').count())) fails.push('arcade top / hall of fame');
  if (!(await page.locator('.bk-game.is-locked[data-brk="tycoon"]').count())) fails.push('tycoon should start locked');
  await page.locator('.bk-game[data-brk="freedom"]').click();
  await page.waitForSelector('.fg-c', { timeout: 8000 }).catch((e) => logs.push(e.message));
  if ((await page.locator('.fg-c').count()) !== 3) fails.push('freedom run careers');
  await page.locator('.fg-c').first().click();
  await page.waitForSelector('.fg-ev', { timeout: 4000 }).catch((e) => logs.push(e.message));
  for (let i = 0; i < 3; i++) await page.locator('[data-fg-pick="a"]').click().catch((e) => logs.push(e.message));
  if (!/real S&P 500/i.test(await page.locator('#sheetBody').innerText().catch(() => ''))) fails.push('freedom run source note');
  await page.keyboard.press('Escape');
  // Ride the chart: start, hold to ride, let go, and the HUD reports the ride.
  await page.locator('.bk-game[data-brk="ride"]').click();
  await page.waitForSelector('[data-rd-start]', { timeout: 8000 }).catch((e) => logs.push(e.message));
  await page.locator('[data-rd-start]').click().catch((e) => logs.push(e.message));
  { const hb = await page.locator('[data-rd-hold]').boundingBox(); if (hb) { await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2); await page.mouse.down(); await page.waitForTimeout(1200); if ((await page.locator('[data-rd-hold]').getAttribute('aria-pressed')) !== 'true') fails.push('ride hold'); await page.mouse.up(); await page.waitForTimeout(300); } }
  if (!/Last ride/.test(await page.locator('[data-rd-hud]').innerText().catch(() => ''))) fails.push('ride the chart hud');
  await page.keyboard.press('Escape');
  await page.locator('.bk-game[data-brk="catch"]').click();
  await page.waitForSelector('[data-cc-start]', { timeout: 4000 }).catch((e) => logs.push(e.message));
  await page.locator('[data-cc-start]').click().catch((e) => logs.push(e.message));
  await page.waitForTimeout(800);
  if (!(await page.evaluate(() => { const c = document.querySelector('[data-cc-canvas]'); return c && c.width > 100; }))) fails.push('coin catcher canvas');
  await page.keyboard.press('Escape');
  await page.locator('.bk-game[data-brk="sort"]').click();
  await page.waitForSelector('.jz-hud', { timeout: 4000 }).catch((e) => logs.push(e.message));
  await page.locator('[data-so-pick]').first().click().catch((e) => logs.push(e.message));
  if (!(await page.locator('.jz-pts').count())) fails.push('quiz hud');
  await page.keyboard.press('Escape');
  if (!/never touch money/i.test(await page.locator('#view').innerText())) fails.push('break notice');
  await page.locator('header [data-go="desk"]').click();
  await page.waitForSelector('section.hero2 .hero2-num', { timeout: 6000 }).catch((e) => logs.push(e.message));
  await page.waitForSelector('.agent-grid .agent', { timeout: 6000 }).catch((e) => logs.push(e.message));
  const desk = await page.locator('#view').innerText();
  if (!/paper p&l/i.test(desk) || !/after fees/i.test(desk) || !/paper only/i.test(desk) || !/top bots/i.test(desk) || !/ready for real money/i.test(desk)) fails.push('desk home\n' + desk.slice(0, 400));
  if (/execute|go live|start live/i.test(desk)) fails.push('desk home must not offer a live or execute control');
  if (await page.locator('details[data-fold="home-detail"][open]').count()) fails.push('desk detail should start collapsed');
  if (!(await page.locator('section.callit').count())) fails.push('call-it card missing on the desk');
  if (!(await page.locator('#bellBtn').count())) fails.push('alerts bell missing');
  await page.locator('[data-tabjump="coach"]').first().click();
  await page.waitForSelector('.cx-verdict', { timeout: 8000 }).catch((e) => logs.push(e.message));
  const coachText = await page.locator('#view').innerText();
  if (!/not financial advice/i.test(coachText) || !/(edge)/i.test(coachText)) fails.push('trade coach\n' + coachText.slice(0, 300));
  if (/execute|go live|start live/i.test(coachText)) fails.push('coach must not offer a live control');
  await page.locator('.desk-sw button[data-desk-seg="home"]').click();
  await page.waitForSelector('section.hero2 .hero2-num', { timeout: 6000 }).catch((e) => logs.push(e.message));
  await page.locator('details[data-fold="home-detail"] > summary').click();
  await page.waitForSelector('text=Cockpit', { timeout: 4000 }).catch((e) => logs.push(e.message));
  await page.waitForSelector('section.today', { timeout: 6000 }).catch((e) => logs.push(e.message));
  const todayText = await page.locator('section.today').first().innerText().catch(() => '');
  if (!/today/i.test(todayText) || !/kalshi snapshot/i.test(todayText) || !/coin feed/i.test(todayText) || !/allocated/i.test(todayText) || !/shadow/i.test(todayText) || !/coin repair/i.test(todayText) || !/after fees/i.test(todayText)) fails.push('home today\n' + todayText.slice(0, 400));
  const home = await page.locator('body').innerText();
  await page.waitForSelector('section.focus .focus-row', { timeout: 6000 }).catch((e) => logs.push(e.message));
  const focusText = await page.locator('section.focus').first().innerText().catch(() => '');
  if (!/focus/i.test(focusText) || !/benched/i.test(focusText) || !/late favorite, looser ask/i.test(focusText)) fails.push('home focus\n' + focusText.slice(0, 400));
  if (await page.locator('section.focus details[open]').count()) fails.push('benched list should start collapsed');
  if (!/paper/i.test(home) || !/cockpit/i.test(home)) fails.push('home cockpit missing\n' + home.slice(0, 400) + '\n' + logs.join('\n'));
  await page.locator('.desk-sw button[data-desk-seg="bets"]').click();
  await page.waitForSelector('.bhero', { timeout: 8000 }).catch((e) => logs.push(e.message));
  const bets = await page.locator('#view').innerText();
  if (!/paper/i.test(bets) || !/after fees/i.test(bets) || !/buy-ins & limits/i.test(bets)) fails.push('bets\n' + bets.slice(0, 400));
  await page.locator('.desk-x button[data-tabjump="arena"]').click();
  const arena = await page.locator('#view').innerText();
  if (!/arena feed/i.test(arena)) fails.push('arena\n' + arena.slice(0, 240));
  await page.locator('button[data-arena="pick"]').click();
  const pick = await page.locator('#view').innerText();
  if (!/pick a side/i.test(pick)) fails.push('pick\n' + pick.slice(0, 240));
  await page.locator('.desk-sw button[data-desk-seg="coins"]').click();
  const coins = await page.locator('#view').innerText();
  if (!/not advice/i.test(coins)) fails.push('coins\n' + coins.slice(0, 240));
  await page.locator('.desk-sw button[data-desk-seg="brain"]').click();
  await page.waitForSelector('.agent-grid .agent', { timeout: 8000 }).catch((e) => logs.push(e.message));
  // Repair card: one row per benched bot, a status pill, details behind a tap.
  await page.waitForSelector('.rpr .rpr-row', { timeout: 8000 }).catch((e) => logs.push(e.message));
  if (await page.locator('.rpr .rpr-row').count()) {
    await page.locator('.rpr .rpr-row > summary').first().click();
    const rp = await page.locator('.rpr').innerText();
    if (!/repair/i.test(rp) || !/benched/i.test(rp) || !(await page.locator('.rpr .rpr-pill').count())) fails.push('repair card\n' + rp.slice(0, 300));
  } else fails.push('repair card missing on the Bots tab');
  await page.locator('details[data-fold="brain-detail"] > summary').click();
  await page.waitForSelector('text=/after fees/i', { timeout: 8000 }).catch((e) => logs.push(e.message));
  const brain = await page.locator('#view').innerText();
  if (!/bot brain/i.test(brain) || !/model vs market/i.test(brain) || !/after fees/i.test(brain) || !/nonstop/i.test(brain) || !/new research upgrades/i.test(brain) || !/jev check/i.test(brain) || !/early entry/i.test(brain) || !/shadow/i.test(brain)) fails.push('brain\n' + brain.slice(0, 400) + '\n' + logs.join('\n'));
  await page.locator('.desk-x button[data-tabjump="score"]').click();
  await page.locator('details[data-fold="score-detail"] > summary').click();
  const score = await page.locator('#view').innerText();
  if (!/focus/i.test(score)) fails.push('score focus\n' + score.slice(0, 200));
  if (!/ready for real money/i.test(score) || !/hype check/i.test(score) || !/new research upgrades/i.test(score) || !/jev check/i.test(score) || !/early entry/i.test(score) || !/shadow/i.test(score)) fails.push('score\n' + score.slice(0, 400));
  await page.locator('header [data-go="me"]').click();
  if (!/not financial advice/i.test(await page.locator('.mh-me-notice').innerText().catch(() => ''))) fails.push('me notice missing');
  if (!/paper · live off/i.test(await page.locator('.live-ready').innerText().catch(() => ''))) fails.push('live readiness card missing');
  // Mascot options are a preview on Me: open, pick one, and the app keeps Nova.
  await page.locator('[data-ms-open]').click().catch((e) => logs.push(e.message));
  await page.waitForSelector('.ms-opt', { timeout: 4000 }).catch((e) => logs.push(e.message));
  if ((await page.locator('.ms-opt').count()) !== 3) fails.push('three mascot options');
  await page.locator('[data-ms-pick="cappy"]').click().catch((e) => logs.push(e.message));
  if ((await page.evaluate(() => localStorage.getItem('gd.mascotPick'))) !== 'cappy') fails.push('mascot pick should save on the device');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  await page.locator('header [data-go="desk"]').click();
  await page.locator('.desk-x button[data-tabjump="calendar"]').click();
  await page.waitForSelector('.pcal .cal-grid', { timeout: 8000 }).catch((e) => logs.push(e.message));
  if (!/after fees/i.test(await page.locator('.pcal').innerText().catch(() => ''))) fails.push('calendar missing');
  await page.locator('header [data-go="me"]').click();
  if (await page.locator('input[type="checkbox"][disabled]').count() < 1) fails.push('live execution toggle');
  await page.setViewportSize({ width: 430, height: 932 });
  await page.locator('nav.tabs button[data-tab="hub"]').click();
  await page.goto(`http://127.0.0.1:${port}/?tab=bets`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.bhero', { timeout: 8000 }).catch((e) => logs.push(e.message));
  if (!(await page.locator('nav.tabs button[data-tab="desk"].on').count())) fails.push('old ?tab=bets link should land on Desk > Bets ' + JSON.stringify(await page.evaluate(() => [location.href, document.querySelector('#view')?.dataset.tab, [...document.querySelectorAll('nav.tabs button')].map((b) => b.dataset.tab + (b.classList.contains('on') ? '*' : ''))])));
  const tab = await page.locator('nav.tabs button').first().evaluate((el) => el.getBoundingClientRect().height);
  if (tab < 44) fails.push('tab target ' + tab);
  // Invest > Today's picks: brief loads, a star saves on the device and survives a reload, and the saved filter lists it.
  await page.evaluate(() => localStorage.removeItem('gd.stockwatch'));
  await page.goto(`http://127.0.0.1:${port}/?tab=grow`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[role="tab"][data-grow-seg="today"]', { timeout: 8000 }).catch((e) => logs.push(e.message));
  await page.locator('[role="tab"][data-grow-seg="today"]').click();
  // The daily routine rewrites the brief and may publish zero ideas on a quiet day: that is a valid
  // "No clean setups today" state, so wait for either an idea card or the empty state.
  await page.waitForSelector('.mb-idea, [data-mb-empty="ideas"]', { timeout: 8000 }).catch((e) => logs.push(e.message));
  const ideaCount = await page.locator('.mb-idea').count();
  if (!(await page.locator('[data-mb-disclaimer]').count())) fails.push("Today's picks missing the disclaimer");
  if (ideaCount === 0) {
    // Zero ideas: skip the watchlist-star checks and require the honest empty state instead.
    if ((await page.locator('[data-mb-empty="ideas"]').count()) !== 1) fails.push("Today's picks with no ideas should show the no-clean-setups state");
    else if (!/No clean setups today/i.test(await page.locator('[data-mb-empty="ideas"]').innerText())) fails.push('no-clean-setups state missing its message');
    if ((await page.locator('[data-mb-caution]').count()) !== 1) fails.push("Today's picks with no ideas should show the caution banner");
  } else {
    const firstTicker = await page.locator('[data-mb-watch]').first().getAttribute('data-mb-watch');
    await page.locator('[data-mb-watch]').first().click();
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[role="tab"][data-grow-seg="today"]', { timeout: 8000 }).catch((e) => logs.push(e.message));
    await page.locator('[role="tab"][data-grow-seg="today"]').click();
    await page.waitForSelector('.mb-idea', { timeout: 8000 }).catch((e) => logs.push(e.message));
    if ((await page.locator(`[data-mb-watch="${firstTicker}"][aria-pressed="true"]`).count()) !== 1) fails.push('watchlist star should persist across a reload');
    await page.locator('[data-mb-only="1"]').click();
    if ((await page.locator('.mb-idea').count()) !== 1) fails.push('Saved filter should list the one saved stock');
    if (!/gd\.stockwatch/.test(await page.evaluate(() => Object.keys(localStorage).join(',')))) fails.push('watchlist should be stored under gd.stockwatch');
  }
  // Both themes: no text below 3:1 against its own background on the main tabs,
  // and nothing pushes the page sideways on a small (360px) phone.
  await page.setViewportSize({ width: 360, height: 780 });
  for (const theme of ['light', 'dark']) {
    await page.evaluate((t) => localStorage.setItem('gd.theme', t), theme);
    for (const t of ['hub', 'save', 'earn', 'grow', 'learn']) {
      await page.goto(`http://127.0.0.1:${port}/?tab=${t}`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(900);
      const bad = await page.evaluate(`(${contrastAudit.toString()})(3)`);
      const sw = await page.evaluate(() => document.documentElement.scrollWidth);
      if (sw > 361) fails.push(`${t} scrolls sideways at 360px (${sw}px wide)`);
      if (bad.length) fails.push(`${theme} contrast on ${t}: ` + bad.slice(0, 4).map((x) => `${x.ratio} ${x.tag}.${x.cls} "${x.text}"`).join('; '));
    }
    await page.goto(`http://127.0.0.1:${port}/?tab=grow`, { waitUntil: 'domcontentloaded' });
    await page.locator('[role="tab"][data-grow-seg="today"]').click();
    await page.waitForSelector('.mb-idea, [data-mb-empty="ideas"]', { timeout: 8000 }).catch((e) => logs.push(e.message));
    const mbBad = await page.evaluate(`(${contrastAudit.toString()})(3)`);
    const mbW = await page.evaluate(() => document.documentElement.scrollWidth);
    if (mbW > 361) fails.push(`${theme} Today's picks scrolls sideways at 360px (${mbW}px wide)`);
    if (mbBad.length) fails.push(`${theme} contrast on Today's picks: ` + mbBad.slice(0, 4).map((x) => `${x.ratio} ${x.tag}.${x.cls} "${x.text}"`).join('; '));
  }
} finally {
  await browser.close();
  server.close();
}
if (fails.length) {
  console.error(fails.join('\n'));
  if (logs.length) console.error('logs:\n' + logs.slice(-12).join('\n'));
  process.exit(1);
}
console.log('smoke ok');
