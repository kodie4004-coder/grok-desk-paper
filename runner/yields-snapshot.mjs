// Trim the DefiLlama pools feed (~11 MB) into data/yields.json for the Rate
// board. Read only, keyless. A failure leaves the last file in place.
import fs from 'node:fs';
import { trimYields } from '../engine/rates.js';

const ctl = new AbortController();
const timer = setTimeout(() => ctl.abort(), 45e3);
try {
  const res = await fetch('https://yields.llama.fi/pools', { signal: ctl.signal, headers: { accept: 'application/json' } });
  if (!res.ok) throw new Error('http ' + res.status);
  const doc = trimYields(await res.json());
  if (!doc.featured.length && !doc.stables.length) throw new Error('no pools matched');
  fs.writeFileSync('data/yields.json', JSON.stringify(doc, null, 1) + '\n');
  console.log('yields', doc.featured.length, 'featured', doc.stables.length, 'stable pools');
} catch (e) {
  console.log('yields snapshot skipped:', e.message);
} finally {
  clearTimeout(timer);
}
