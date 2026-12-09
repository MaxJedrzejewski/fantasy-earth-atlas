// Map lettering on its own canvas: continents (Z0), oceans, and realm names with greedy collision.
import { app, lk, level, toScreen } from '../app';
import { project, BW } from '../geo';
import { OCEANS, CONTINENTS } from '../data/oceans';
import { C } from './palette';

export type Rect = [number, number, number, number];
export const obstacles: { landmarks: Rect[]; banners: Rect[] } = { landmarks: [], banners: [] };
export const labelIntro = { cont: 1, all: 1 };

const SHORT: Record<string, string> = { USA: 'United States' };

let cv: HTMLCanvasElement, ctx: CanvasRenderingContext2D;
const alpha = new Map<string, number>();
let lastKey = '';
const hasLS = 'letterSpacing' in CanvasRenderingContext2D.prototype;

export function initLabels(el: HTMLCanvasElement) {
  cv = el;
  ctx = cv.getContext('2d')!;
}

function spacedWidth(text: string, track: number) {
  return ctx.measureText(text).width + track * (text.length - 1);
}
function drawSpaced(text: string, x: number, y: number, track: number, mode: 'fill' | 'stroke') {
  if (hasLS) {
    (ctx as unknown as { letterSpacing: string }).letterSpacing = `${track}px`;
    // letterSpacing adds trailing space after the last glyph; centre manually
    const w = ctx.measureText(text).width - track;
    ctx.textAlign = 'left';
    if (mode === 'fill') ctx.fillText(text, x - w / 2, y); else ctx.strokeText(text, x - w / 2, y);
    (ctx as unknown as { letterSpacing: string }).letterSpacing = '0px';
    return;
  }
  const w = spacedWidth(text, track);
  let cx = x - w / 2;
  ctx.textAlign = 'left';
  for (const ch of text) {
    if (mode === 'fill') ctx.fillText(ch, cx, y); else ctx.strokeText(ch, cx, y);
    cx += ctx.measureText(ch).width + track;
  }
}

const hit = (a: Rect, b: Rect) => !(a[2] < b[0] || a[0] > b[2] || a[3] < b[1] || a[1] > b[3]);

export function drawLabels(dt: number) {
  const W = app.W, H = app.H, d = app.dpr;
  if (cv.width !== W * d || cv.height !== H * d) { cv.width = W * d; cv.height = H * d; cv.style.width = W + 'px'; cv.style.height = H + 'px'; }
  const k = lk();
  const L = level();
  const placed: Rect[] = [...obstacles.landmarks];
  const want = new Map<string, number>();
  type Item = () => void;
  const draws: Item[] = [];
  const worldW = BW * app.fit;
  const drained = app.scene.drained;

  // ---------- continents (Z0) ----------
  const cSize = Math.max(18, Math.min(44, (44 * worldW) / 2400));
  for (const c of CONTINENTS) {
    const id = 'c:' + c.name;
    const [x, y] = toScreen(project(c.lon, c.lat));
    const on = L === 0 && !drained && labelIntro.cont > 0;
    want.set(id, on ? 1 : 0);
    const a = alpha.get(id) ?? 0;
    if (a <= 0.01 && !on) continue;
    ctx.font = `${cSize}px "Marcellus SC"`;
    const track = cSize * (0.42 + 0.18 * (1 - labelIntro.cont));
    const w = spacedWidth(c.name, track);
    const r: Rect = [x - w / 2, y - cSize * 0.7, x + w / 2, y + cSize * 0.3];
    if (on) placed.push(r);
    draws.push(() => {
      ctx.globalAlpha = a * labelIntro.cont;
      ctx.font = `${cSize}px "Marcellus SC"`;
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(221,195,140,0.7)'; ctx.lineJoin = 'round';
      drawSpaced(c.name, x, y, track, 'stroke');
      ctx.fillStyle = C.ink600;
      drawSpaced(c.name, x, y, track, 'fill');
    });
  }

  // ---------- oceans ----------
  const oScale = Math.max(0.62, Math.min(1, worldW / 1700));
  for (const o of OCEANS) {
    const id = 'o:' + o.name;
    const minK = app.mobile ? (o.major ? o.minK : Math.max(1.5, o.minK) + 0.5) : o.minK;
    const [x, y] = toScreen(project(o.lon, o.lat));
    const size = 26 * o.size * oScale;
    const on = k >= minK && labelIntro.all > 0 && x > -200 && x < W + 200 && y > -50 && y < H + 50;
    want.set(id, on ? 1 : 0);
    const a = alpha.get(id) ?? 0;
    if (a <= 0.01 && !on) continue;
    ctx.font = `italic ${size}px "IM Fell English"`;
    const track = size * 0.22;
    const w = spacedWidth(o.name, track);
    if (on) placed.push([x - w / 2, y - size, x + w / 2, y + size * 0.9]);
    draws.push(() => {
      ctx.globalAlpha = a * 0.75 * labelIntro.all;
      ctx.fillStyle = C.ink500;
      ctx.font = `italic ${size}px "IM Fell English"`;
      drawSpaced(o.name, x, y, track, 'fill');
      const rs = Math.max(11, 13 * oScale * Math.min(1, o.size + 0.2));
      ctx.font = `italic ${rs}px "IM Fell English"`;
      ctx.globalAlpha = a * 0.6 * labelIntro.all;
      drawSpaced(o.real, x, y + rs * 1.35, rs * 0.08, 'fill');
    });
  }

  // ---------- realms ----------
  placed.push(...obstacles.banners);
  const base = Math.max(14, Math.min(30, 22 * Math.sqrt(k))) * (app.mobile ? 0.8 : 1) * Math.min(1, 0.6 + worldW / 3600);
  for (const c of app.geo.countries) {
    const id = 'r:' + c.iso3;
    const name = SHORT[c.iso3] ?? c.realm.name;
    const size = name.length > 18 ? base * 0.85 : base;
    const [x, y] = toScreen(c.label);
    let on = labelIntro.all > 0 && x > -100 && x < W + 100 && y > -30 && y < H + 30;
    let w = 0;
    if (on) {
      ctx.font = `${size}px "Marcellus SC"`;
      w = spacedWidth(name, size * 0.08);
      const bw = (c.main[2] - c.main[0]) * app.view.k;
      const bh = (c.main[3] - c.main[1]) * app.view.k;
      if (L === 0) on = w < bw * 0.85 && bh > size * 1.2;
      else if (L === 1) on = w < bw * 1.7 && bh > 3;
      else on = bw > 2 || c.iso3 === app.scene.selected;
    }
    let r: Rect = [x - w / 2 - 2, y - size * 0.62, x + w / 2 + 2, y + size * 0.3];
    if (on) {
      if (placed.some((p) => hit(p, r))) on = false;
      else placed.push(r);
    }
    want.set(id, on ? 1 : 0);
    const a = alpha.get(id) ?? 0;
    if (a <= 0.01 && !on) continue;
    const bare = drained && c.iso3 !== app.scene.selected;
    draws.push(() => {
      ctx.globalAlpha = a * labelIntro.all;
      ctx.font = `${size}px "Marcellus SC"`;
      ctx.lineJoin = 'round';
      ctx.lineWidth = bare ? 2.5 : 3;
      ctx.strokeStyle = bare ? C.parch200 : C.ink900;
      drawSpaced(name, x, y, size * 0.08, 'stroke');
      ctx.fillStyle = bare ? C.ink800 : C.labelGilt;
      drawSpaced(name, x, y, size * 0.08, 'fill');
    });
    void r;
  }

  // ---------- fades ----------
  let moving = false;
  const step = app.reduced ? 1 : dt / 0.25;
  for (const [id, t] of want) {
    const a = alpha.get(id) ?? 0;
    const n = a < t ? Math.min(t, a + step) : Math.max(t, a - step);
    if (n !== t) moving = true;
    alpha.set(id, n);
  }
  const key = `${app.view.k.toFixed(5)}|${app.view.x.toFixed(2)}|${app.view.y.toFixed(2)}|${drained}|${app.scene.selected}|${labelIntro.cont}|${labelIntro.all}|${obstacles.banners.length}|${W}x${H}`;
  if (!moving && key === lastKey) return;
  lastKey = key;

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, cv.width, cv.height);
  ctx.setTransform(d, 0, 0, d, 0, 0);
  ctx.textBaseline = 'alphabetic';
  // re-evaluate alphas after the step for the draws
  for (const f of draws) f();
  ctx.globalAlpha = 1;
}

export function invalidateLabels() { lastKey = ''; }
