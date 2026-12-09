// Turns the author's lore file into src/data/lore.json.
// Usage: npm run lore:ingest -- <path-to-source.json> [--out src/data/lore.json]
// The description text is copied verbatim (only leading/trailing whitespace is trimmed).
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const args = process.argv.slice(2);
const input = args.find((a) => !a.startsWith('--'));
const outIdx = args.indexOf('--out');
const outPath = path.resolve(ROOT, outIdx >= 0 ? args[outIdx + 1] : 'src/data/lore.json');
if (!input) { console.error('usage: lore:ingest -- <source.json> [--out file]'); process.exit(1); }

const fail = (msg) => { console.error('✗', msg); process.exit(1); };
const src = JSON.parse(fs.readFileSync(input, 'utf8'));
if (!Array.isArray(src)) fail('source must be a JSON array');

const KEYS = ['country', 'description', 'iso2', 'iso3'];
const seen = new Set();
for (const [i, e] of src.entries()) {
  const keys = Object.keys(e).sort();
  if (keys.join() !== KEYS.join()) fail(`item ${i}: expected exactly ${KEYS.join(', ')}; got ${keys.join(', ')}`);
  for (const k of KEYS) if (typeof e[k] !== 'string') fail(`item ${i}: ${k} must be a string`);
  if (!/^[A-Z]{3}$/.test(e.iso3)) fail(`item ${i}: bad iso3 ${e.iso3}`);
  if (seen.has(e.iso3)) fail(`duplicate iso3 ${e.iso3}`);
  seen.add(e.iso3);
  if (!e.description.trim()) fail(`${e.iso3}: empty description`);
}

const titles = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/title-overrides.json'), 'utf8'));
const entries = {};
for (const e of [...src].sort((a, b) => (a.iso3 < b.iso3 ? -1 : 1))) {
  entries[e.iso3] = { title: titles[e.iso3] ?? e.country, description: e.description.trim() };
}
const out = { schemaVersion: 2, count: Object.keys(entries).length, entries };
fs.writeFileSync(outPath, JSON.stringify(out, null, 2) + '\n', 'utf8');

// ---- report ----
const written = JSON.parse(fs.readFileSync(outPath, 'utf8'));
let diffs = 0;
for (const e of src) if (written.entries[e.iso3].description !== e.description.trim()) { diffs++; console.error('✗ text differs:', e.iso3); }
if (diffs) fail(`${diffs} descriptions differ from the source`);
console.log(`✓ ${written.count} entries written to ${path.relative(ROOT, outPath)}; every description is byte-for-byte identical (trimmed)`);

const topo = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/countries-50m.topo.json'), 'utf8'));
const mapIds = new Set(topo.objects.countries.geometries.map((g) => g.properties.iso3));
const capIds = new Set(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/capitals.json'), 'utf8')).map((c) => c.iso3));
const noPoly = Object.keys(entries).filter((k) => !mapIds.has(k));
console.log(`lore entries with no map polygon: ${noPoly.join(', ') || 'none'}`);
const noCap = Object.keys(entries).filter((k) => !capIds.has(k));
if (noCap.length) fail(`lore entries with no capital point: ${noCap.join(', ')}`);
console.log(`map areas with no lore entry (fallback text): ${[...mapIds].filter((k) => !entries[k]).join(', ')}`);
