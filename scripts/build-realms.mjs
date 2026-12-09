// Emits src/data/realms.json: per-country metadata used by the map (labels, climate, neighbours, landmark).
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const rd = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const topo = rd('public/data/countries-50m.topo.json');
const caps = new Map(rd('public/data/capitals.json').map((c) => [c.iso3, c]));
const lore = rd('src/data/lore.json').entries;
const landmarks = rd('src/data/landmarks.json');
const climate = new Map(
  fs.readFileSync(path.join(ROOT, 'scripts/realm-meta.csv'), 'utf8').trim().split('\n').slice(1).map((l) => l.split(',')),
);

// Soft latitude / longitude bands for the six largest countries. Stops: [degrees, climate].
const BANDS = {
  RUS: { axis: 'lat', stops: [[50, 'steppe'], [57, 'boreal'], [66, 'boreal'], [72, 'polar']] },
  CAN: { axis: 'lat', stops: [[46, 'temperate'], [53, 'boreal'], [62, 'boreal'], [69, 'polar']] },
  USA: { axis: 'lon', stops: [[-118, 'arid'], [-108, 'steppe'], [-98, 'steppe'], [-90, 'temperate']], north: { lat: 50, climate: 'boreal' } },
  CHN: { axis: 'lon', stops: [[80, 'arid'], [88, 'highland'], [98, 'highland'], [106, 'temperate'], [116, 'temperate']] },
  BRA: { axis: 'lat', stops: [[-14, 'tropical'], [-22, 'tropical'], [-28, 'mediterranean']] },
  AUS: { axis: 'lat', stops: [[-14, 'tropical'], [-20, 'arid'], [-30, 'arid'], [-36, 'temperate']] },
};

const geoms = topo.objects.countries.geometries;
const toRad = Math.PI / 180;
function dist(a, b) {
  const [l1, p1] = a.map((x) => x * toRad), [l2, p2] = b.map((x) => x * toRad);
  return Math.acos(Math.min(1, Math.sin(p1) * Math.sin(p2) + Math.cos(p1) * Math.cos(p2) * Math.cos(l2 - l1)));
}
const lorePts = geoms.filter((g) => lore[g.properties.iso3]).map((g) => ({ id: g.properties.iso3, p: [g.properties.lx, g.properties.ly] }));

const realms = {};
for (const g of geoms) {
  const p = g.properties;
  const here = [p.lx, p.ly];
  const near = lorePts.filter((o) => o.id !== p.iso3).map((o) => ({ ...o, d: dist(here, o.p) })).sort((a, b) => a.d - b.d).slice(0, 2);
  near.sort((a, b) => a.p[0] - b.p[0]);
  const lm = landmarks.find((l) => l.iso3 === p.iso3);
  realms[p.iso3] = {
    name: p.name,
    title: lore[p.iso3]?.title ?? p.admin,
    continent: p.continent,
    label: [p.lx, p.ly],
    pop: p.pop,
    capital: caps.get(p.iso3)?.name ?? null,
    climate: climate.get(p.iso3) ?? 'temperate',
    ...(BANDS[p.iso3] ? { bands: BANDS[p.iso3] } : {}),
    neighbours: near.map((n) => n.id),
    ...(lm ? { landmark: lm.id } : {}),
  };
}
fs.writeFileSync(path.join(ROOT, 'src/data/realms.json'), JSON.stringify(realms, null, 1) + '\n');
console.log(`✓ ${Object.keys(realms).length} realms`);
console.log('NLD neighbours', realms.NLD.neighbours, '| PER', realms.PER.neighbours);
