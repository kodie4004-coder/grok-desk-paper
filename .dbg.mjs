import { chromium } from 'playwright';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.addInitScript(() => { localStorage.setItem('gd.intro', '1'); });
await p.goto('http://127.0.0.1:8799/'); await p.waitForTimeout(1500);
await p.locator('#novaOrb').click(); await p.waitForTimeout(500);
for (const q of ['how do I start saving', 'build my resume', 'what career fits me', 'pay off debt', 'open the games', 'what is an index fund', 'help me find a job in Tampa', 'xyz']) {
  await p.fill('#novaIn', q); await p.keyboard.press('Enter'); await p.waitForTimeout(1800);
  const last = await p.evaluate(() => { const f = [...document.querySelectorAll('.nv-feed > *, .nv-msg, .nv-bubble')]; return f.length ? f[f.length - 1].innerText.slice(0, 140).replace(/\n/g, ' | ') : document.querySelector('#nova, .nv')?.innerText.slice(-200); });
  console.log('Q:', q, '=>', last);
}
// theme toggle live
await p.goto('http://127.0.0.1:8799/?tab=me'); await p.waitForTimeout(1200);
const tb = p.locator('#themeBtn'); console.log('themeBtn', await tb.count());
console.log('errors', errs);
await b.close();
