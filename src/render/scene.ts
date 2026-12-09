// Renders the static map layers for one view + state into offscreen canvases.
// under = halo, land washes, lakes · wash = the selected realm's paint (Unfurled only) · over = rivers, peaks, borders, coast.
import { C, WASH, washCol, type Climate } from './palette';
import { canvas, makeWashNoise } from './textures';
import { drawPeaks } from './mountains';
import { roadAvoid } from './roads';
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

/** Flat colour for un-banded realms (banded ones are painted by paintBands). */
function washFill(c: Country, hi = false, sel = false): string {
  return washCol(c.realm.climate, hi ? 1 : 0, sel);
}

/** Climate bands: base colour, then each later climate as a wavy, blurred region. Blur first, clip to the realm after. */
function paintBands(ctx: CanvasRenderingContext2D, c: Country, view: View, res: number, sel: boolean) {
  const { axis, stops } = c.realm.bands!;
  const pos = (d: number) => (axis === 'lat' ? latY(d) : lonX(d));
  const [bx0, by0, bx1, by1] = c.bbox;
  const p0 = axis === 'lat' ? bx0 - 20 : by0 - 20, p1 = axis === 'lat' ? bx1 + 20 : by1 + 20;
  const dir = Math.sign(pos(stops[stops.length - 1][0]) - pos(stops[0][0])) || 1;
  const far = dir > 0 ? (axis === 'lat' ? by1 : bx1) + 400 : (axis === 'lat' ? by0 : bx0) - 400;
  ctx.save();
  ctx.clip(c.path);
  ctx.fillStyle = washCol(stops[0][1], 0, sel);
  ctx.fill(c.path);
  for (let i = 1; i < stops.length; i++) {
    if (stops[i][1] === stops[i - 1][1]) continue;
    const a = pos(stops[i - 1][0]), b = pos(stops[i][0]);
    const mid = (a + b) / 2, span = Math.abs(b - a);
    const seed = i * 1.7 + c.iso3.charCodeAt(0);
    const path = new Path2D();
    const n = 96;
    for (let j = 0; j <= n; j++) {
      const t = p0 + ((p1 - p0) * j) / n;
      const off = span * 0.22 * (Math.sin(t * 0.045 + seed) + 0.55 * Math.sin(t * 0.11 + seed * 2.3) + 0.3 * Math.sin(t * 0.27 + seed * 0.4));
      const q = mid + off;
      if (axis === 'lat') { if (j) path.lineTo(t, q); else path.moveTo(t, q); } else if (j) path.lineTo(q, t); else path.moveTo(q, t);
    }
    if (axis === 'lat') { path.lineTo(p1, far); path.lineTo(p0, far); } else { path.lineTo(far, p1); path.lineTo(far, p0); }
    path.closePath();
    const sigma = Math.min(28, Math.max(0.6, span * 0.3 * view.k * res));
    ctx.filter = `blur(${sigma.toFixed(1)}px)`;
    ctx.fillStyle = washCol(stops[i][1], 0, sel);
    ctx.fill(path);
    ctx.filter = 'none';
  }
  ctx.restore();
}

/** 3–5 well-spread interior points of the main polygon, for the selected realm's -hi glows. */
const glowCache = new Map<string, [number, number][]>();
const hitCtx = canvas(2, 2).getContext('2d')!;
function glowPoints(c: Country) {
  let g = glowCache.get(c.iso3);
  if (g) return g;
  const [x0, y0, x1, y1] = c.main;
  const cand: [number, number][] = [];
  for (let i = 0; i < 14; i++) for (let j = 0; j < 14; j++) {
    const x = x0 + ((i + 0.5) / 14) * (x1 - x0), y = y0 + ((j + 0.5) / 14) * (y1 - y0);
    if (hitCtx.isPointInPath(c.path, x, y)) cand.push([x, y]);
  }
  g = [];
  let last: [number, number] = c.label;
  while (g.length < 5 && cand.length) {
    let bi = 0, bd = -1;
    for (let i = 0; i < cand.length; i++) {
      const d = Math.min(...[last, ...g].map((p) => Math.hypot(p[0] - cand[i][0], p[1] - cand[i][1])));
      if (d > bd) { bd = d; bi = i; }
    }
    g.push(cand.splice(bi, 1)[0]);
    last = g[0];
  }
  if (!g.length) g.push(c.label);
  glowCache.set(c.iso3, g);
  return g;
}

export function viewRect(view: View, w: number, h: number): [number, number, number, number] {
  return [-view.x / view.k, -view.y / view.k, (w - view.x) / view.k, (h - view.y) / view.k];
}
const visible = (c: Country, r: number[]) => !(c.bbox[2] < r[0] || c.bbox[0] > r[2] || c.bbox[3] < r[1] || c.bbox[1] > r[3]);

function paintLand(
  ctx: CanvasRenderingContext2D, geo: GeoData, list: Country[], view: View, res: number, w: number, h: number,
  mode: (c: Country) => 'wash' | 'bare', clip: Path2D, sel = false,
) {
  const k = view.k;
  for (const c of list) {
    const m = mode(c);
    if (m === 'wash' && c.realm.bands) paintBands(ctx, c, view, res, sel);
    else {
      ctx.fillStyle = m === 'bare' ? C.landBare : washFill(c, false, sel);
      ctx.fill(c.path);
    }
    if (m === 'wash' && c.realm.bands?.north) {
      ctx.fillStyle = washCol(c.realm.bands.north.climate, 0, sel);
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
    const col = c.realm.bands ? WASH[c.realm.climate][1] : washFill(c, true, sel);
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
  if (sel && list.length === 1) {
    const c = list[0];
    // selected realm: warm -hi glows at a few interior points…
    ctx.globalCompositeOperation = 'soft-light';
    ctx.globalAlpha = 0.45;
    const bw = c.main[2] - c.main[0], bh = c.main[3] - c.main[1];
    const rad = Math.max(1.5, Math.min(bw, bh) * 0.38);
    const cl: Climate = c.realm.bands ? c.realm.bands.stops[Math.floor(c.realm.bands.stops.length / 2)][1] : c.realm.climate;
    const col = washCol(cl, 1, true);
    for (const [gx, gy] of glowPoints(c)) {
      const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, rad);
      g.addColorStop(0, '#fff6d8');
      g.addColorStop(0.35, col);
      g.addColorStop(1, col + '00');
      ctx.fillStyle = g;
      ctx.fillRect(gx - rad, gy - rad, rad * 2, rad * 2);
    }
    // …and a darker pooled rim just inside the border
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 0.18;
    ctx.filter = `blur(${(4 * res).toFixed(1)}px)`;
    ctx.lineWidth = 20 / k;
    ctx.stroke(c.path);
    ctx.filter = 'none';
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
    paintLand(wc, geo, [sc], view, res, w, h, () => 'wash', sc.path, true);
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
  const unfurled = state.drained && !!sc;
  drawPeaks(o, k, view.x, view.y, lk, w, h, {
    maxTier: Math.max(0, (lk < 2 ? 0 : lk < 5 ? 1 : lk < 9 ? 2 : 3) - (w < 768 && !unfurled ? 1 : 0)),
    mutedExcept: state.drained ? sel : undefined,
    unfurled,
    avoid: unfurled && sc && lk > 1.5 ? roadAvoid(sc, view) : undefined,
  });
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
