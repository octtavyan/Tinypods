// Run with Node 24: node --experimental-strip-types tests/locale-coverage.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as copy from '../src/app/content/copy.ts';
import { RO_DICT } from '../src/app/content/copy.ro.ts';
const d = JSON.parse(fs.readFileSync(new URL('../src/app/content/site-locales.json', import.meta.url), 'utf8'));
const locales = ['sk', 'cs', 'pl'];
const strings = new Set();
function walk(value) {
  if (typeof value === 'string') strings.add(value);
  else if (value && typeof value === 'object') Object.values(value).forEach(walk);
}
Object.values(copy).forEach(walk);
for (const s of strings) {
  // IDs, dimensions, and physical units are not translation keys.
  if (!s.trim() || !/[A-Z ]/.test(s) || /^[\d.\s–-]+(?:kg\/m³|W\/\(m·K\))$/.test(s)) continue;
  assert.ok(d[s], 'Missing international master text: ' + s);
  assert.ok(RO_DICT[s], 'Missing Romanian master text: ' + s);
}
for (const [s, t] of Object.entries(d)) {
  for (const locale of locales) {
    assert.ok(typeof t[locale] === 'string' && t[locale].trim(), locale + ': ' + s);
    const tokens = a => [...a.matchAll(/\{[a-zA-Z]+\}/g)].map(m=>m[0]).sort();
    assert.deepEqual(tokens(t[locale]), tokens(s), locale + ' placeholder: ' + s);
  }
}
console.log('Locale coverage OK:', Object.keys(d).length, 'dictionary keys in all three international locales; Romanian master covered.');
