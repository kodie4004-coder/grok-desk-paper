// Mobile smoke: money hub (net worth, notice), Grow, Learn, Me, then the desk home (hero, status, bots, gate, live log), the detail fold
// with the cockpit, arena, pick, bots, scoreboard, settings. Paper labels only.
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.webm': 'video/webm', '.mp4': 'video/mp4', '.ico': 'image/vnd.microsoft.icon' };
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
  if ((await page.locator('nav.tabs button[data-tab]').count()) !== 5) fails.push('nav should have five tabs');
  await page.locator('nav.tabs button[data-tab="grow"]').click();
  await page.waitForSelector('.mh-rates', { timeout: 6000 }).catch((e) => logs.push(e.message));
  const grow = await page.locator('#view').innerText();
  await page.waitForSelector('.mh-hk', { timeout: 8000 }).catch((e) => logs.push(e.message));
  if (!/where cash sits/i.test(grow) || !/hand-kept/i.test(await page.locator('#view').innerText())) fails.push('rate board\n' + grow.slice(0, 400));
  await page.locator('button[data-grow-seg="time"]').click();
  await page.waitForSelector('.tm-big', { timeout: 6000 }).catch((e) => logs.push(e.message));
  if (!/not a forecast/i.test(await page.locator('#view').innerText())) fails.push('time machine');
  await page.locator('button[data-grow-seg="avenues"]').click();
  if ((await page.locator('.av').count()) < 15) fails.push('avenue explorer');
  await page.locator('nav.tabs button[data-tab="learn"]').click();
  if ((await page.locator('.ls').count()) !== 10) fails.push('learn track');
  await page.locator('nav.tabs button[data-tab="desk"]').click();
  await page.waitForSelector('section.hero2 .hero2-num', { timeout: 6000 }).catch((e) => logs.push(e.message));
  await page.waitForSelector('.agent-grid .agent', { timeout: 6000 }).catch((e) => logs.push(e.message));
  const desk = await page.locator('#view').innerText();
  if (!/paper p&l/i.test(desk) || !/after fees/i.test(desk) || !/paper only/i.test(desk) || !/top bots/i.test(desk) || !/ready for real money/i.test(desk)) fails.push('desk home\n' + desk.slice(0, 400));
  if (/execute|go live|start live/i.test(desk)) fails.push('desk home must not offer a live or execute control');
  if (await page.locator('details[data-fold="home-detail"][open]').count()) fails.push('desk detail should start collapsed');
  if (!(await page.locator('section.callit').count())) fails.push('call-it card missing on the desk');
  if (!(await page.locator('#bellBtn').count())) fails.push('alerts bell missing');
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
  await page.locator('details[data-fold="brain-detail"] > summary').click();
  await page.waitForSelector('text=/after fees/i', { timeout: 8000 }).catch((e) => logs.push(e.message));
  const brain = await page.locator('#view').innerText();
  if (!/bot brain/i.test(brain) || !/model vs market/i.test(brain) || !/after fees/i.test(brain) || !/nonstop/i.test(brain) || !/new research upgrades/i.test(brain) || !/jev check/i.test(brain) || !/early entry/i.test(brain) || !/shadow/i.test(brain)) fails.push('brain\n' + brain.slice(0, 400) + '\n' + logs.join('\n'));
  await page.locator('.desk-x button[data-tabjump="score"]').click();
  await page.locator('details[data-fold="score-detail"] > summary').click();
  const score = await page.locator('#view').innerText();
  if (!/focus/i.test(score)) fails.push('score focus\n' + score.slice(0, 200));
  if (!/ready for real money/i.test(score) || !/hype check/i.test(score) || !/new research upgrades/i.test(score) || !/jev check/i.test(score) || !/early entry/i.test(score) || !/shadow/i.test(score)) fails.push('score\n' + score.slice(0, 400));
  await page.locator('nav.tabs button[data-tab="me"]').click();
  if (!/not financial advice/i.test(await page.locator('.mh-me-notice').innerText().catch(() => ''))) fails.push('me notice missing');
  if (!/paper · live off/i.test(await page.locator('.live-ready').innerText().catch(() => ''))) fails.push('live readiness card missing');
  await page.locator('nav.tabs button[data-tab="desk"]').click();
  await page.locator('.desk-x button[data-tabjump="calendar"]').click();
  await page.waitForSelector('.pcal .cal-grid', { timeout: 8000 }).catch((e) => logs.push(e.message));
  if (!/after fees/i.test(await page.locator('.pcal').innerText().catch(() => ''))) fails.push('calendar missing');
  await page.locator('nav.tabs button[data-tab="me"]').click();
  if (await page.locator('input[type="checkbox"][disabled]').count() < 1) fails.push('live execution toggle');
  await page.setViewportSize({ width: 430, height: 932 });
  await page.locator('nav.tabs button[data-tab="hub"]').click();
  await page.goto(`http://127.0.0.1:${port}/?tab=bets`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.bhero', { timeout: 8000 }).catch((e) => logs.push(e.message));
  if (!(await page.locator('nav.tabs button[data-tab="desk"].on').count())) fails.push('old ?tab=bets link should land on Desk > Bets ' + JSON.stringify(await page.evaluate(() => [location.href, document.querySelector('#view')?.dataset.tab, [...document.querySelectorAll('nav.tabs button')].map((b) => b.dataset.tab + (b.classList.contains('on') ? '*' : ''))])));
  const tab = await page.locator('nav.tabs button').first().evaluate((el) => el.getBoundingClientRect().height);
  if (tab < 44) fails.push('tab target ' + tab);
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
