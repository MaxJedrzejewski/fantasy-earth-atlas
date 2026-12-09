// Procedural paper, noise and hatch textures, generated once at startup.
import { C } from './palette';

export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

/** Tileable value-noise fBm in [0,1], size x size. */
export function fbm(size: number, cells: number, octaves: number, seed: number): Float32Array {
  const out = new Float32Array(size * size);
  const r = rng(seed);
  let amp = 1, total = 0;
  for (let o = 0; o < octaves; o++) {
    const n = cells << o;
    const grid = new Float32Array(n * n).map(() => r());
    const step = size / n;
    for (let y = 0; y < size; y++) {
      const gy = y / step, y0 = Math.floor(gy), fy = gy - y0, sy = fy * fy * (3 - 2 * fy);
      const ya = (y0 % n) * n, yb = ((y0 + 1) % n) * n;
      for (let x = 0; x < size; x++) {
        const gx = x / step, x0 = Math.floor(gx), fx = gx - x0, sx = fx * fx * (3 - 2 * fx);
        const xa = x0 % n, xb = (x0 + 1) % n;
        const a = grid[ya + xa] + (grid[ya + xb] - grid[ya + xa]) * sx;
        const b = grid[yb + xa] + (grid[yb + xb] - grid[yb + xa]) * sx;
        out[y * size + x] += (a + (b - a) * sy) * amp;
      }
    }
    total += amp;
    amp *= 0.5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= total;
  return out;
}

const hex = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

/** Parchment sheet: parch-200/300 fBm, parch-400 stains, faint fibres. Tileable. */
export function makeParchment(size = 768, seed = 7) {
  const c = canvas(size, size);
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const n1 = fbm(size, 4, 3, seed);
  const n2 = fbm(size, 2, 2, seed + 11);
  const a = hex(C.parch200), b = hex(C.parch300), s = hex(C.parch400);
  for (let i = 0; i < size * size; i++) {
    const t = Math.min(1, Math.max(0, (n1[i] - 0.3) * 1.8));
    const st = Math.max(0, (n2[i] - 0.55) * 2.2) * 0.25;
    for (let k = 0; k < 3; k++) {
      const base = a[k] + (b[k] - a[k]) * t;
      img.data[i * 4 + k] = base + (s[k] - base) * st;
    }
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const r = rng(seed + 3);
  ctx.lineCap = 'round';
  for (let i = 0; i < 400; i++) {
    const x = r() * size, y = r() * size, l = 20 + r() * 40, an = r() * Math.PI * 2;
    ctx.strokeStyle = r() > 0.5 ? 'rgba(74,46,20,0.05)' : 'rgba(246,226,160,0.06)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.cos(an + 0.3) * l * 0.5, y + Math.sin(an + 0.3) * l * 0.5, x + Math.cos(an) * l, y + Math.sin(an) * l);
    ctx.stroke();
  }
  return c;
}

/** Grey multiply-noise for the wash (white = no change). */
export function makeWashNoise(size = 512, seed = 21) {
  const c = canvas(size, size);
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const n = fbm(size, 3, 4, seed);
  const m = fbm(size, 12, 2, seed + 5);
  for (let i = 0; i < size * size; i++) {
    const v = 255 - Math.max(0, Math.min(1, (n[i] - 0.22) * 1.7)) * 175 - m[i] * 60;
    img.data[i * 4] = v; img.data[i * 4 + 1] = v * 0.98; img.data[i * 4 + 2] = v * 0.94; img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

/** Sea: cloudy sea-300/sea-500 patches over sea-400. */
export function makeSea(size = 512, seed = 33) {
  const c = canvas(size, size);
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const n = fbm(size, 3, 3, seed);
  const lo = hex(C.sea500), mid = hex(C.sea400), hi = hex(C.sea300);
  for (let i = 0; i < size * size; i++) {
    const t = (n[i] - 0.5) * 2.4;
    for (let k = 0; k < 3; k++) {
      img.data[i * 4 + k] = t > 0 ? mid[k] + (hi[k] - mid[k]) * Math.min(1, t) : mid[k] + (lo[k] - mid[k]) * Math.min(1, -t);
    }
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

/** 512x512 broken horizontal hatch tile (transparent background). */
export function makeHatch(size = 512, seed = 44, scale = 1) {
  const c = canvas(size * scale, size * scale);
  const ctx = c.getContext('2d')!;
  ctx.scale(scale, scale);
  const r = rng(seed);
  ctx.lineCap = 'round';
  for (let y = 2; y < size; y += 4) {
    let x = -r() * 40;
    while (x < size) {
      const len = 12 + r() * 78;
      const a = 0.22 + r() * 0.1;
      ctx.strokeStyle = `rgba(63,76,74,${a})`;
      ctx.lineWidth = 0.7 + r() * 0.35;
      const w1 = (r() - 0.5) * 0.8, w2 = (r() - 0.5) * 0.8;
      for (const off of [0, size]) {
        ctx.beginPath();
        ctx.moveTo(x - off, y + w1);
        ctx.quadraticCurveTo(x - off + len / 2, y + (w1 + w2) / 2 + (r() - 0.5) * 0.6, x - off + len, y + w2);
        ctx.stroke();
      }
      x += len + 3 + r() * 7;
    }
  }
  return c;
}

export function makeGrain(size = 160, seed = 5) {
  const c = canvas(size, size);
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const r = rng(seed);
  for (let i = 0; i < size * size; i++) {
    const v = 128 + (r() - 0.5) * 140;
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

/** Deckled edge strip as an SVG data URL, used as a CSS mask on paper. */
export function deckleMask(seed: number, edge: 'top' | 'bottom', w = 360, h = 10) {
  const r = rng(seed);
  const pts: string[] = [];
  let x = 0;
  while (x <= w) {
    const y = edge === 'top' ? 2 + r() * (h - 3) : h - 2 - r() * (h - 3);
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    x += 4 + r() * 8;
  }
  pts.push(`${w},${edge === 'top' ? 5 : h - 5}`);
  const poly = edge === 'top' ? `0,${h} ${pts.join(' ')} ${w},${h}` : `0,0 ${pts.join(' ')} ${w},0`;
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}' preserveAspectRatio='none'><polygon points='${poly}' fill='black'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
