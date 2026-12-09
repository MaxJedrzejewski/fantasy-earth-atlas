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

export interface Peak { x: number; y: number; v: number; s: number; snow: boolean; tier: number; iso3: string | null }
export let peaks: Peak[] = [];

const SNOWY = /Himalaya|Karakoram|Alps|Andes|Alaska|Caucasus|Pamir|Hindu Kush|Kunlun|Tian|Elias|Coast Mountains|Rocky/i;

/**
 * Hierarchical Poisson-disc sampling across all ranges at once (overlapping range polygons no longer double the
 * density). Tier 0 (world view) is sparse enough that 11px glyphs overlap into ridge rows; tiers 1–2 fill in.
 * Points must sit on land and inside a realm, so nothing floats in the sea.
 */
const SPACING = [8.5, 5, 3.1, 2.1];
const MAX_RANK = [3, 4, 9, 9]; // world view shows only the great ranges // base units per tier

export function placePeaks(geo: GeoData) {
  const ctx = canvas(2, 2).getContext('2d')!;
  const r = rng(99);
  const pts: Peak[] = [];
  const y55 = latY(55);
  const cell = SPACING[0];
  const hash = new Map<number, number[]>();
  const key = (gx: number, gy: number) => gy * 4096 + gx;
  const free = (x: number, y: number, d: number) => {
    const gx = Math.floor(x / cell), gy = Math.floor(y / cell);
    for (let yy = gy - 1; yy <= gy + 1; yy++) for (let xx = gx - 1; xx <= gx + 1; xx++) {
      for (const i of hash.get(key(xx, yy)) ?? []) if ((pts[i].x - x) ** 2 + (pts[i].y - y) ** 2 < d * d) return false;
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
  SPACING.forEach((d, tier) => {
    for (const range of ranges) {
      if (range.rank > MAX_RANK[tier]) continue;
      const [x0, y0, x1, y1] = range.bbox;
      const snowy = SNOWY.test(range.name);
      const tries = Math.ceil(((x1 - x0) * (y1 - y0)) / (d * d)) * 4;
      for (let t = 0; t < tries; t++) {
        const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0);
        if (!ctx.isPointInPath(range.path, x, y) || !free(x, y, d)) continue;
        const iso3 = owner(x, y);
        if (!iso3) continue;
        const i = pts.length;
        pts.push({ x, y, v: Math.floor(r() * VARIANTS), s: 0.85 + r() * 0.35, snow: (snowy && r() < 0.75) || y < y55, tier, iso3 });
        const k = key(Math.floor(x / cell), Math.floor(y / cell));
        const b = hash.get(k);
        if (b) b.push(i); else hash.set(k, [i]);
      }
    }
  });
  pts.sort((a, b) => a.y - b.y); // back to front: rows overlap downward
  peaks = pts;
}

/** Draw peaks. ctx must be in CSS-px screen space (already scaled by dpr). */
export function drawPeaks(
  ctx: CanvasRenderingContext2D, scale: number, tx: number, ty: number, lk: number, W: number, H: number,
  opts: { maxTier: number; mutedExcept?: string | null; only?: string },
) {
  // 11px ridges at world view, growing with zoom; about 1.4x larger by Z2
  const grow = 1 + 0.4 * Math.min(1, Math.max(0, (lk - 2) / 3));
  const w = 11 * glyphScale * Math.min(2, Math.max(1, lk ** 0.38)) * grow;
  let atlas = atlases[atlases.length - 1];
  for (const a of atlases) if (a.size >= w * 0.92) { atlas = a; break; }
  const dpr = dprUsed;
  const cell = atlas.cell;
  for (const p of peaks) {
    if (p.tier > opts.maxTier) continue;
    if (opts.only && p.iso3 !== opts.only) continue;
    const sx = p.x * scale + tx, sy = p.y * scale + ty;
    const gw = w * p.s;
    if (sx < -gw || sx > W + gw || sy < -gw * 0.2 || sy > H + gw) continue;
    const k = gw / atlas.size;
    const src = opts.mutedExcept !== undefined && p.iso3 !== opts.mutedExcept ? atlas.muted : atlas.img;
    ctx.drawImage(
      src, p.v * cell * dpr, (p.snow ? cell : 0) * dpr, cell * dpr, cell * dpr,
      sx - (cell / 2) * k, sy - cell * 0.82 * k, cell * k, cell * k,
    );
  }
}
