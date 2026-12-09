// Hand-inked ships drifting on hand-authored lanes, a sea serpent and a whale.
import { app, lk, toScreen } from '../app';
import { project, BW, ART } from '../geo';
import { LANES } from '../data/lanes';

const NS = 'http://www.w3.org/2000/svg';
const INK = '#4b3519';

const WAKE = (x: number) => `
  <g class="wake" stroke="${INK}" stroke-width="1" fill="none" opacity=".45" stroke-linecap="round">
    <path d="M${x} 9q8 1 16 0M${x - 2} 12q10 1.5 20 1M${x - 1} 6q6 .4 11 0"/></g>`;
const RIPPLE = (x0: number, x1: number, y = 11) =>
  `<path d="M${x0} ${y}q8-2.4 16 0t16 0t16 0t16 0t${x1 - x0 - 64} 0" stroke="#b8bfac" stroke-width="1.5" fill="none" opacity=".9"/>`;

// both ship pictures face LEFT (bow at -x), so the wake trails off to +x.
// pictures are drawn at a fixed width in base units; the water line sits under them
const COG = `${WAKE(32)}
  <image href="${ART}cog.webp" x="-29" y="-37" width="58" height="48.3"/>${RIPPLE(-34, 34)}`;
const CARRACK = `${WAKE(38)}
  <image href="${ART}ship.webp" x="-28" y="-45" width="56" height="56.3"/>${RIPPLE(-38, 38)}`;
const SERPENT = `<image href="${ART}serpent.webp" x="-62" y="-52" width="124" height="69.6"/>${RIPPLE(-66, 66, 13)}`;
const WHALE = `<image href="${ART}whale.webp" x="-52" y="-52" width="104" height="64.7"/>${RIPPLE(-56, 56, 9)}`;

interface Ship { g: SVGGElement; lane: [number, number][]; seg: number[]; len: number; s: number; dir: 1 | -1; heading: number; flip: number; phase: number }
interface Beast { g: SVGGElement; lon: number; lat: number; kind: 'serpent' | 'whale'; humps?: SVGGElement[]; spout?: SVGGElement }
let svg: SVGSVGElement;
const ships: Ship[] = [];
const beasts: Beast[] = [];
let t = 0;

function laneInfo(l: [number, number][]) {
  const pts = l.map(([lo, la]) => project(lo, la));
  const seg = [0];
  for (let i = 1; i < pts.length; i++) seg.push(seg[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, seg, len: seg[seg.length - 1] };
}

export function initSeaLife(el: SVGSVGElement) {
  svg = el;
  LANES.forEach((lane, i) => {
    if (app.mobile && (i === 3 || i >= 6)) return;
    const g = document.createElementNS(NS, 'g');
    g.innerHTML = `<g class="bob">${i % 2 ? CARRACK : COG}</g>`;
    svg.appendChild(g);
    const info = laneInfo(lane);
    ships.push({ g, lane: info.pts, seg: info.seg, len: info.len, s: info.len * (0.1 + ((i * 0.37) % 0.8)), dir: i % 2 ? -1 : 1, heading: 0, flip: 1, phase: i * 1.3 });
  });
  const mk = (html: string, lon: number, lat: number, kind: Beast['kind']) => {
    const g = document.createElementNS(NS, 'g');
    g.innerHTML = html;
    svg.appendChild(g);
    beasts.push({ g, lon, lat, kind, humps: [...g.querySelectorAll<SVGGElement>('.hump')], spout: g.querySelector<SVGGElement>('.spout') ?? undefined });
  };
  mk(SERPENT, -27, -38, 'serpent');
  mk(WHALE, 92, -36, 'whale');
}

function at(sh: Ship, s: number): [number, number, number] {
  const { lane, seg } = sh;
  let i = 1;
  while (i < seg.length - 1 && seg[i] < s) i++;
  const f = (s - seg[i - 1]) / (seg[i] - seg[i - 1]);
  const a = lane[i - 1], b = lane[i];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, Math.atan2(b[1] - a[1], b[0] - a[0])];
}

export function updateSeaLife(dt: number) {
  const still = app.reduced;
  if (!still) t += dt;
  const k = lk();
  const worldW = BW * app.fit;
  const sc = Math.max(0.55, Math.min(1.1, worldW / 1500)) * Math.min(1.8, k ** 0.3);
  for (const sh of ships) {
    if (!still) {
      // ~8 css px per second, in base units
      sh.s += (sh.dir * 8 * dt) / app.view.k;
      if (sh.s > sh.len) { sh.s = sh.len; sh.dir = -1; }
      if (sh.s < 0) { sh.s = 0; sh.dir = 1; }
    }
    const [bx, by, ang] = at(sh, sh.s);
    const [x, y] = toScreen([bx, by]);
    // direction of travel on screen
    let a = sh.dir > 0 ? ang : ang + Math.PI;
    const right = Math.cos(a) > 0;
    // art faces left: mirror it when sailing right
    const targetFlip = right ? -1 : 1;
    sh.flip += (targetFlip - sh.flip) * Math.min(1, dt * 2.5);
    if (!right) a -= Math.PI;
    a = Math.atan2(Math.sin(a), Math.cos(a)); // normalise to (-PI, PI] so the tilt clamp works
    sh.heading += (Math.max(-0.35, Math.min(0.35, a)) - sh.heading) * Math.min(1, dt * 2);
    const bob = still ? 0 : Math.sin((t / 3.2) * Math.PI * 2 + sh.phase) * 1.5;
    const vis = x > -80 && x < app.W + 80 && y > -80 && y < app.H + 80;
    sh.g.style.display = vis ? '' : 'none';
    if (vis) sh.g.setAttribute('transform', `translate(${x.toFixed(1)} ${(y + bob).toFixed(1)}) rotate(${((sh.heading * 180) / Math.PI).toFixed(2)}) scale(${(sc * 0.41 * sh.flip).toFixed(3)} ${(sc * 0.41).toFixed(3)})`);
  }
  for (const b of beasts) {
    const [x, y] = toScreen(project(b.lon, b.lat));
    const vis = x > -120 && x < app.W + 120 && y > -80 && y < app.H + 80 && !app.scene.drained;
    b.g.style.display = vis ? '' : 'none';
    if (!vis) continue;
    b.g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(sc * 0.9).toFixed(3)})`);
    const img = b.g.querySelector('image');
    if (img && !still) {
      const ph = b.kind === 'whale' ? 1.7 : 0;
      img.setAttribute('transform', `translate(0 ${(Math.sin((t / 5.5) * Math.PI * 2 + ph) * 2.2).toFixed(2)}) rotate(${(Math.sin((t / 7) * Math.PI * 2 + ph) * 1.1).toFixed(2)} 0 14)`);
    }
  }
}
