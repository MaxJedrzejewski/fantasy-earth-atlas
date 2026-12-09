// Renders the static map layers for one view + state into offscreen canvases.
// under = halo, land washes, lakes · wash = the selected realm's paint (Unfurled only) · over = rivers, peaks, borders, coast.
import { C, WASH } from './palette';
import { canvas, makeWashNoise } from './textures';
import { drawPeaks } from './mountains';
import { geoPath } from 'd3-geo';
import type { Polygon } from 'geojson';
import { projection, latY, lonX, type Country, type GeoData } from '../geo';

export interface View { k: number; x: number; y: number }
export interface SceneState { selected: string | null; drained: boolean }
export interface Layers {
  under: HTMLCanvasElement; wash: HTMLCanvasElement | null; over: HTMLCanvasElement;
  view: View; w: number; h: number; res: number; state: SceneState;
}

let noiseTile: HTMLCanvasElement | null = null;
const northPaths = new Map<string, Path2D>();

function northPath(c: Country, lat: number) {
  let p = northPaths.get(c.iso3);
  if (!p) {
    p = new Path2D();
    const g = c.feature.geometry;
    const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
    for (const rings of polys) if (rings[0][0][1] > lat) geoPath(projection, p as unknown as CanvasRenderingContext2D)({ type: 'Polygon', coordinates: rings } as Polygon);
    northPaths.set(c.iso3, p);
  }
  return p;
}

function washFill(ctx: CanvasRenderingContext2D, c: Country, hi = false): string | CanvasGradient {
  const r = c.realm;
  const i = hi ? 1 : 0;
  if (!r.bands) return WASH[r.climate][i];
  const { axis, stops } = r.bands;
  const pos = stops.map(([d]) => (axis === 'lat' ? latY(d) : lonX(d)));
  const a = pos[0], b = pos[pos.length - 1];
  const g = axis === 'lat' ? ctx.createLinearGradient(0, a, 0, b) : ctx.createLinearGradient(a, 0, b, 0);
  stops.forEach(([, cl], k) => g.addColorStop((pos[k] - a) / (b - a), WASH[cl][i]));
  return g;
}

export function viewRect(view: View, w: number, h: number): [number, number, number, number] {
  return [-view.x / view.k, -view.y / view.k, (w - view.x) / view.k, (h - view.y) / view.k];
}
const visible = (c: Country, r: number[]) => !(c.bbox[2] < r[0] || c.bbox[0] > r[2] || c.bbox[3] < r[1] || c.bbox[1] > r[3]);

function paintLand(
  ctx: CanvasRenderingContext2D, geo: GeoData, list: Country[], view: View, res: number, w: number, h: number,
  mode: (c: Country) => 'wash' | 'bare', clip: Path2D,
) {
  const k = view.k;
  for (const c of list) {
    const m = mode(c);
    ctx.fillStyle = m === 'bare' ? C.landBare : washFill(ctx, c);
    ctx.fill(c.path);
    if (m === 'wash' && c.realm.bands?.north) {
      ctx.fillStyle = WASH[c.realm.bands.north.climate][0];
      ctx.fill(northPath(c, c.realm.bands.north.lat));
    }
  }
  ctx.save();
  ctx.clip(clip);
  // 1. blotchy multiply noise in screen space
  noiseTile ??= makeWashNoise();
  const pat = ctx.createPattern(noiseTile, 'repeat')!;
  pat.setTransform(new DOMMatrix([1 / k, 0, 0, 1 / k, -view.x / k, -view.y / k]));
  ctx.globalCompositeOperation = 'multiply';
  ctx.globalAlpha = 0.42;
  ctx.fillStyle = pat;
  const r = viewRect(view, w, h);
  ctx.fillRect(r[0], r[1], r[2] - r[0], r[3] - r[1]);
  // 2. soft-light interior highlights
  ctx.globalCompositeOperation = 'soft-light';
  ctx.globalAlpha = 0.85;
  for (const c of list) {
    if (mode(c) !== 'wash') continue;
    const bw = c.main[2] - c.main[0], bh = c.main[3] - c.main[1];
    const rad = Math.max(2, Math.min(bw, bh) * 0.55);
    const [lx, ly] = c.label;
    const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, rad);
    const hi = washFill(ctx, c, true);
    const col = typeof hi === 'string' ? hi : WASH[c.realm.climate][1];
    g.addColorStop(0, col);
    g.addColorStop(1, col + '00');
    ctx.save();
    ctx.clip(c.path);
    ctx.fillStyle = g;
    ctx.fillRect(lx - rad, ly - rad, rad * 2, rad * 2);
    ctx.restore();
  }
  // 3. paint pooling at the coast (fake blur with stacked strokes)
  ctx.globalCompositeOperation = 'source-over';
  ctx.strokeStyle = C.ink700;
  for (const [px, a] of [[12, 0.05], [8, 0.06], [4.5, 0.07], [2, 0.08]] as const) {
    ctx.globalAlpha = a;
    ctx.lineWidth = px / k;
    ctx.stroke(geo.coast);
  }
  if (clip !== geo.land) {
    // single realm: pool paint along its own borders as well
    for (const [px, a] of [[8, 0.05], [4, 0.06]] as const) {
      ctx.globalAlpha = a;
      ctx.lineWidth = px / k;
      ctx.stroke(clip);
    }
  }
  ctx.restore();
  void res;
}

export function renderLayers(geo: GeoData, w: number, h: number, res: number, view: View, state: SceneState, fit: number, lodK?: number): Layers {
  const lk = lodK ?? view.k / fit;
  const k = view.k;
  const r = viewRect(view, w, h);
  const list = geo.countries.filter((c) => visible(c, r));
  const setBase = (ctx: CanvasRenderingContext2D) => ctx.setTransform(res * k, 0, 0, res * k, res * view.x, res * view.y);

  // ---------- under ----------
  const under = canvas(w * res, h * res);
  const u = under.getContext('2d')!;
  setBase(u);
  u.lineJoin = 'round';
  u.strokeStyle = C.shoreHalo;
  u.globalAlpha = 0.3; u.lineWidth = 18 / k; u.stroke(geo.coast);
  u.globalAlpha = 0.85; u.lineWidth = 9 / k; u.stroke(geo.coast);
  u.globalAlpha = 1;
  const sel = state.selected;
  paintLand(u, geo, list, view, res, w, h, (c) => (state.drained ? 'bare' : 'wash'), geo.land);
  u.fillStyle = C.lakeFill;
  u.fill(geo.lakes);
  u.strokeStyle = C.riverEdge; u.lineWidth = 0.9 / k; u.globalAlpha = 0.8;
  u.stroke(geo.lakes);
  u.globalAlpha = 1;

  // ---------- wash (selected realm only) ----------
  let wash: HTMLCanvasElement | null = null;
  const sc = sel ? geo.byIso.get(sel) : undefined;
  if (state.drained && sc) {
    wash = canvas(w * res, h * res);
    const wc = wash.getContext('2d')!;
    setBase(wc);
    paintLand(wc, geo, [sc], view, res, w, h, () => 'wash', sc.path);
    wc.fillStyle = C.lakeFill;
    wc.save(); wc.clip(sc.path); wc.fill(geo.lakes); wc.restore();
  }

  // ---------- over ----------
  const over = canvas(w * res, h * res);
  const o = over.getContext('2d')!;
  setBase(o);
  o.lineCap = 'round'; o.lineJoin = 'round';
  const maxRank = lk < 2 ? 3 : lk < 5 ? 5 : 6;
  const rw = (rank: number) => (rank <= 2 ? 3.2 : rank <= 4 ? 2.2 : 1.4) * Math.min(2, Math.max(1, lk ** 0.3));
  o.strokeStyle = C.riverEdge;
  for (let rank = 1; rank <= maxRank; rank++) { o.lineWidth = (rw(rank) + 1.6) / k; o.stroke(geo.rivers[rank]); }
  o.strokeStyle = C.riverFill;
  for (let rank = 1; rank <= maxRank; rank++) { o.lineWidth = rw(rank) / k; o.stroke(geo.rivers[rank]); }
  o.setTransform(res, 0, 0, res, 0, 0);
  drawPeaks(o, k, view.x, view.y, lk, w, h, { maxTier: Math.max(0, (lk < 2 ? 0 : lk < 5 ? 1 : 2) - (w < 768 ? 1 : 0)), mutedExcept: state.drained ? sel : undefined });
  setBase(o);
  if (lk >= 1.6) {
    o.strokeStyle = C.borderInk;
    o.lineWidth = 0.8 / k;
    o.setLineDash([2 / k, 2.5 / k]);
    o.stroke(geo.borders);
    o.setLineDash([]);
  }
  o.strokeStyle = C.ink700;
  o.globalAlpha = 0.8;
  o.lineWidth = 1.1 / k;
  o.stroke(geo.coast);
  o.globalAlpha = 1;
  return { under, wash, over, view: { ...view }, w, h, res, state: { ...state } };
}
