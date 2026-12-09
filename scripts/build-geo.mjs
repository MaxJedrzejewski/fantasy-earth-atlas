// Builds the shipped geometry from Natural Earth (public domain).
// Downloads into scripts/.cache (git-ignored) and writes public/data/*.json.
import fs from 'node:fs';
import path from 'node:path';
import mapshaper from 'mapshaper';
import { geoArea } from 'd3-geo';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const CACHE = path.join(ROOT, 'scripts/.cache');
const OUT = path.join(ROOT, 'public/data');
const BASE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson';
const FILES = [
  'ne_50m_admin_0_countries', 'ne_110m_land', 'ne_50m_rivers_lake_centerlines', 'ne_50m_lakes',
  'ne_10m_populated_places_simple', 'ne_10m_geography_regions_polys',
];

// Natural Earth ADM0_A3 codes that are not ISO 3166-1 alpha-3, plus areas merged into their neighbour.
const REMAP = { SDS: 'SSD', PSX: 'PSE', SOL: 'SOM', CYN: 'CYP' };

fs.mkdirSync(CACHE, { recursive: true });
fs.mkdirSync(OUT, { recursive: true });

async function fetchAll() {
  for (const f of FILES) {
    const p = path.join(CACHE, `${f}.geojson`);
    if (fs.existsSync(p)) continue;
    console.log('download', f);
    const r = await fetch(`${BASE}/${f}.geojson`);
    if (!r.ok) throw new Error(`${f}: ${r.status}`);
    fs.writeFileSync(p, Buffer.from(await r.arrayBuffer()));
  }
}
const read = (f) => JSON.parse(fs.readFileSync(path.join(CACHE, `${f}.geojson`), 'utf8'));
const round = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;
function roundCoords(c, d) { return typeof c[0] === 'number' ? [round(c[0], d), round(c[1], d)] : c.map((x) => roundCoords(x, d)); }

// d3-geo treats ring winding spherically: a ring covering more than a hemisphere is inverted.
function rewind(g) {
  const fix = (rings) => rings.map((r) => r.slice().reverse());
  if (g.type === 'Polygon' && geoArea(g) > 2 * Math.PI) return { ...g, coordinates: fix(g.coordinates) };
  if (g.type === 'MultiPolygon') return { ...g, coordinates: g.coordinates.map((p) => (geoArea({ type: 'Polygon', coordinates: p }) > 2 * Math.PI ? fix(p) : p)) };
  return g;
}

async function ms(cmd, input) {
  const out = await mapshaper.applyCommands(cmd, input);
  return out;
}

await fetchAll();

// ---------- countries ----------
const countries = read('ne_50m_admin_0_countries');
countries.features = countries.features.filter((f) => f.properties.ADM0_A3 !== 'ATA');
for (const f of countries.features) {
  const p = f.properties;
  const id = REMAP[p.ADM0_A3] ?? p.ADM0_A3;
  f.properties = {
    iso3: id, name: p.NAME, admin: p.ADMIN, continent: p.CONTINENT,
    lx: p.LABEL_X, ly: p.LABEL_Y, pop: p.POP_EST,
  };
}
// Keep the properties of the main feature when dissolving merged areas (Somaliland, N. Cyprus).
const MERGED = new Set(['Somaliland', 'N. Cyprus']);
const main = new Map();
for (const f of countries.features) if (!MERGED.has(f.properties.name)) main.set(f.properties.iso3, f.properties);
let out = await ms(
  '-i countries.json -dissolve iso3 -simplify 45% keep-shapes -clean -o countries.topo.json format=topojson quantization=40000',
  { 'countries.json': countries },
);
const topo = JSON.parse(out['countries.topo.json']);
const obj = Object.values(topo.objects)[0];
for (const g of obj.geometries) g.properties = main.get(g.properties.iso3);
topo.objects = { countries: obj };
fs.writeFileSync(path.join(OUT, 'countries-50m.topo.json'), JSON.stringify(topo));

// ---------- land 110m (intro coastline) ----------
const land = read('ne_110m_land');
land.features = land.features.filter((f) => {
  return !f.geometry.coordinates.flat(2).every((c) => c[1] < -59);
});
out = await ms('-i land.json -o land.topo.json format=topojson quantization=20000', { 'land.json': land });
const landTopo = JSON.parse(out['land.topo.json']);
landTopo.objects = { land: Object.values(landTopo.objects)[0] };
fs.writeFileSync(path.join(OUT, 'land-110m.topo.json'), JSON.stringify(landTopo));

// ---------- rivers ----------
const rivers = read('ne_50m_rivers_lake_centerlines');
rivers.features = rivers.features.filter((f) => f.properties.scalerank <= 6 && f.properties.featurecla !== 'Lake Centerline');
for (const f of rivers.features) f.properties = { r: f.properties.scalerank };
out = await ms('-i rv.json -simplify 35% -o rv.json precision=0.01', { 'rv.json': rivers });
const riversOut = JSON.parse(out['rv.json']).features.filter((f) => f.geometry).map((f) => ({
  r: f.properties.r,
  c: f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.coordinates,
}));
fs.writeFileSync(path.join(OUT, 'rivers.json'), JSON.stringify(riversOut));

// ---------- lakes ----------
const lakes = read('ne_50m_lakes');
out = await ms('-i lakes.json -filter "scalerank <= 4" -simplify 40% keep-shapes -o lakes.json precision=0.01', { 'lakes.json': lakes });
const lakesOut = JSON.parse(out['lakes.json']).features.filter((f) => f.geometry).map((f) => rewind(f.geometry));
fs.writeFileSync(path.join(OUT, 'lakes.json'), JSON.stringify(lakesOut));

// ---------- mountain ranges ----------
const regions = read('ne_10m_geography_regions_polys');
// Only ranges that read as mountains on a painted map: no plateaus, uplands, low hills or Antarctica.
const NOT_MOUNTAINS = /^(S\.|Serra|Cuchilla|Chapada)|GUIANA HIGHLANDS|Guinea Highlands|Chaîne des Mongos|Witwatersrand|Hardanger|Birch Mts|Caribou Mts|Mogollon|Ardennes|Harz|Black Hills|Ouachita|Jabal bin Ghunaymah|Hamersley|Darling|Vindhya|Satpura|Central Highlands|Hentiyn|Tumuc|Wilhelmina|Lesser Khingan|Muchinga|Khasi|Chin Hills|Naga Hills|Böhmerwald|Erzgebirge|Sudetes|Vosges|Jura|Cambrian|Grampian|Marrah|Inyanga|Mbang|Lebombo|Loma|Salt Ra|Khasi|Selwyn Ra|Gregory|Groot Karasberge|Tuwayq|Hadhramaut|Al Jabal al Akhdar|Vatnaj|Blue Mts|Ogo Mts|Front Range|Siwalik/i;
regions.features = regions.features.filter((f) => {
  const p = f.properties;
  if (p.FEATURECLA !== 'Range/mtn' || NOT_MOUNTAINS.test(p.NAME)) return false;
  const lat = f.geometry.coordinates.flat(3).filter((x, i) => i % 2 === 1);
  return Math.max(...lat) > -60;
});
for (const f of regions.features) f.properties = { name: f.properties.NAME, rank: f.properties.SCALERANK };
// Subtract lowlands (plains, basins, valleys) so ranges stop at the valley floor: the Po plain, the Central Valley,
// the Tarim and Sichuan basins. NE has no Po plain, so a hand-drawn one comes from lowland-overrides.json.
const LOWLAND = new Set(['Plain', 'Lowland', 'Basin', 'Valley']);
// too coarse: these would erase real massifs (Aïr in the Sahel, Ruwenzori in the Rift)
const KEEP_LOWLAND = /^(SAHEL|GREAT RIFT VALLEY)$/;
const lowOverrides = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/lowland-overrides.json'), 'utf8'));
const lows = {
  type: 'FeatureCollection',
  features: [
    ...read('ne_10m_geography_regions_polys').features.filter((f) => LOWLAND.has(f.properties.FEATURECLA) && !KEEP_LOWLAND.test(f.properties.NAME)),
    ...lowOverrides.features.map((o) => ({ type: 'Feature', properties: { NAME: o.name }, geometry: { type: 'Polygon', coordinates: [o.ring] } })),
  ].map((f) => ({ type: 'Feature', properties: { name: f.properties.NAME }, geometry: f.geometry })),
};
const areaOf = (fc) => new Map(fc.features.filter((f) => f.geometry).map((f) => [f.properties.name, geoArea(rewind(f.geometry))]));
out = await ms('-i r.json -simplify 6% keep-shapes -o r.json', { 'r.json': regions });
regions.features = JSON.parse(out['r.json']).features;
const before = areaOf(regions);
out = await ms('-i r.json -i lows.json -erase lows target=r -o r.json', { 'r.json': regions, 'lows.json': lows });
regions.features = JSON.parse(out['r.json']).features;
const after = areaOf(regions);
for (const [n, a] of before) {
  const b = after.get(n) ?? 0;
  if (b < a * 0.995) console.log('  lowland erase:', n.padEnd(26), `${Math.round((1 - b / a) * 100)}% removed`);
}
out = await ms('-i r.json -o r.json precision=0.05', { 'r.json': regions });
const rangesOut = JSON.parse(out['r.json']).features
  .filter((f) => f.geometry)
  .map((f) => ({ n: f.properties.name, r: f.properties.rank, g: rewind(f.geometry) }));
fs.writeFileSync(path.join(OUT, 'ranges.json'), JSON.stringify(rangesOut));

// ---------- capitals ----------
const overrides = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/capital-overrides.json'), 'utf8'));
const places = read('ne_10m_populated_places_simple').features.map((f) => f.properties);
const byIso = new Map();
for (const p of places.filter((p) => p.adm0cap === 1)) {
  const id = REMAP[p.adm0_a3] ?? p.adm0_a3;
  if (['SOL', 'CYN'].includes(p.adm0_a3)) continue;
  if (!byIso.has(id)) byIso.set(id, []);
  byIso.get(id).push({ iso3: id, name: p.name, lon: round(p.longitude, 4), lat: round(p.latitude, 4), pop: p.pop_max });
}
const capitals = [];
const allIso = new Set([...byIso.keys(), ...Object.keys(overrides).filter((k) => !k.startsWith('_'))]);
for (const id of [...allIso].sort()) {
  const o = overrides[id];
  if (o?.point) { capitals.push({ iso3: id, ...o.point }); continue; }
  const list = byIso.get(id) ?? [];
  const pick = o?.pick ? list.find((c) => c.name === o.pick) : list[0];
  if (!pick) throw new Error(`no capital for ${id}`);
  capitals.push(pick);
}
fs.writeFileSync(path.join(OUT, 'capitals.json'), JSON.stringify(capitals));

// ---------- secondary cities (the 4 largest per country, for the Unfurled roads) ----------
const capIso = new Map(capitals.map((c) => [c.iso3, c]));
const perIso = new Map();
for (const p of places.filter((p) => p.adm0cap !== 1 && p.pop_max >= 100_000 && p.featurecla !== 'Admin-0 capital alt').sort((a, b) => b.pop_max - a.pop_max)) {
  const id = REMAP[p.adm0_a3] ?? p.adm0_a3;
  const cap = capIso.get(id);
  // skip suburbs of the capital (Giza next to Cairo) and twins of a bigger city already chosen
  const near = (a, lon, lat, d) => Math.hypot(a.lon - lon, (a.lat - lat) * 1.3) < d;
  if (cap && near(cap, p.longitude, p.latitude, 0.6)) continue;
  const list = perIso.get(id) ?? [];
  if (list.some((c) => c.name === p.name || near(c, p.longitude, p.latitude, 0.4))) continue;
  list.push({ iso3: id, name: p.name.replace(/\s+/g, ' '), lon: round(p.longitude, 3), lat: round(p.latitude, 3), pop: p.pop_max });
  perIso.set(id, list);
}
const cities = [];
for (const list of perIso.values()) {
  list.sort((a, b) => b.pop - a.pop);
  cities.push(...list.slice(0, 4));
}
fs.writeFileSync(path.join(OUT, 'cities.json'), JSON.stringify(cities));

for (const f of fs.readdirSync(OUT)) console.log(f.padEnd(28), (fs.statSync(path.join(OUT, f)).size / 1024).toFixed(0), 'KB');
