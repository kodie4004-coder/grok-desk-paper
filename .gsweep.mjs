import { chromium } from 'playwright';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 } });
const issues = []; let where = '';
p.on('pageerror', (e) => issues.push(`[${where}] PAGEERROR ${e.message}`));
p.on('console', (m) => { if (m.type() === 'error' && !/treasury|net::|Failed to load resource/.test(m.text())) issues.push(`[${where}] CONSOLE ${m.text().slice(0, 160)}`); });
await p.addInitScript(() => { localStorage.setItem('gd.intro', '1'); localStorage.setItem('gd.break', JSON.stringify({ xp: 900 })); });
const games = ['freedom', 'tycoon', 'runner', 'sort', 'scam', 'hilo'];
const ACT = '[data-fg-pick], [data-ty-buy], [data-ty-next], [data-rn-start], [data-so-pick], [data-so-next], [data-sc-pick], [data-sc-next], [data-hl-pick], [data-hl-next], .fg-c, [data-brk-again], .mhs canvas';
for (const g of games) {
  where = g;
  await p.goto('http://127.0.0.1:8799/?tab=learn'); await p.waitForTimeout(1200);
  await p.locator('[data-learn-seg="break"]').click(); await p.waitForTimeout(500);
  await p.locator(`.bk-game[data-brk="${g}"]`).click(); await p.waitForTimeout(800);
  let steps = 0;
  for (; steps < 60; steps++) {
    const els = await p.locator(ACT).all();
    const vis = []; for (const e of els) if (await e.isVisible().catch(() => false)) vis.push(e);
    if (!vis.length) break;
    const e = vis[Math.floor(Math.random() * vis.length)];
    await e.click({ timeout: 1500 }).catch(() => {});
    if (g === 'runner') { for (let k = 0; k < 10; k++) { await p.keyboard.press(Math.random() < .5 ? 'ArrowLeft' : 'ArrowRight'); await p.waitForTimeout(150); } }
    await p.waitForTimeout(250);
    if (await p.locator('.bk-end').count()) break;
  }
  const end = await p.locator('.bk-end').count();
  issues.push(`[${g}] steps ${steps} ended=${end} text="${(await p.locator('.mhs').last().innerText().catch(() => 'no .mhs')).slice(0, 120).replace(/\n/g, ' | ')}"`);
}
console.log(issues.join('\n'));
await b.close();
