// Procedural ridge glyphs: lit left face, shaded right face, ink on the left slope and ridge,
// hatching on the shade, optional snow cap. Rasterised into atlases at a few screen sizes.
import { C } from './palette';
import { canvas, rng } from './textures';
import type { GeoData } from '../geo';
import { latY } from '../geo';

const VARIANTS = 18;
const SIZES = [9, 12, 16, 22, 30, 40]; // glyph widths in CSS px

interface Atlas { size: number; cell: number; img: HTMLCanvasElement; muted: HTMLCanvasElement }
let atlases: Atlas[] = [];
let dprUsed = 0;
let glyphScale = 1;
export function setGlyphScale(s: number) { glyphScale = s; }

function drawGlyph(ctx: CanvasRenderingContext2D, v: number, snow: boolean, w: number) {
  const r = rng(1000 + v * 17);
  const h = (0.55 + r() * 0.4) * w;
  const ax = (r() - 0.5) * 0.3 * w;
  const shoulder = r() < 0.4;
  const L: [number, number] = [-w / 2, 0], R: [number, number] = [w / 2, 0], A: [number, number] = [ax, -h];
  const M: [number, number] = [-w / 2 + 0.35 * w + ax * 0.4, 0];
  const lw = Math.max(0.9, w / 14);
  // foot shadow
  ctx.fillStyle = 'rgba(138,90,43,0.4)';
  ctx.beginPath();
  ctx.ellipse(w * 0.06, 0.5, w * 0.58, w * 0.09, 0, 0, Math.PI * 2);
  ctx.fill();
  const peak = (A: [number, number], L: [number, number], R: [number, number], M: [number, number], main: boolean) => {
    const wl = (r() - 0.5) * w * 0.08, wr = (r() - 0.5) * w * 0.08;
    const midL: [number, number] = [(A[0] + L[0]) / 2 + wl, (A[1] + L[1]) / 2 + Math.abs(wl) * 0.5];
    const midR: [number, number] = [(A[0] + R[0]) / 2 + wr, (A[1] + R[1]) / 2];
    // lit face
    ctx.fillStyle = C.peakLit;
    ctx.beginPath();
    ctx.moveTo(...L); ctx.lineTo(...midL); ctx.lineTo(...A); ctx.lineTo(...M); ctx.closePath(); ctx.fill();
    // shade face
    ctx.fillStyle = C.peakShade;
    ctx.beginPath();
    ctx.moveTo(...A); ctx.lineTo(...midR); ctx.lineTo(...R); ctx.lineTo(...M); ctx.closePath(); ctx.fill();
    // snow
    if (snow) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(...L); ctx.lineTo(...midL); ctx.lineTo(...A); ctx.lineTo(...midR); ctx.lineTo(...R); ctx.closePath();
      ctx.clip();
      const sy = A[1] + (0 - A[1]) * 0.3;
      ctx.fillStyle = C.peakSnow;
      ctx.beginPath();
      ctx.moveTo(-w, A[1] - 2);
      ctx.lineTo(w, A[1] - 2);
      const n = 6;
      for (let i = n; i >= 0; i--) {
        const x = L[0] + (R[0] - L[0]) * (i / n);
        ctx.lineTo(x, sy + (i % 2 ? -1 : 1) * w * 0.05 + (r() - 0.5) * w * 0.04);
      }
      ctx.closePath();
      ctx.fill();
      // snow on shade side is greyer
      ctx.fillStyle = 'rgba(138,90,43,0.28)';
      ctx.beginPath();
      ctx.moveTo(...A); ctx.lineTo(...midR); ctx.lineTo(...R); ctx.lineTo(...M); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    // hatching on the shade face, parallel to the right slope
    ctx.strokeStyle = 'rgba(74,46,20,0.55)';
    ctx.lineWidth = lw * 0.6;
    const hs = 2 + Math.floor(r() * 2);
    for (let i = 1; i <= hs; i++) {
      const t = i / (hs + 1);
      const sx = A[0] + (M[0] - A[0]) * (0.35 + t * 0.5), syy = A[1] + (M[1] - A[1]) * (0.35 + t * 0.5);
      const dx = (R[0] - A[0]) * 0.22, dy = (R[1] - A[1]) * 0.22;
      ctx.beginPath(); ctx.moveTo(sx + dx * 0.25, syy + dy * 0.25); ctx.lineTo(sx + dx, syy + dy); ctx.stroke();
    }
    // ink: left slope + ridge
    ctx.strokeStyle = C.peakInk;
    ctx.lineWidth = main ? lw : lw * 0.85;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(...L); ctx.lineTo(...midL); ctx.lineTo(...A); ctx.lineTo(...M);
    ctx.stroke();
  };
  if (shoulder) {
    const sw = w * 0.62, sh = h * 0.62, sx = w * 0.3;
    peak([sx + ax * 0.3, -sh], [sx - sw / 2, 0], [sx + sw / 2, 0], [sx - sw / 2 + 0.35 * sw, 0], false);
  }
  peak(A, L, R, M, true);
}

function mute(src: HTMLCanvasElement) {
  const c = canvas(src.width, src.height);
  const ctx = c.getContext('2d')!;
  ctx.drawImage(src, 0, 0);
  const d = ctx.getImageData(0, 0, c.width, c.height);
  for (let i = 0; i < d.data.length; i += 4) {
    const l = d.data[i] * 0.3 + d.data[i + 1] * 0.59 + d.data[i + 2] * 0.11;
    for (let k = 0; k < 3; k++) d.data[i + k] = l + (d.data[i + k] - l) * 0.35;
  }
  ctx.putImageData(d, 0, 0);
  return c;
}

export function buildAtlases(dpr: number) {
  if (dprUsed === dpr && atlases.length) return;
  dprUsed = dpr;
  atlases = SIZES.map((size) => {
    const cell = Math.ceil(size * 1.5);
    const img = canvas(cell * VARIANTS * dpr, cell * 2 * dpr);
    const ctx = img.getContext('2d')!;
    ctx.scale(dpr, dpr);
    for (let s = 0; s < 2; s++) for (let v = 0; v < VARIANTS; v++) {
      ctx.save();
      ctx.translate(v * cell + cell / 2, s * cell + cell * 0.82);
      drawGlyph(ctx, v, s === 1, size);
      ctx.restore();
    }
    return { size, cell, img, muted: mute(img) };
  });
}

/**
 * One glyph. (x, y) is the ridge anchor in base units; (ox, oy) is the glyph's offset from it in glyph widths, so a
 * ridge row keeps its shape at every zoom instead of spreading into a polka-dot grid. lead = the first glyph of a row.
 */
export interface Peak { x: number; y: number; ox: number; oy: number; v: number; s: number; snow: boolean; tier: number; iso3: string | null; lead: boolean }
export let peaks: Peak[] = [];

const SNOWY = /Himalaya|Karakoram|Alps|Andes|Alaska|Caucasus|Pamir|Hindu Kush|Kunlun|Tian|Elias|Coast Mountains|Rocky/i;

/**
 * Hierarchical Poisson-disc sampling of ridge anchors across all ranges at once (overlapping range polygons do not
 * double the density). Spacing is jittered ±35% and anchors are biased toward each range's medial axis, so peaks
 * gather along the spine of a range rather than filling its outline. Each anchor grows a short ridge row of 2–4
 * glyphs laid along the range (perpendicular to the nearest edge). Points must sit on land and inside a realm.
 */
const SPACING = [8.5, 5, 3.1, 2.1]; // base units per tier
const MAX_RANK = [3, 4, 9, 9]; // world view shows only the great ranges
/** rough glyph width in base units at the zoom each tier first appears, to keep a row's glyphs inside its range */
const GLYPH_BASE = [11, 10, 5, 3.5];

type Ring = [number, number][];
/** distance from p to the nearest edge of the rings, and the unit vector toward that edge */
function edge(rings: Ring[], x: number, y: number): [number, number, number] {
  let best = Infinity, nx = 0, ny = 1;
  for (const ring of rings) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [ax, ay] = ring[j], [bx, by] = ring[i];
      const dx = bx - ax, dy = by - ay;
      const l2 = dx * dx + dy * dy || 1e-9;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2));
      const qx = ax + t * dx - x, qy = ay + t * dy - y;
      const d = qx * qx + qy * qy;
      if (d < best) { best = d; nx = qx; ny = qy; }
    }
  }
  const d = Math.sqrt(best);
  return [d, nx / (d || 1), ny / (d || 1)];
}
const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function placePeaks(geo: GeoData) {
  const ctx = canvas(2, 2).getContext('2d')!;
  const r = rng(99);
  const anchors: { x: number; y: number }[] = [];
  const pts: Peak[] = [];
  const y55 = latY(55);
  const cell = SPACING[0];
  const hash = new Map<number, number[]>();
  const key = (gx: number, gy: number) => gy * 4096 + gx;
  const free = (x: number, y: number, d: number) => {
    const gx = Math.floor(x / cell), gy = Math.floor(y / cell), n = Math.ceil(d / cell);
    for (let yy = gy - n; yy <= gy + n; yy++) for (let xx = gx - n; xx <= gx + n; xx++) {
      for (const i of hash.get(key(xx, yy)) ?? []) if ((anchors[i].x - x) ** 2 + (anchors[i].y - y) ** 2 < d * d) return false;
    }
    return true;
  };
  const owner = (x: number, y: number) => {
    for (const c of geo.countries) {
      if (x < c.bbox[0] || x > c.bbox[2] || y < c.bbox[1] || y > c.bbox[3]) continue;
      if (ctx.isPointInPath(c.path, x, y)) return c.iso3;
    }
    return null;
  };
  const ranges = geo.ranges.filter((g) => g.bbox[2] - g.bbox[0] < 1500); // antimeridian-wrapped artefacts
  // deepest interior point of each range (its half-width), from a coarse grid
  const depth = ranges.map((range) => {
    const [x0, y0, x1, y1] = range.bbox;
    const st = Math.max(0.4, Math.min(x1 - x0, y1 - y0) / 14);
    let m = 0.5;
    for (let y = y0; y <= y1; y += st) for (let x = x0; x <= x1; x += st) {
      if (ctx.isPointInPath(range.path, x, y)) m = Math.max(m, edge(range.poly, x, y)[0]);
    }
    return m;
  });
  const narrow = depth.map((m) => 0.55 + 0.45 * smooth(1, 4, m));
  SPACING.forEach((d, tier) => {
    ranges.forEach((range, ri) => {
      if (range.rank > MAX_RANK[tier]) return;
      const [x0, y0, x1, y1] = range.bbox;
      const snowy = SNOWY.test(range.name);
      const tries = Math.ceil(((x1 - x0) * (y1 - y0)) / (d * d)) * 4;
      for (let t = 0; t < tries; t++) {
        const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0);
        if (!ctx.isPointInPath(range.path, x, y)) continue;
        const [ed, ex, ey] = edge(range.poly, x, y);
        // medial-axis bias: the spine of a range keeps its peaks, the outer skirt mostly does not
        const spine = smooth(0.08, 0.6, ed / Math.min(depth[ri], 4)); // wide ranges: full density past ~0.4° in
        if (r() > (tier === 0 ? 0.5 + 0.5 * spine : 0.15 + 0.85 * spine)) continue;
        // narrow ranges (the Apennines, the Pindus) pack their anchors tighter: a dense spine, not a scatter
        if (!free(x, y, d * narrow[ri] * (0.65 + r() * 0.7))) continue;
        const iso3 = owner(x, y);
        if (!iso3) continue;
        const ai = anchors.length;
        anchors.push({ x, y });
        const k = key(Math.floor(x / cell), Math.floor(y / cell));
        const b = hash.get(k);
        if (b) b.push(ai); else hash.set(k, [ai]);
        const snow = () => (snowy && r() < 0.75) || y < y55;
        pts.push({ x, y, ox: 0, oy: 0, v: Math.floor(r() * VARIANTS), s: 1.02 + r() * 0.22, snow: snow(), tier, iso3, lead: true });
        // the ridge row runs along the range: perpendicular to the way out to the nearest edge
        const turn = (r() - 0.5) * 0.8; // ±23°, so neighbouring rows are not parallel hatching
        let tx = -ey * Math.cos(turn) - ex * Math.sin(turn), ty = ex * Math.cos(turn) - ey * Math.sin(turn);
        if (tx < 0) { tx = -tx; ty = -ty; }
        // upright glyphs stacked steeply read as pine trees: keep rows within ~40° of horizontal
        if (Math.abs(ty) > 0.64) { ty = Math.sign(ty) * 0.64; tx = 0.77; }
        const n = 1 + Math.floor(r() * 2) + (spine > 0.5 ? 1 : 0) + (spine > 0.85 ? 1 : 0);
        const gb = GLYPH_BASE[tier];
        for (let m = 1; m <= n; m++) {
          const side = m % 2 ? 1 : -1, step = Math.ceil(m / 2);
          const along = side * step * (0.46 + r() * 0.14);
          const across = (r() - 0.5) * 0.24;
          const ox = tx * along - ty * across, oy = (ty * along + tx * across) * 0.7 + (r() - 0.5) * 0.08;
          const mx = x + ox * gb, my = y + oy * gb;
          if (!ctx.isPointInPath(range.path, mx, my) || owner(mx, my) !== iso3) continue;
          pts.push({ x, y, ox, oy, v: Math.floor(r() * VARIANTS), s: 0.72 + r() * 0.22, snow: snow(), tier, iso3, lead: false });
        }
      }
    });
  });
  // back to front: rows overlap downward
  const sy = (p: Peak) => p.y + p.oy * GLYPH_BASE[p.tier];
  pts.sort((a, b) => sy(a) - sy(b));
  peaks = pts;
}

/** Screen-space things peaks must keep clear of (Unfurled: city dots, the capital castle and banner, the roads). */
export interface PeakAvoid { pts: [number, number][]; rects: number[][]; lines: [number, number][][] }
function blocked(av: PeakAvoid, x: number, y: number, gw: number) {
  const CLEAR = Math.min(22, gw * 1.25); // 22px at desktop size, tighter for the small mobile glyphs
  const pad = gw > 15 ? 8 : 3;
  const road = gw * 0.4 + 2; // roads are drawn above the peaks: a glyph may touch one, never straddle it
  for (const [px, py] of av.pts) if ((px - x) ** 2 + (py - y) ** 2 < CLEAR * CLEAR) return true;
  for (const [a, b, c, d] of av.rects) if (x > a - pad && x < c + pad && y > b - pad && y < d + pad) return true;
  for (const line of av.lines) {
    for (let i = 1; i < line.length; i++) {
      const [ax, ay] = line[i - 1], [bx, by] = line[i];
      const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1e-9;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2));
      if ((ax + t * dx - x) ** 2 + (ay + t * dy - y) ** 2 < road * road) return true;
    }
  }
  return false;
}

let layer: HTMLCanvasElement | null = null;

/** Draw peaks. ctx must be in CSS-px screen space (already scaled by dpr). */
export function drawPeaks(
  ctx: CanvasRenderingContext2D, scale: number, tx: number, ty: number, lk: number, W: number, H: number,
  opts: { maxTier: number; mutedExcept?: string | null; only?: string; unfurled?: boolean; avoid?: PeakAvoid },
) {
  // 11px ridges at world view, growing with zoom to a cap (18px Unfurled, 22px otherwise): past that, zooming in
  // spreads the rows apart and reveals finer tiers instead of inflating every pyramid
  const grow = 1 + 0.4 * Math.min(1, Math.max(0, (lk - 2) / 3));
  const w = Math.min(opts.unfurled ? 18 : 22, 11 * glyphScale * Math.min(1.6, Math.max(1, lk ** 0.38)) * grow);
  // Finer tiers only while their ridge rows still sit apart on screen (≥1.5 glyphs; 1.2 Unfurled, where the realm
  // is framed tight, and 0.9 for the small mobile glyphs), so zooming in reveals ridges instead of a carpet. Tiers 0–1 keep the world-view look.
  const f = opts.unfurled ? (W < 768 ? 0.9 : 1.2) : 1.5;
  let maxTier = opts.maxTier;
  while (maxTier > 1 && SPACING[maxTier] * scale < w * f) maxTier--;
  // a row's followers only once its anchors are far enough apart for the row to read (never at world view)
  const rows = SPACING.map((d) => lk >= 1.6 && d * scale >= w * Math.min(1.2, f));
  let atlas = atlases[atlases.length - 1];
  for (const a of atlases) if (a.size >= w * 0.92) { atlas = a; break; }
  const dpr = dprUsed;
  const cell = atlas.cell;
  // Unfurled: the realm's own peaks go on a separate layer composited at 75% so the wash shows through
  const sel = opts.unfurled && opts.mutedExcept ? opts.mutedExcept : null;
  let lc: CanvasRenderingContext2D | null = null;
  if (sel) {
    const cw = ctx.canvas.width, ch = ctx.canvas.height;
    if (!layer || layer.width !== cw || layer.height !== ch) layer = canvas(cw, ch);
    lc = layer.getContext('2d')!;
    lc.setTransform(1, 0, 0, 1, 0, 0);
    lc.clearRect(0, 0, cw, ch);
    lc.setTransform(ctx.getTransform());
  }
  for (const p of peaks) {
    if (p.tier > maxTier || (!p.lead && !rows[p.tier])) continue;
    if (opts.only && p.iso3 !== opts.only) continue;
    if (sel && p.tier === maxTier && maxTier > 0 && p.iso3 !== sel) continue; // drained neighbours: one tier sparser
    const gw = w * p.s;
    const sx = p.x * scale + tx + p.ox * w, sy = p.y * scale + ty + p.oy * w;
    if (sx < -gw || sx > W + gw || sy < -gw * 0.2 || sy > H + gw) continue;
    if (opts.avoid && blocked(opts.avoid, sx, sy - gw * 0.35, gw)) continue;
    const k = gw / atlas.size;
    const own = p.iso3 === opts.mutedExcept;
    const src = opts.mutedExcept !== undefined && !own ? atlas.muted : atlas.img;
    (lc && own ? lc : ctx).drawImage(
      src, p.v * cell * dpr, (p.snow ? cell : 0) * dpr, cell * dpr, cell * dpr,
      sx - (cell / 2) * k, sy - cell * 0.82 * k, cell * k, cell * k,
    );
  }
  if (lc && layer) {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 0.75;
    ctx.drawImage(layer, 0, 0);
    ctx.restore();
  }
}
