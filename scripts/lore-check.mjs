// Runs before every build: validates lore.json, capitals, font coverage and banned words.
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const rd = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
let bad = 0;
const fail = (m) => { console.error('✗', m); bad++; };

const lore = rd('src/data/lore.json');
if (lore.schemaVersion !== 2) fail('schemaVersion must be 2');
const ids = Object.keys(lore.entries);
if (ids.length !== 195 || lore.count !== 195) fail(`expected 195 entries, got ${ids.length}`);
for (const [k, e] of Object.entries(lore.entries)) {
  if (!/^[A-Z]{3}$/.test(k)) fail(`bad key ${k}`);
  if (!e.title?.trim() || !e.description?.trim()) fail(`${k}: empty field`);
}
const caps = new Set(rd('public/data/capitals.json').map((c) => c.iso3));
for (const k of ids) if (!caps.has(k)) fail(`${k}: no capital point`);

// Font coverage: every character must be inside IM Fell English's declared range or the fallback range.
const css = fs.readFileSync(path.join(ROOT, 'node_modules/@fontsource/im-fell-english/index.css'), 'utf8');
const fallbackCss = fs.readFileSync(path.join(ROOT, 'src/styles/fonts.css'), 'utf8');
const ranges = [...(css + fallbackCss).matchAll(/unicode-range:\s*([^;]+);/g)]
  .flatMap((m) => m[1].split(',').map((r) => r.trim().replace(/^U\+/i, '').split('-').map((h) => parseInt(h, 16))));
const covered = (cp) => ranges.some(([a, b = a]) => cp >= a && cp <= b);
const text = Object.values(lore.entries).map((e) => e.title + e.description).join('') + JSON.stringify(rd('src/data/landmarks.json'));
const missing = [...new Set(text)].filter((ch) => !covered(ch.codePointAt(0)));
if (missing.length) fail(`characters without a font: ${missing.join(' ')}`);
else console.log('✓ every lore character is covered by IM Fell English or the glyph fallback');

// Banned words in tracked files (spelled from char codes so this file passes its own check).
const w1 = String.fromCharCode(119, 111, 119);
const w2 = String.fromCharCode(119, 97, 114, 99, 114, 97, 102, 116);
const banned = new RegExp(`\\b${w1}\\b|${w2}`, 'i');
try {
  const files = execSync('git ls-files', { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean);
  for (const f of files) {
    const p = path.join(ROOT, f);
    if (!fs.existsSync(p) || fs.statSync(p).size > 5e6) continue;
    if (banned.test(f)) fail(`banned word in ${f}`);
    if (/\.(webp|png|jpe?g|gif|ico|woff2?)$/i.test(f)) continue; // binary: random bytes can spell a short word
    if (banned.test(fs.readFileSync(p, 'utf8'))) fail(`banned word in ${f}`);
  }
} catch { /* not a git checkout (e.g. some CI): skip */ }

if (bad) process.exit(1);
console.log(`✓ lore.json: ${ids.length} entries, all with capitals`);
