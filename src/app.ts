// Shared app state + the map compositor (d3-zoom, layer caches, per-frame drawing, hit-testing).
import { select } from 'd3-selection';
import { zoom as d3zoom, zoomIdentity, type ZoomBehavior } from 'd3-zoom';
import { geoContains } from 'd3-geo';
import { BW, BH, projection, type GeoData, type Country } from './geo';
import { renderLayers, type Layers, type SceneState, type View } from './render/scene';
import { buildAtlases, setGlyphScale } from './render/mountains';
import { canvas } from './render/textures';
import { C, WASH } from './render/palette';
import { drawRoads } from './render/roads';

export interface Blob { cx: number; cy: number; r: number; t: number; seed: number }

export const app = {
  geo: null as unknown as GeoData,
  W: 0, H: 0, dpr: 1, fit: 1,
  mobile: false,
  reduced: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  view: { k: 1, x: 0, y: 0 } as View,
  scene: { selected: null, drained: false } as SceneState,
  hover: null as string | null,
  locked: false,
  base: null as Layers | null,
  main: null as Layers | null,
  old: null as { img: HTMLCanvasElement; view: View } | null,
  oldAlpha: 0,
  blob: null as Blob | null,
  wet: 0,
  gild: 0,
  intro: null as null | { soak: { cx: number; cy: number; r: number }[] | null; peaks: number },
  dirty: true,
  hooks: [] as ((dt: number, now: number) => void)[],
  stage: null as unknown as HTMLElement,
  zoom: null as unknown as ZoomBehavior<HTMLElement, unknown>,
};

/** logical zoom: 1 = whole world fits */
export const lk = () => app.view.k / app.fit;
export const toScreen = (p: [number, number]): [number, number] => [p[0] * app.view.k + app.view.x, p[1] * app.view.k + app.view.y];
export const toBase = (x: number, y: number): [number, number] => [(x - app.view.x) / app.view.k, (y - app.view.y) / app.view.k];
/** zoom level thresholds (mobile shifted by +0.5) */
export const level = (k = lk()) => { const s = app.mobile ? 0.5 : 0; return k < 2 + s ? 0 : k < 5 + s ? 1 : 2; };

let main: HTMLCanvasElement, ctx: CanvasRenderingContext2D;
let tmp: HTMLCanvasElement;
let programmatic = false;
let crispTimer = 0;

export function initStage(stage: HTMLElement, geo: GeoData) {
  app.geo = geo;
  app.stage = stage;
  main = stage.querySelector<HTMLCanvasElement>('#map')!;
  ctx = main.getContext('2d')!;
  measure();
  app.zoom = d3zoom<HTMLElement, unknown>()
    .scaleExtent([app.fit, app.fit * 22])
    .filter((e: Event & { button?: number; ctrlKey?: boolean; type: string }) => !app.locked && (!e.ctrlKey || e.type === 'wheel') && !e.button)
    .on('zoom', (e) => {
      const t = e.transform;
      app.view = { k: t.k, x: t.x, y: t.y };
      app.dirty = true;
      if (!programmatic) {
        clearTimeout(crispTimer);
        crispTimer = window.setTimeout(renderCrisp, 120);
      }
    });
  applyExtents();
  select(stage).call(app.zoom).on('dblclick.zoom', null);
  window.addEventListener('resize', () => {
    const c = toBase(app.W / 2, app.H / 2);
    const k0 = lk();
    measure();
    applyExtents();
    setView(viewAt(c, k0));
    renderAll();
  });
}

function measure() {
  app.W = window.innerWidth;
  app.H = window.innerHeight;
  app.dpr = Math.min(2, window.devicePixelRatio || 1);
  app.mobile = app.W < 768;
  app.fit = Math.min(app.W / BW, app.H / BH);
  main.width = app.W * app.dpr; main.height = app.H * app.dpr;
  main.style.width = app.W + 'px'; main.style.height = app.H + 'px';
  tmp = canvas(app.W * app.dpr, app.H * app.dpr);
  buildAtlases(app.dpr);
  setGlyphScale(Math.min(1, Math.max(0.6, Math.sqrt((BW * app.fit) / 1440))) * (app.mobile ? 0.85 : 1));
}

/** max logical zoom (tiny realms are framed up to this) */
export const MAX_K = 40;
let wide = false;
const extentX = () => (wide ? BW * 0.4 : 0);
function applyExtents() {
  const pad = BH * 0.16;
  app.zoom.scaleExtent([app.fit, app.fit * MAX_K]).translateExtent([[-extentX(), -pad], [BW + extentX(), BH + pad]]).extent([[0, 0], [app.W, app.H]]);
}
/** While a realm is open the camera may sit past the map edge (Russia next to the lore page). */
export function setWideExtent(on: boolean) {
  if (wide === on) return;
  wide = on;
  applyExtents();
}

/** Build a view that centres base point c at logical zoom k (in the given screen box). */
export function viewAt(c: [number, number], k: number, box = { x: 0, y: 0, w: app.W, h: app.H }): View {
  const s = k * app.fit;
  return { k: s, x: box.x + box.w / 2 - c[0] * s, y: box.y + box.h / 2 - c[1] * s };
}

export function setView(v: View, prog = true) {
  programmatic = prog;
  select(app.stage).call(app.zoom.transform, zoomIdentity.translate(v.x, v.y).scale(v.k));
  programmatic = false;
}
/** the actual (constrained) view d3-zoom would settle on */
export function constrain(v: View): View {
  const t = app.zoom.constrain()(zoomIdentity.translate(v.x, v.y).scale(v.k), [[0, 0], [app.W, app.H]], [[-extentX(), -BH * 0.16], [BW + extentX(), BH * 1.16]]);
  return { k: t.k, x: t.x, y: t.y };
}

export function worldLayers(scene: SceneState) {
  const s = Math.min(1.6, (Math.max(app.W, app.H * 2) * app.dpr * 1.1) / BW);
  return renderLayers(app.geo, BW * s, BH * s, 1, { k: s, x: 0, y: 0 }, scene, app.fit, 1);
}
export function viewLayers(view: View, scene: SceneState) {
  return renderLayers(app.geo, app.W, app.H, app.dpr, view, scene, app.fit);
}
export function renderCrisp() {
  if (app.locked) return;
  app.main = viewLayers(app.view, app.scene);
  app.dirty = true;
}
export function renderAll() {
  app.base = worldLayers(app.scene);
  app.main = viewLayers(app.view, app.scene);
  app.dirty = true;
}
export function snapshot() {
  const c = canvas(main.width, main.height);
  c.getContext('2d')!.drawImage(main, 0, 0);
  return { img: c, view: { ...app.view } };
}

// ---------------- compositing ----------------
function blobPath(b: Blob) {
  const p = new Path2D();
  const n = app.mobile ? 32 : 64;
  for (let i = 0; i <= n; i++) {
    const th = (i / n) * Math.PI * 2;
    const noise = Math.sin(3 * th + b.seed + b.t * 1.3) * 0.5 + Math.sin(5 * th + b.seed * 2.1 - b.t * 0.9) * 0.3 + Math.sin(9 * th + b.seed * 0.7 + b.t * 2.1) * 0.2;
    const r = b.r * (1 + 0.18 * noise);
    const x = b.cx + Math.cos(th) * r, y = b.cy + Math.sin(th) * r;
    if (i) p.lineTo(x, y); else p.moveTo(x, y);
  }
  p.closePath();
  return p;
}

function rel(L: { view: View }) {
  const r = app.view.k / L.view.k;
  return { r, dx: app.view.x - L.view.x * r, dy: app.view.y - L.view.y * r };
}
function drawImg(c: CanvasRenderingContext2D, img: HTMLCanvasElement, L: { view: View; w: number; h: number }) {
  const { r, dx, dy } = rel(L);
  const d = app.dpr;
  c.drawImage(img, dx * d, dy * d, L.w * r * d, L.h * r * d);
}
const setBase = (c: CanvasRenderingContext2D) => c.setTransform(app.dpr * app.view.k, 0, 0, app.dpr * app.view.k, app.dpr * app.view.x, app.dpr * app.view.y);

function drawLayers(c: CanvasRenderingContext2D, L: Layers, bp: Path2D | null, part: 'under' | 'over' | 'all' = 'all') {
  if (part !== 'over') {
    drawImg(c, L.under, L);
    if (L.wash) {
      if (bp) { c.save(); setBase(c); c.clip(bp); c.setTransform(1, 0, 0, 1, 0, 0); drawImg(c, L.wash, L); c.restore(); }
      else drawImg(c, L.wash, L);
    }
  }
  if (part !== 'under') drawImg(c, L.over, L);
}

const sameView = (a: View, b: View) => Math.abs(a.k - b.k) < 1e-9 && Math.abs(a.x - b.x) < 0.01 && Math.abs(a.y - b.y) < 0.01;

export function composite() {
  const c = ctx;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, main.width, main.height);
  const bp = app.blob ? blobPath(app.blob) : null;
  const exact = app.main && sameView(app.main.view, app.view);
  if (app.intro) {
    // intro: under masked by continent soak blobs, over revealed top to bottom
    const t = tmp.getContext('2d')!;
    t.setTransform(1, 0, 0, 1, 0, 0);
    t.clearRect(0, 0, tmp.width, tmp.height);
    if (app.main) drawLayers(t, app.main, null, 'under');
    if (app.intro.soak) {
      t.globalCompositeOperation = 'destination-in';
      setBase(t);
      t.beginPath();
      for (const s of app.intro.soak) if (s.r > 0) { t.moveTo(s.cx + s.r, s.cy); t.arc(s.cx, s.cy, s.r, 0, Math.PI * 2); }
      t.fillStyle = '#000';
      t.fill();
      t.globalCompositeOperation = 'source-over';
      t.setTransform(1, 0, 0, 1, 0, 0);
    }
    c.drawImage(tmp, 0, 0);
    if (app.intro.peaks > 0 && app.main) {
      t.clearRect(0, 0, tmp.width, tmp.height);
      drawLayers(t, app.main, null, 'over');
      const p = app.intro.peaks;
      if (p < 1) {
        t.globalCompositeOperation = 'destination-in';
        const g = t.createLinearGradient(0, 0, 0, tmp.height);
        const e = p * 1.2;
        g.addColorStop(Math.max(0, Math.min(1, e - 0.2)), '#000');
        g.addColorStop(Math.max(0, Math.min(1, e)), 'rgba(0,0,0,0)');
        t.fillStyle = g;
        t.fillRect(0, 0, tmp.width, tmp.height);
        t.globalCompositeOperation = 'source-over';
      }
      c.drawImage(tmp, 0, 0);
    }
    return;
  }
  if (!exact && app.base) drawLayers(c, app.base, bp);
  if (app.main) drawLayers(c, app.main, bp);
  // wet edge riding on the blob boundary
  const sel = app.scene.selected ? app.geo.byIso.get(app.scene.selected) : undefined;
  if (bp && sel && app.wet > 0) {
    c.save();
    setBase(c);
    c.clip(sel.path);
    c.strokeStyle = C.washEdge;
    c.lineJoin = 'round';
    for (const [px, a] of [[9, 0.1], [6, 0.14], [3, 0.2]] as const) {
      c.globalAlpha = a * app.wet;
      c.lineWidth = px / app.view.k;
      c.stroke(bp);
    }
    c.restore();
  }
  if (app.old && app.oldAlpha > 0) {
    c.globalAlpha = app.oldAlpha;
    drawImg(c, app.old.img, { view: app.old.view, w: app.W, h: app.H });
    c.globalAlpha = 1;
  }
  if (sel && app.gild > 0) drawGilt(c, sel);
  if (sel) drawRoads(c, sel);
  const hv = app.hover && app.hover !== app.scene.selected ? app.geo.byIso.get(app.hover) : undefined;
  if (hv && !app.locked) {
    c.save();
    setBase(c);
    c.clip(hv.path);
    c.globalCompositeOperation = 'soft-light';
    c.globalAlpha = 0.6;
    c.fillStyle = app.scene.drained ? C.parch100 : WASH[hv.realm.climate][1];
    c.fill(hv.path);
    c.restore();
    c.save();
    setBase(c);
    c.globalAlpha = 0.9;
    c.strokeStyle = C.gilt300;
    c.lineWidth = 1.4 / app.view.k;
    c.stroke(hv.path);
    c.restore();
  }
}

const perim = new Map<string, number>();
export function setPerimeter(iso: string, len: number) { perim.set(iso, len); }
function drawGilt(c: CanvasRenderingContext2D, sel: Country) {
  c.save();
  setBase(c);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  const k = app.view.k;
  const L = perim.get(sel.iso3) ?? 4000;
  if (app.gild < 1) { c.setLineDash([L, L]); c.lineDashOffset = L * (1 - app.gild); }
  c.strokeStyle = C.gilt500;
  c.globalAlpha = 0.3;
  c.lineWidth = 5 / k;
  c.stroke(sel.path);
  c.globalAlpha = 1;
  c.strokeStyle = C.gilt300;
  c.lineWidth = 1.5 / k;
  c.stroke(sel.path);
  c.restore();
}

// ---------------- hit-testing ----------------
const hitCtx = canvas(2, 2).getContext('2d')!;
export function hitTest(sx: number, sy: number): string | null {
  const [bx, by] = toBase(sx, sy);
  const geo = app.geo;
  if (lk() >= 2) {
    let best: string | null = null, bd = 14 * 14;
    for (const c of geo.countries) {
      if (!c.capital) continue;
      const sw = (c.bbox[2] - c.bbox[0]) * app.view.k;
      if (sw > 10) continue;
      const [cx, cy] = toScreen(c.capital.p);
      const d = (cx - sx) ** 2 + (cy - sy) ** 2;
      if (d < bd) { bd = d; best = c.iso3; }
    }
    if (best) return best;
  }
  for (let i = geo.countries.length - 1; i >= 0; i--) {
    const c = geo.countries[i];
    if (bx < c.bbox[0] || bx > c.bbox[2] || by < c.bbox[1] || by > c.bbox[3]) continue;
    if (hitCtx.isPointInPath(c.path, bx, by)) return c.iso3;
  }
  // spherical fallback (robust to ring-winding quirks in a few dissolved shapes)
  const ll = projection.invert!([bx, by]);
  if (!ll) return null;
  for (let i = geo.countries.length - 1; i >= 0; i--) {
    const c = geo.countries[i];
    if (bx < c.bbox[0] || bx > c.bbox[2] || by < c.bbox[1] || by > c.bbox[3]) continue;
    if (geoContains(c.feature, ll)) return c.iso3;
  }
  return null;
}

// ---------------- loop ----------------
let last = performance.now();
export function startLoop() {
  const tick = (now: number) => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (app.dirty) { composite(); app.dirty = false; }
    for (const h of app.hooks) h(dt, now);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
