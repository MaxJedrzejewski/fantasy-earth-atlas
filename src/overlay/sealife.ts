// Ink ships drifting on hand-authored lanes, a sea serpent and a whale. Pure line art.
import { app, lk, toScreen } from '../app';
import { project, BW } from '../geo';
import { LANES } from '../data/lanes';

const NS = 'http://www.w3.org/2000/svg';
const INK = '#4b3519';

const COG = `
  <g class="wake" stroke="${INK}" stroke-width="1" fill="none" opacity=".45" stroke-linecap="round">
    <path d="M-26 9q-8 1-16 0M-24 12q-10 1.5-20 1M-25 6q-6 .4-11 0"/></g>
  <path d="M-20 4Q-18 12-6 12H12Q20 12 23 3L16 4H-14Z" fill="#c9a466" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/>
  <path d="M-14 4V8M-6 4V10M2 4V10M10 4V9" stroke="${INK}" stroke-width=".7" opacity=".6"/>
  <path d="M2 4V-24" stroke="${INK}" stroke-width="1.4"/>
  <path d="M-9 -21Q2 -23 14 -21Q17 -10 13 0Q2 1.6-8 0Q-12 -10-9 -21Z" fill="#ecdcae" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/>
  <path d="M-6 -18Q2 -19.4 11 -18M-7 -12H12M-7 -6H12" stroke="${INK}" stroke-width=".6" opacity=".5" fill="none"/>
  <path d="M2 -24L9 -27L2 -29Z" fill="#ecdcae" stroke="${INK}" stroke-width=".9"/>
  <path d="M-30 12q8-2.4 16 0t16 0t16 0t14 0" stroke="#b8bfac" stroke-width="1.4" fill="none" opacity=".9"/>`;

const CARRACK = `
  <g class="wake" stroke="${INK}" stroke-width="1" fill="none" opacity=".45" stroke-linecap="round">
    <path d="M-32 10q-9 1-18 0M-30 13q-11 1.5-22 1M-31 7q-7 .4-12 0"/></g>
  <path d="M-26 -1L-22 11H16Q26 9 30 0L22 1L14 4H-14L-18 -1Z" fill="#c9a466" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/>
  <path d="M-25 -1V-6H-17V1" fill="#ad8445" stroke="${INK}" stroke-width="1"/>
  <path d="M-10 4V-22M6 4V-30M20 2V-14" stroke="${INK}" stroke-width="1.3"/>
  <path d="M-17 -20Q-10 -21.6-3 -20Q-1 -12-4 -6Q-10 -5-16 -6Q-19 -12-17 -20Z" fill="#ecdcae" stroke="${INK}" stroke-width="1.1" stroke-linejoin="round"/>
  <path d="M-2 -28Q6 -29.8 14 -28Q16.6 -18 13 -8Q6 -6.8-1 -8Q-4 -18-2 -28Z" fill="#ecdcae" stroke="${INK}" stroke-width="1.1" stroke-linejoin="round"/>
  <path d="M20 -13L28 -2H20Z" fill="#ecdcae" stroke="${INK}" stroke-width="1" stroke-linejoin="round"/>
  <path d="M6 -30L12 -33L6 -35Z" fill="#ecdcae" stroke="${INK}" stroke-width=".9"/>
  <path d="M-14 7H14" stroke="${INK}" stroke-width=".6" opacity=".6" stroke-dasharray="2 2"/>
  <path d="M-36 11q8-2.4 16 0t16 0t16 0t16 0t12 0" stroke="#b8bfac" stroke-width="1.4" fill="none" opacity=".9"/>`;

const SERPENT = `
  <g fill="none" stroke="${INK}" stroke-linecap="round" stroke-linejoin="round">
    <path d="M-62 8q10-2.4 20 0t20 0t20 0t20 0t20 0t20 0t16 0" stroke="#b8bfac" stroke-width="1.6"/>
  </g>
  <g class="hump" data-i="0"><path d="M-46 8Q-44 -10-32 -10Q-20 -10-18 8" fill="#66787a" stroke="${INK}" stroke-width="1.3"/>
    <path d="M-40 -2q4-4 10-3M-38 3q4-3 10-2" stroke="${INK}" stroke-width=".7" opacity=".55" fill="none"/></g>
  <g class="hump" data-i="1"><path d="M-12 8Q-10 -14 4 -14Q18 -14 20 8" fill="#66787a" stroke="${INK}" stroke-width="1.3"/>
    <path d="M-6 -4q5-5 12-4M-4 2q5-4 12-3M2 -13l3-5 2 5M8 -12l3-5 2 6" stroke="${INK}" stroke-width=".7" opacity=".6" fill="none"/></g>
  <g class="hump" data-i="2"><path d="M26 8Q28 -20 42 -24Q52 -26 56 -18Q58 -12 52 -12Q46 -14 44 -8Q40 0 42 8" fill="#66787a" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/>
    <circle cx="51" cy="-19" r="1.2" fill="${INK}"/><path d="M56 -15l5 1M44 -22l-2-6 4 3 1-5 2 5" stroke="${INK}" stroke-width=".9" fill="none" stroke-linecap="round"/></g>
  <path d="M-58 8q10-2.4 20 0t20 0t20 0t20 0t20 0t20 0" stroke="${INK}" stroke-width=".8" fill="none" opacity=".4"/>`;

const WHALE = `
  <g class="spout" fill="none" stroke="${INK}" stroke-width="1" stroke-linecap="round" opacity="0">
    <path d="M-18 -16q-2-10-8-14M-18 -16q0-12 2-18M-18 -16q3-9 9-12"/>
    <circle cx="-26" cy="-31" r="1.2"/><circle cx="-16" cy="-35" r="1.2"/><circle cx="-9" cy="-29" r="1.2"/></g>
  <path d="M-40 6Q-38 -16-14 -16Q14 -16 26 -2Q32 4 40 -4Q44 -12 50 -12Q46 -4 50 4Q42 4 36 8Z" fill="#66787a" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/>
  <path d="M-30 -4q10-6 24-6M-24 2q12-4 30-2" stroke="${INK}" stroke-width=".7" opacity=".55" fill="none"/>
  <circle cx="-28" cy="-6" r="1.3" fill="${INK}"/>
  <path d="M-48 7q10-2.4 20 0t20 0t20 0t20 0t20 0t10 0" stroke="#b8bfac" stroke-width="1.6" fill="none"/>`;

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
  const kinds = [COG, CARRACK, COG, CARRACK];
  LANES.forEach((lane, i) => {
    if (app.mobile && i === 3) return;
    const g = document.createElementNS(NS, 'g');
    g.innerHTML = `<g class="bob">${kinds[i]}</g>`;
    svg.appendChild(g);
    const info = laneInfo(lane);
    ships.push({ g, lane: info.pts, seg: info.seg, len: info.len, s: info.len * (0.15 + i * 0.22), dir: i % 2 ? -1 : 1, heading: 0, flip: 1, phase: i * 1.3 });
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
    let a = sh.dir > 0 ? ang : ang + Math.PI;
    const left = Math.cos(a) < 0;
    const targetFlip = left ? -1 : 1;
    sh.flip += (targetFlip - sh.flip) * Math.min(1, dt * 2.5);
    if (left) a = a - Math.PI;
    sh.heading += (Math.max(-0.35, Math.min(0.35, a)) - sh.heading) * Math.min(1, dt * 2);
    const bob = still ? 0 : Math.sin((t / 3.2) * Math.PI * 2 + sh.phase) * 1.5;
    const vis = x > -80 && x < app.W + 80 && y > -80 && y < app.H + 80;
    sh.g.style.display = vis ? '' : 'none';
    if (vis) sh.g.setAttribute('transform', `translate(${x.toFixed(1)} ${(y + bob).toFixed(1)}) rotate(${((sh.heading * 180) / Math.PI).toFixed(2)}) scale(${(sc * 0.82 * sh.flip).toFixed(3)} ${(sc * 0.82).toFixed(3)})`);
  }
  for (const b of beasts) {
    const [x, y] = toScreen(project(b.lon, b.lat));
    const vis = x > -120 && x < app.W + 120 && y > -80 && y < app.H + 80 && !app.scene.drained;
    b.g.style.display = vis ? '' : 'none';
    if (!vis) continue;
    b.g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(sc * 0.9).toFixed(3)})`);
    if (b.humps) b.humps.forEach((h, i) => h.setAttribute('transform', `translate(0 ${(still ? 0 : Math.sin((t / 6) * Math.PI * 2 + i * 1.4) * 3).toFixed(2)})`));
    if (b.spout) {
      const c = (t % 7) / 7;
      const o = still ? 0.8 : c < 0.25 ? Math.sin((c / 0.25) * Math.PI) : 0;
      b.spout.setAttribute('opacity', o.toFixed(2));
    }
  }
}
