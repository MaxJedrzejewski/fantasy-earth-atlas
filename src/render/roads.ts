// Gold roads (the Unfurled signature): gentle curves from the capital to the realm's 2–4 largest other cities,
// gilt dots with an ink ring and small-caps city names. Drawn on the map canvas in screen space.
import { app, toScreen } from '../app';
import type { Country } from '../geo';
import { C } from './palette';
import type { Rect } from './labels';

export interface Road { name: string; p: [number, number]; ctrl: [number, number] }
export const roads = { list: [] as Road[], p: 0 };

const FONT = '12px "Marcellus SC"';

/** Pick 2–4 cities that sit inside the framed view and are not crowding the capital or each other. */
export function planRoads(c: Country, view: { k: number; x: number; y: number }) {
  roads.list = [];
  roads.p = 0;
  if (!c.capital) return;
  const cap = c.capital.p;
  const scr = (p: [number, number]) => [p[0] * view.k + view.x, p[1] * view.k + view.y];
  const [cx, cy] = scr(cap);
  const picked: [number, number][] = [[cx, cy]];
  const page = app.W < 768 ? 0 : app.W < 1024 ? 400 : 460;
  const maxY = app.W < 768 ? app.H * 0.46 : app.H - 30;
  const cand = app.geo.cities.filter((x) => x.iso3 === c.iso3).sort((a, b) => b.pop - a.pop);
  // the capital's banner + castle: keep city names out from under it
  const hw = c.capital.name.length * 7 + 44;
  const banner = [cx - hw, cy - 62, cx + hw, cy + 14];
  let side = 1;
  for (const city of cand) {
    if (roads.list.length >= 4) break;
    const [sx, sy] = scr(city.p);
    if (sx < 30 || sx > app.W - page - 30 || sy < 40 || sy > maxY) continue;
    if (picked.some(([px, py]) => Math.hypot(px - sx, py - sy) < 46)) continue;
    const lab = [sx - 6, sy - 10, sx + 14 + city.name.length * 8.4, sy + 8];
    if (!(lab[2] < banner[0] || lab[0] > banner[2] || lab[3] < banner[1] || lab[1] > banner[3])) continue;
    if (lab[2] > app.W - page - 8) continue;
    picked.push([sx, sy]);
    const mx = (cap[0] + city.p[0]) / 2, my = (cap[1] + city.p[1]) / 2;
    const dx = city.p[0] - cap[0], dy = city.p[1] - cap[1];
    const bend = 0.16 * side;
    side = -side;
    roads.list.push({ name: city.name, p: city.p, ctrl: [mx - dy * bend, my + dx * bend] });
  }
}

/** Screen-space obstacles for the mountain layer in a given view: city dots and names, castle + banner, road curves. */
export function roadAvoid(c: Country, view: { k: number; x: number; y: number }) {
  const scr = (p: number[]): [number, number] => [p[0] * view.k + view.x, p[1] * view.k + view.y];
  const out = { pts: [] as [number, number][], rects: [] as number[][], lines: [] as [number, number][][] };
  if (!c.capital) return out;
  const [cx, cy] = scr(c.capital.p);
  const hw = c.capital.name.length * 7 + 44;
  out.pts.push([cx, cy]);
  out.rects.push([cx - hw, cy - 62, cx + hw, cy + 14]);
  for (const r of roads.list) {
    const b = scr(r.p), cc = scr(r.ctrl);
    out.pts.push(b);
    out.rects.push([b[0] - 4, b[1] - 10, b[0] + 12 + r.name.length * 8.4, b[1] + 8]);
    const line: [number, number][] = [];
    for (let i = 0; i <= 16; i++) line.push(bez([cx, cy], cc, b, i / 16));
    out.lines.push(line);
  }
  return out;
}

export function clearRoads() { roads.list = []; roads.p = 0; }

/** screen rects of the city labels, so realm names keep clear of them */
export function cityRects(): Rect[] {
  if (!roads.list.length || roads.p <= 0) return [];
  const out: Rect[] = [];
  for (const r of roads.list) {
    const [x, y] = toScreen(r.p);
    const w = r.name.length * 8.4;
    out.push([x + 6, y - 10, x + 10 + w, y + 6]);
  }
  return out;
}

function bez(a: number[], c: number[], b: number[], t: number): [number, number] {
  const u = 1 - t;
  return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]];
}

export function drawRoads(ctx: CanvasRenderingContext2D, c: Country) {
  if (!c.capital || !roads.list.length || roads.p <= 0) return;
  const d = app.dpr;
  ctx.save();
  ctx.setTransform(d, 0, 0, d, 0, 0);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const a = toScreen(c.capital.p);
  for (const r of roads.list) {
    const cc = toScreen(r.ctrl), b = toScreen(r.p);
    const n = 28;
    const path = new Path2D();
    path.moveTo(a[0], a[1]);
    for (let i = 1; i <= n; i++) { const q = bez(a, cc, b, (i / n) * roads.p); path.lineTo(q[0], q[1]); }
    ctx.strokeStyle = C.ink900; ctx.lineWidth = 4.6; ctx.globalAlpha = 0.35; ctx.stroke(path);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = C.gilt700; ctx.lineWidth = 3; ctx.stroke(path);
    ctx.strokeStyle = C.gilt300; ctx.lineWidth = 1.8; ctx.stroke(path);
  }
  // city dots + names arrive once their road reaches them
  const t = Math.max(0, (roads.p - 0.85) / 0.15);
  if (t > 0) {
    ctx.globalAlpha = t;
    ctx.font = FONT;
    (ctx as unknown as { letterSpacing: string }).letterSpacing = '0.72px';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    for (const r of roads.list) {
      const [x, y] = toScreen(r.p);
      ctx.beginPath(); ctx.arc(x, y, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = C.gilt300; ctx.fill();
      ctx.lineWidth = 1.2; ctx.strokeStyle = C.ink900; ctx.stroke();
      ctx.lineWidth = 2.5; ctx.strokeStyle = C.ink900;
      ctx.strokeText(r.name, x + 8, y - 1);
      ctx.fillStyle = C.labelGilt;
      ctx.fillText(r.name, x + 8, y - 1);
    }
    (ctx as unknown as { letterSpacing: string }).letterSpacing = '0px';
  }
  ctx.restore();
}
