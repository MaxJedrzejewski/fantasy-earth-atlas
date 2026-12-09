import { geoPath, type GeoProjection } from 'd3-geo';
import { geoMiller } from 'd3-geo-projection';
import { feature, mesh } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { Feature, MultiPolygon, Polygon, Geometry } from 'geojson';
import realmsJson from './data/realms.json';
import landmarksJson from './data/landmarks.json';
import type { Realm } from './types/realm';
import type { Landmark } from './types/landmark';

// ---- Base space: Miller projection, lon -180..180 -> x 0..BW, lat 84 -> y 0 ----
export const BW = 2048;
export const projection: GeoProjection = geoMiller().scale(BW / (2 * Math.PI)).translate([BW / 2, 0]).precision(0.15);
projection.translate([BW / 2, -projection([0, 84])![1]]);
export const BH = projection([0, -57])![1];
export const project = (lon: number, lat: number): [number, number] => projection([lon, lat]) as [number, number];
export const latY = (lat: number) => project(0, lat)[1];
export const lonX = (lon: number) => project(lon, 0)[0];

export const realms = realmsJson as unknown as Record<string, Realm>;
export const landmarks = landmarksJson as Landmark[];
/** hand-inked art (transparent WebP) served from /public/art */
export const ART = `${import.meta.env.BASE_URL}art/`;

export interface Country {
  iso3: string;
  path: Path2D;
  bbox: [number, number, number, number]; // base coords (whole country)
  main: [number, number, number, number]; // bbox of the largest polygon
  area: number;
  label: [number, number];
  capital?: { name: string; p: [number, number]; pop: number };
  realm: Realm;
  feature: Feature<Polygon | MultiPolygon>;
}

export interface GeoData {
  countries: Country[];
  byIso: Map<string, Country>;
  land: Path2D;
  coast: Path2D;
  borders: Path2D;
  rivers: Path2D[]; // index = scalerank (1..6)
  lakes: Path2D;
  ranges: { name: string; rank: number; path: Path2D; bbox: number[]; poly: [number, number][][] }[];
  cities: { iso3: string; name: string; p: [number, number]; pop: number }[];
  introCoast: string; // SVG path in base coords (110m)
}

function toPath2D(g: Geometry | Feature | object): Path2D {
  const p = new Path2D();
  geoPath(projection, p as unknown as CanvasRenderingContext2D)(g as never);
  return p;
}

const j = (u: string) => fetch(u).then((r) => {
  if (!r.ok) throw new Error(`${u}: ${r.status}`);
  return r.json();
});

export async function loadIntroCoast(): Promise<string> {
  const topo = (await j('/data/land-110m.topo.json')) as Topology;
  const land = feature(topo, topo.objects.land as GeometryCollection);
  return geoPath(projection).digits(1)(land) ?? '';
}

export async function loadGeo(introCoast: string): Promise<GeoData> {
  const [topo, rivers, lakes, ranges, capitals, cities] = await Promise.all([
    j('/data/countries-50m.topo.json') as Promise<Topology>,
    j('/data/rivers.json') as Promise<{ r: number; c: number[][][] }[]>,
    j('/data/lakes.json') as Promise<Geometry[]>,
    j('/data/ranges.json') as Promise<{ n: string; r: number; g: Polygon | MultiPolygon }[]>,
    j('/data/capitals.json') as Promise<{ iso3: string; name: string; lon: number; lat: number; pop: number }[]>,
    j('/data/cities.json') as Promise<{ iso3: string; name: string; lon: number; lat: number; pop: number }[]>,
  ]);
  const obj = topo.objects.countries as GeometryCollection<{ iso3: string }>;
  const fc = feature(topo, obj);
  const capBy = new Map(capitals.map((c) => [c.iso3, c]));
  const gp = geoPath(projection);
  const countries: Country[] = [];
  const land = new Path2D();
  for (const f of fc.features as Feature<Polygon | MultiPolygon, { iso3: string }>[]) {
    const iso3 = f.properties.iso3;
    const realm = realms[iso3];
    if (!realm || !f.geometry) continue;
    const path = toPath2D(f);
    land.addPath(path);
    const b = gp.bounds(f);
    // largest polygon
    let main = b, best = -1;
    const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
    for (const coords of polys) {
      const pf = { type: 'Polygon', coordinates: coords } as Polygon;
      const a = gp.area(pf);
      if (a > best) { best = a; main = gp.bounds(pf); }
    }
    const cap = capBy.get(iso3);
    countries.push({
      iso3, path, realm, feature: f,
      bbox: [b[0][0], b[0][1], b[1][0], b[1][1]],
      main: [main[0][0], main[0][1], main[1][0], main[1][1]],
      area: gp.area(f),
      label: project(realm.label[0], realm.label[1]),
      capital: cap ? { name: cap.name, p: project(cap.lon, cap.lat), pop: cap.pop } : undefined,
    });
  }
  countries.sort((a, b) => b.area - a.area);
  const riverPaths: Path2D[] = Array.from({ length: 7 }, () => new Path2D());
  for (const r of rivers) riverPaths[Math.min(6, Math.max(1, r.r))].addPath(toPath2D({ type: 'MultiLineString', coordinates: r.c }));
  const lakePath = new Path2D();
  for (const l of lakes) lakePath.addPath(toPath2D(l));
  return {
    countries,
    byIso: new Map(countries.map((c) => [c.iso3, c])),
    land,
    coast: toPath2D(mesh(topo, obj, (a, b) => a === b)),
    borders: toPath2D(mesh(topo, obj, (a, b) => a !== b)),
    rivers: riverPaths,
    lakes: lakePath,
    ranges: ranges.map((r) => {
      const polys = r.g.type === 'Polygon' ? [r.g.coordinates] : r.g.coordinates;
      const proj = polys.map((rings) => rings[0].map(([lo, la]) => project(lo, la)));
      const b = gp.bounds(r.g);
      return { name: r.n, rank: r.r, path: toPath2D(r.g), bbox: [b[0][0], b[0][1], b[1][0], b[1][1]], poly: proj };
    }),
    cities: cities.map((c) => ({ iso3: c.iso3, name: c.name, p: project(c.lon, c.lat), pop: c.pop })),
    introCoast,
  };
}
