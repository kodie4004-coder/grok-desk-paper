// Runs inside the page (page.evaluate). Returns text elements whose contrast
// against their nearest solid background is below `min`. Elements over images,
// videos or gradients are skipped (no reliable background to measure).
export function contrastAudit(min = 4.5) {
  const cx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const parse = (c) => {
    const m = c.match(/^rgba?\(([^)]+)\)$/);
    if (m) { const [r, g, b, a = 1] = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r, g, b, a }; }
    // oklab(), color-mix() results and friends: let the canvas convert them.
    cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#0000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = cx.getImageData(0, 0, 1, 1).data; return { r, g, b, a: a / 255 };
  };
  const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const L = (c) => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
  const over = (top, bot) => ({ r: top.r * top.a + bot.r * (1 - top.a), g: top.g * top.a + bot.g * (1 - top.a), b: top.b * top.a + bot.b * (1 - top.a), a: 1 });
  const bgOf = (el) => {
    const stack = [];
    for (let e = el; e; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.backgroundImage !== 'none') return null;
      if (e !== el && e.querySelector(':scope > img, :scope > picture, :scope > video, :scope > canvas')) return null;
      const c = parse(s.backgroundColor);
      if (c && c.a > 0) { stack.push(c); if (c.a >= 0.99) break; }
    }
    let base = { r: 255, g: 255, b: 255, a: 1 };
    if (!stack.length || stack[stack.length - 1].a < 0.99) base = parse(getComputedStyle(document.body).backgroundColor) || base;
    return stack.reverse().reduce((acc, c) => over(c, acc), base);
  };
  const out = [];
  const seen = new Set();
  for (const el of document.querySelectorAll('#view *, .top *, nav.tabs *')) {
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (!own) continue;
    const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
    const s = getComputedStyle(el); if (s.visibility === 'hidden' || +s.opacity < 0.3) continue;
    const fg = parse(s.color); if (!fg) continue;
    const bg = bgOf(el); if (!bg) continue;
    const f = over(fg, bg);
    const la = L(f), lb = L(bg); const ratio = (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
    const large = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.6 && +s.fontWeight >= 700);
    const need = large ? Math.min(3, min) : min;
    if (ratio < need) {
      const key = el.className + '|' + el.textContent.trim().slice(0, 30);
      if (seen.has(key)) continue; seen.add(key);
      out.push({ ratio: +ratio.toFixed(2), cls: String(el.className).slice(0, 50), tag: el.tagName.toLowerCase(), text: el.textContent.trim().slice(0, 40), fg: s.color, bg: `rgb(${bg.r|0},${bg.g|0},${bg.b|0})` });
    }
  }
  return out.sort((a, b) => a.ratio - b.ratio);
}
