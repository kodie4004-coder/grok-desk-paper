import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { MASCOTS, cleanPick, mascotTileHtml, mascotSheetHtml } from '../engine/mascot-view.js';

test('three distinct mascot options with art, an expression sheet and an idle loop', () => {
  assert.equal(MASCOTS.length, 3);
  assert.equal(new Set(MASCOTS.map((m) => m.id)).size, 3);
  for (const m of MASCOTS) for (const f of [`${m.id}.webp`, `${m.id}-sheet.webp`, `${m.id}.mp4`]) assert.ok(existsSync(new URL(`../brand/mascots/${f}`, import.meta.url)), f);
});
test('preview only: a pick is a known id, and nothing says Grok', () => {
  assert.equal(cleanPick('fox'), 'fox'); assert.equal(cleanPick('robot'), null);
  const h = mascotSheetHtml('pip') + mascotTileHtml('pip');
  assert.match(h, /Nothing in the app changes yet/); assert.match(h, /Your pick: Pip the Penny/);
  assert.equal((h.match(/data-ms-pick=/g) || []).length, 3);
  assert.doesNotMatch(h, /grok/i);
  assert.doesNotMatch(mascotSheetHtml(null, { reduced: true }), /<video/, 'reduced motion shows stills');
});
test('the app still uses Nova everywhere; mascots are not rolled out', () => {
  const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  assert.ok(!/brand\/mascots\//.test(app), 'app.js never swaps in mascot art');
});
