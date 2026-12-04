import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync, existsSync } from 'node:fs';

test('video loops stay inside the budget and ship webm + mp4 with a still', () => {
  for (const [v, still] of [['brand/academy', 'brand/academy.webp'], ['brand/break', 'brand/break.webp'], ['brand/coin', 'icons/icon-192.png'], ['nova/nova-celebrate', 'nova/nova-celebrate.webp']]) {
    for (const ext of ['webm', 'mp4']) { assert.ok(existsSync(`${v}.${ext}`), `${v}.${ext}`); assert.ok(statSync(`${v}.${ext}`).size < 150000, `${v}.${ext} under 150 KB`); }
    assert.ok(existsSync(still), still);
  }
  for (const f of ['brand/academy-sm.webp', 'brand/coach-sm.webp', 'brand/break-sm.webp']) assert.ok(statSync(f).size < 30000, f);
});

test('home quick starts, splash coin and celebrate loop respect reduced motion', () => {
  const app = readFileSync('app.js', 'utf8');
  assert.match(app, /function questStartHtml\(/);
  assert.match(app, /data-qs="\$\{t\}"/);
  assert.match(app, /splashMotionOk\(\) \? '<video class="splash-coin"[^']+muted autoplay loop playsinline/);
  const view = readFileSync('engine/academy-view.js', 'utf8');
  assert.match(view, /reduced \? '<img src="nova\/nova-celebrate\.webp"/);
  const css = readFileSync('styles.css', 'utf8');
  assert.match(css, /prefers-reduced-motion: reduce\)\{\.qs-card/);
});

test('the big coin journal is not fetched on Home', () => {
  const app = readFileSync('app.js', 'utf8');
  assert.match(app, /if \(groupOf\(ui\.tab\) === 'desk'\) loadDeskRepair\(\); else setTimeout/);
});

test('the design doc carries the motion spec and the performance budget', () => {
  const d = readFileSync('docs/DESIGN.md', 'utf8');
  for (const k of ['--dur-1', '--ease-spring', 'prefers-reduced-motion', 'Performance budget', 'Lighthouse']) assert.ok(d.includes(k), k);
});
