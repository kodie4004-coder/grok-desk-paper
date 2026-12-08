// Mascot options: three concepts to choose from. Preview only. Picking one
// is saved on this device and changes nothing else in the app.
export const MASCOT_KEY = 'gd.mascotPick';
export const MASCOTS = Object.freeze([
  { id: 'fox', name: 'Penny the Fox', line: 'A curious explorer with a copper scarf and a satchel for her savings.', why: 'Clever and quick, but plans ahead. The fox stands for smart moves and the satchel for saving on the go. It reads well small and is easy to animate.' },
  { id: 'pip', name: 'Pip the Penny', line: 'A copper penny with a sprout that grows as you save.', why: 'The app\'s name made real. The sprout gives a built-in progress story (a seed, then leaves, then a tree), like a streak you can see.' },
  { id: 'cappy', name: 'Cappy the Capybara', line: 'The calm one: a capybara in a mustard beanie who never panics.', why: 'The anti-FOMO mascot. Capybaras are famously chill, which fits a lesson the app keeps teaching: don\'t chase the hype, stay steady.' },
]);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const cleanPick = (x) => (MASCOTS.some((m) => m.id === x) ? x : null);

export function mascotTileHtml(pick) {
  const p = MASCOTS.find((m) => m.id === cleanPick(pick));
  return `<button type="button" class="card ms-tile" data-ms-open>
    <span class="ms-faces" aria-hidden="true">${MASCOTS.map((m) => `<img src="brand/mascots/${m.id}.webp" alt="" width="56" height="56" loading="lazy" decoding="async">`).join('')}</span>
    <span class="ms-t"><b>New mascot ideas</b><small>${p ? `Your pick: ${esc(p.name)}. Preview only.` : 'Three concepts. Pick your favorite. Preview only.'}</small></span><span class="ms-go" aria-hidden="true">›</span></button>`;
}

export function mascotSheetHtml(pick, { reduced = false } = {}) {
  const sel = cleanPick(pick);
  const card = (m) => `<article class="ms-opt${sel === m.id ? ' is-on' : ''}">
    <div class="ms-media">${reduced
      ? `<img src="brand/mascots/${m.id}.webp" alt="${esc(m.name)}" width="480" height="480" loading="lazy" decoding="async">`
      : `<video src="brand/mascots/${m.id}.mp4" poster="brand/mascots/${m.id}.webp" muted autoplay loop playsinline preload="metadata" aria-label="${esc(m.name)} idle animation"></video>`}</div>
    <h3>${esc(m.name)}</h3><p class="ms-line">${esc(m.line)}</p>
    <img class="ms-sheet" src="brand/mascots/${m.id}-sheet.webp" alt="${esc(m.name)}: celebrating, thinking and a gentle caution" width="960" height="536" loading="lazy" decoding="async">
    <p class="ms-why">${esc(m.why)}</p>
    <button type="button" class="btn ${sel === m.id ? 'ms-picked' : 'pri'}" data-ms-pick="${m.id}" aria-pressed="${sel === m.id}">${sel === m.id ? '✓ Your pick' : 'This one'}</button>
  </article>`;
  return `<div class="mhs ms"><h2>New mascot ideas</h2><p class="ms-sub">Three concepts for a new guide. Nothing in the app changes yet. Your pick is saved on this phone so we can roll out the winner later.</p>
    ${MASCOTS.map(card).join('')}
    <div class="lp-act"><button type="button" class="btn ghost" data-sheet-close>Close</button></div></div>`;
}
