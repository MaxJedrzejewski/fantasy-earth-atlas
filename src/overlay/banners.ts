// Gilt capital banners with rolled ends, back flaps and a castle. Shown at Z2 and for the selected realm.
import { gsap } from 'gsap';
import { app, lk, level, toScreen } from '../app';
import { obstacles, type Rect } from '../render/labels';
import type { Country } from '../geo';
import { lmRects } from './landmarks';

const NS = 'http://www.w3.org/2000/svg';
const H = 22;
const FONT = 15;
const CASTLE_H = 18;

interface Banner { iso: string; el: HTMLDivElement; svg: SVGSVGElement; W: number; band: SVGPathElement; hi: SVGPathElement; endL: SVGEllipseElement; endR: SVGEllipseElement; flaps: SVGGElement; clip: SVGRectElement; castle: SVGGElement; p: number; shown: boolean }
const pool = new Map<string, Banner>();
export let bannerRects: { iso: string; rect: Rect }[] = [];
let layer: HTMLElement;
let measureCtx: CanvasRenderingContext2D;
let lastKey = '';
/** iso of a banner whose unroll is being animated by the Unfurling */
export const bannerAnim = { iso: null as string | null };

export function initBanners(container: HTMLElement) {
  layer = container;
  measureCtx = document.createElement('canvas').getContext('2d')!;
}

function textW(name: string) {
  measureCtx.font = `${FONT}px "Marcellus SC"`;
  return measureCtx.measureText(name).width + FONT * 0.12 * (name.length - 1);
}

const castlePath = (x: number, y: number) => {
  // three crenellated towers, centre tallest; 26 x 18, top-left at (x, y)
  const t = (x0: number, w: number, top: number) =>
    `M${x0} ${y + 18}V${y + top + 2}h${w / 5}v-2h${w / 5}v2h${w / 5}v-2h${w / 5}v2h${w / 5}V${y + 18}Z`;
  return { left: t(x, 8, 5), mid: t(x + 8, 10, 0), right: t(x + 18, 8, 5) };
};

function make(c: Country): Banner {
  const name = c.capital?.name ?? '';
  const T = textW(name);
  const W = T + 20;
  const el = document.createElement('div');
  el.className = 'banner';
  const vw = W + 44, vh = H + 8 + 3 + CASTLE_H + 6;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('width', String(vw));
  svg.setAttribute('height', String(vh));
  svg.setAttribute('viewBox', `${-vw / 2} ${-H / 2 - 5} ${vw} ${vh}`);
  svg.setAttribute('aria-hidden', 'true');
  const cid = `bclip-${c.iso3}`;
  const cp = castlePath(-13, H / 2 + 3);
  const fy = -H / 2;
  svg.innerHTML = `
    <defs><clipPath id="${cid}"><rect x="${-W / 2}" y="${-H}" width="${W}" height="${H * 2}"/></clipPath></defs>
    <g class="b-castle">
      <path d="${cp.left}" fill="#e8c35a" stroke="#24160a" stroke-width="1"/>
      <path d="${cp.right}" fill="#c99536" stroke="#24160a" stroke-width="1"/>
      <path d="${cp.mid}" fill="#e8c35a" stroke="#24160a" stroke-width="1"/>
      <path d="M-1 ${H / 2 + 21}h2v-4q-1-1.6-2 0z" fill="#24160a"/>
      <path d="M-5 ${H / 2 + 21}V${H / 2 + 9}h1.6V${H / 2 + 21}ZM10.4 ${H / 2 + 21}V${H / 2 + 12}h2.4V${H / 2 + 21}ZM-10.6 ${H / 2 + 21}V${H / 2 + 12}h2.4V${H / 2 + 21}Z" fill="#8a6420" opacity=".7"/>
      <circle cx="0" cy="${H / 2 + 21.5}" r="1.6" fill="none" stroke="#24160a" stroke-width="1"/>
    </g>
    <g class="b-flaps" fill="#8a6420" stroke="#4a3312" stroke-width="1" stroke-linejoin="round">
      <path d="M${-W / 2 - 4} ${fy + 4}L${-W / 2 - 16} ${fy + 2}L${-W / 2 - 11} 0L${-W / 2 - 16} ${H / 2 + 6}L${-W / 2 - 4} ${H / 2 + 4}Z"/>
      <path d="M${W / 2 + 4} ${fy + 4}L${W / 2 + 16} ${fy + 2}L${W / 2 + 11} 0L${W / 2 + 16} ${H / 2 + 6}L${W / 2 + 4} ${H / 2 + 4}Z"/>
    </g>
    <path class="b-band" fill="url(#giltBand)" stroke="#4a3312" stroke-width="1.2"/>
    <path class="b-hi" fill="none" stroke="#f6e2a0" stroke-opacity=".6" stroke-width="1"/>
    <g clip-path="url(#${cid})"><text x="0" y="1" text-anchor="middle" dominant-baseline="central">${name}</text></g>
    <ellipse class="b-end" cx="0" cy="0" rx="4" ry="${H / 2 + 1}" fill="url(#giltRoll)" stroke="#4a3312"/>
    <ellipse class="b-end" cx="0" cy="0" rx="4" ry="${H / 2 + 1}" fill="url(#giltRoll)" stroke="#4a3312"/>`;
  el.appendChild(svg);
  el.style.setProperty('--ox', `${vw / 2}px`);
  el.style.setProperty('--oy', `${H / 2 + 5 + H / 2 + 21.5}px`);
  layer.appendChild(el);
  const ends = svg.querySelectorAll<SVGEllipseElement>('.b-end');
  const b: Banner = {
    iso: c.iso3, el, svg, W, band: svg.querySelector('.b-band')!, hi: svg.querySelector('.b-hi')!, endL: ends[0], endR: ends[1],
    flaps: svg.querySelector('.b-flaps')!, clip: svg.querySelector(`#${cid} rect`)!, castle: svg.querySelector('.b-castle')!, p: -1, shown: false,
  };
  setProgress(b, 1);
  return b;
}

export function setProgress(b: Banner, p: number) {
  if (b.p === p) return;
  b.p = p;
  const w = b.W * p;
  const h = H / 2;
  b.band.setAttribute('d', `M${-w / 2},${-h} Q0,${-h - 2 * p} ${w / 2},${-h} L${w / 2},${h} Q0,${h + p} ${-w / 2},${h} Z`);
  b.hi.setAttribute('d', `M${-w / 2 + 2},${-h + 2} Q0,${-h} ${w / 2 - 2},${-h + 2}`);
  b.endL.setAttribute('cx', String(-w / 2));
  b.endR.setAttribute('cx', String(w / 2));
  b.clip.setAttribute('x', String(-w / 2));
  b.clip.setAttribute('width', String(w));
  b.flaps.style.opacity = String(Math.max(0, (p - 0.75) / 0.25));
}

export function getBanner(c: Country) {
  let b = pool.get(c.iso3);
  if (!b) { b = make(c); pool.set(c.iso3, b); }
  return b;
}

const inter = (a: Rect, b: Rect) => !(a[2] < b[0] || a[0] > b[2] || a[3] < b[1] || a[1] > b[3]);

export function updateBanners(force = false) {
  const key = `${app.view.k}|${app.view.x}|${app.view.y}|${app.W}|${app.scene.selected}|${app.scene.drained}`;
  if (!force && key === lastKey) return;
  lastKey = key;
  const k = lk();
  const s = Math.min(20 / 15, Math.max(12 / 15, (k / 5) ** 0.35)) * (app.mobile ? 0.9 : 1);
  const want = new Set<string>();
  const rects: { iso: string; rect: Rect }[] = [];
  const sel = app.scene.selected;
  const geo = app.geo;
  const consider: Country[] = [];
  if (sel) { const c = geo.byIso.get(sel); if (c?.capital) consider.push(c); }
  if (level() === 2 && !app.scene.drained) {
    const list = geo.countries.filter((c) => c.capital && c.iso3 !== sel).sort((a, b) => b.capital!.pop - a.capital!.pop);
    consider.push(...list);
  }
  for (const c of consider) {
    if (!c.capital) continue;
    const [x, y] = toScreen(c.capital.p);
    if (x < -150 || x > app.W + 150 || y < -60 || y > app.H + 80) continue;
    const b = getBanner(c);
    const hw = (b.W / 2 + 16) * s;
    const rect: Rect = [x - hw, y - (H + 26) * s, x + hw, y + 2];
    if (c.iso3 !== sel && (rects.some((r) => inter(r.rect, rect)) || lmRects.some((r) => inter(r, rect)))) continue;
    rects.push({ iso: c.iso3, rect });
    want.add(c.iso3);
    b.el.style.transform = `translate(${x}px, ${y}px) translate(calc(-1 * var(--ox)), calc(-1 * var(--oy))) scale(${s})`;
    if (!b.shown) {
      b.shown = true;
      b.el.style.display = 'block';
      if (bannerAnim.iso !== c.iso3) gsap.fromTo(b.el, { opacity: 0 }, { opacity: 1, duration: app.reduced ? 0 : 0.25 });
    }
  }
  for (const b of pool.values()) {
    if (!want.has(b.iso) && b.shown) {
      b.shown = false;
      if (bannerAnim.iso === b.iso) continue;
      gsap.to(b.el, { opacity: 0, duration: app.reduced ? 0 : 0.25, onComplete: () => { if (!b.shown) b.el.style.display = 'none'; } });
    }
  }
  bannerRects = rects;
  obstacles.banners = rects.map((r) => r.rect);
}

/** The Unfurling: banner unrolls from two touching rolled ends, then the castle drops in. */
export function unroll(tl: gsap.core.Timeline, c: Country, at: number) {
  if (!c.capital) return; // territories without a seat of power get no banner
  const b = getBanner(c);
  const st = { p: 0 };
  tl.add(() => { bannerAnim.iso = c.iso3; setProgress(b, 0.001); b.el.style.display = 'block'; gsap.set(b.el, { opacity: 1 }); gsap.set(b.castle, { opacity: 0 }); }, at - 0.01);
  if (app.reduced) {
    tl.add(() => { setProgress(b, 1); gsap.set(b.castle, { opacity: 1, y: 0 }); }, at);
    return;
  }
  tl.to(st, { p: 1, duration: 0.5, ease: 'back.out(1.4)', onUpdate: () => setProgress(b, Math.max(0.001, st.p)) }, at);
  tl.fromTo(b.castle, { y: -6, opacity: 0, scaleY: 0.85, transformOrigin: '50% 100%' }, { y: 0, opacity: 1, duration: 0.12, ease: 'power2.in' }, at + 0.34);
  tl.to(b.castle, { scaleY: 1, duration: 0.16, ease: 'back.out(1.4)' }, at + 0.46);
  tl.add(() => { bannerAnim.iso = null; }, at + 0.62);
}
export function rollUp(c: Country) {
  const b = pool.get(c.iso3);
  if (!b) return;
  const st = { p: b.p };
  bannerAnim.iso = c.iso3;
  gsap.to(b.castle, { opacity: 0, duration: 0.15 });
  gsap.to(st, { p: 0.001, duration: app.reduced ? 0 : 0.35, ease: 'power2.in', onUpdate: () => setProgress(b, st.p), onComplete: () => {
    bannerAnim.iso = null; b.el.style.display = 'none'; b.shown = false; setProgress(b, 1); gsap.set(b.castle, { opacity: 1 });
  } });
}
