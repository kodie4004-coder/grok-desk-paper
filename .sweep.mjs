import { chromium } from 'playwright';
import { contrastAudit } from './runner/contrast-audit.js';
const W = +(process.env.W || 360), THEME = process.env.THEME || 'dark';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: W, height: 780 } });
const issues = []; let where = 'start';
p.on('pageerror', (e) => issues.push(`[${where}] PAGEERROR ${e.message}`));
p.on('console', (m) => { if (m.type() === 'error' && !/treasury|ERR_FAILED|net::|Failed to load resource/.test(m.text())) issues.push(`[${where}] CONSOLE ${m.text().slice(0, 160)}`); });
await p.addInitScript((t) => { localStorage.setItem('gd.intro', '1'); if (t === 'light') localStorage.setItem('gd.theme', 'light'); }, THEME);
const check = async () => {
  const r = await p.evaluate((W) => {
    const out = [];
    if (document.documentElement.scrollWidth > W + 1) out.push('page scrolls sideways ' + document.documentElement.scrollWidth);
    for (const el of document.querySelectorAll('#view *')) {
      const r = el.getBoundingClientRect(); if (!r.width) continue;
      const s = getComputedStyle(el);
      if (r.right > W + 2 && s.position !== 'fixed') { let sc = false; for (let e = el.parentElement; e; e = e.parentElement) { const o = getComputedStyle(e).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden') { sc = true; break; } } if (!sc) out.push('overflow-right ' + el.tagName.toLowerCase() + '.' + String(el.className).slice(0, 40) + ' ' + Math.round(r.right)); }
      if (el.tagName === 'IMG' && el.complete && !el.naturalWidth && el.getAttribute('src')) out.push('broken img ' + el.getAttribute('src'));
      if ((el.tagName === 'BUTTON' || el.tagName === 'A') && r.height < 24 && r.width < 24 && s.display !== 'none' && el.textContent.trim()) out.push('tiny target ' + el.tagName.toLowerCase() + '.' + String(el.className).slice(0, 30) + ' "' + el.textContent.trim().slice(0, 15) + '" ' + Math.round(r.width) + 'x' + Math.round(r.height));
    }
    return [...new Set(out)].slice(0, 8);
  }, W);
  for (const x of r) issues.push(`[${where}] ${x}`);
  const bad = await p.evaluate(`(${contrastAudit.toString()})(4.5)`);
  for (const x of bad.filter((x) => x.text !== '|').slice(0, 4)) issues.push(`[${where}] LOWC ${x.ratio} ${x.tag}.${x.cls} "${x.text}"`);
};
const tabs = ['hub', 'save', 'earn', 'grow', 'learn', 'desk', 'me'];
for (const t of tabs) {
  where = t; await p.goto(`http://127.0.0.1:8799/?tab=${t}`); await p.waitForTimeout(1600); await check();
  const segs = await p.evaluate(() => [...document.querySelectorAll('#view button')].map((b) => [...b.attributes].find((a) => /^data-[a-z]+-seg$|^data-sub$|^data-desk-seg$/.test(a.name))).filter(Boolean).map((a) => `[${a.name}="${a.value}"]`));
  for (const sel of [...new Set(segs)]) {
    where = `${t} ${sel}`;
    try { await p.locator(sel).first().click({ timeout: 2000 }); await p.waitForTimeout(700); await check(); } catch (e) { issues.push(`[${where}] click failed ${e.message.split('\n')[0].slice(0, 80)}`); }
  }
}
console.log([...new Set(issues)].join('\n') || 'clean');
await b.close();
