// The 16 world landmarks as DOM buttons over the canvas (keyboard + screen reader access for free).
import { gsap } from 'gsap';
import { app, lk, level, toScreen } from '../app';
import { landmarks, project } from '../geo';
import { obstacles, type Rect } from '../render/labels';
import { bannerRects } from './banners';
import type { Landmark } from '../types/landmark';

const MOBILE_Z0 = new Set(['liberty', 'machu', 'moai', 'stonehenge', 'giza', 'kilimanjaro', 'fuji', 'uluru']);

export interface LmEl { lm: Landmark; btn: HTMLButtonElement; art: HTMLElement; shadow: HTMLElement; leader: HTMLElement; p: [number, number]; size: number; x: number; y: number; shown: boolean }
export const lmEls: LmEl[] = [];
let layer: HTMLElement;
let onActivate: (l: Landmark, el: LmEl) => void = () => {};
let onHover: (l: Landmark | null, el?: LmEl) => void = () => {};
let lastKey = '';
export const lmState = { revealed: false };

export function initLandmarks(container: HTMLElement, act: typeof onActivate, hov: typeof onHover) {
  layer = container;
  onActivate = act;
  onHover = hov;
  for (const lm of landmarks) {
    const btn = document.createElement('button');
    btn.className = 'lm';
    btn.type = 'button';
    const country = lm.iso3 === 'USA' ? 'United States' : lm.iso3 === 'GBR' ? 'United Kingdom' : undefined;
    btn.setAttribute('aria-label', `${lm.name}, ${country ?? lm.caption.split('. ')[0].split(', ').pop()}`);
    btn.innerHTML = `<span class="lm-leader"></span><span class="lm-shadow"></span><span class="lm-art"><svg viewBox="0 0 64 64" aria-hidden="true"><use href="#${lm.symbolId}" filter="url(#lm-halo)"/></svg></span>`;
    const el: LmEl = {
      lm, btn, art: btn.querySelector('.lm-art')!, shadow: btn.querySelector('.lm-shadow')!, leader: btn.querySelector('.lm-leader')!,
      p: project(lm.lon, lm.lat), size: 30, x: 0, y: 0, shown: false,
    };
    el.shadow.style.width = `${(lm.w / 64) * 70}%`;
    btn.addEventListener('click', (e) => { e.stopPropagation(); onActivate(lm, el); });
    btn.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { hoverLift(el, true); onHover(lm, el); } });
    btn.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { hoverLift(el, false); onHover(null); } });
    btn.addEventListener('focus', () => onHover(lm, el));
    btn.addEventListener('blur', () => onHover(null));
    btn.style.opacity = '0';
    layer.appendChild(btn);
    lmEls.push(el);
  }
}

function hoverLift(el: LmEl, on: boolean) {
  if (app.reduced) return;
  gsap.to(el.art, { y: on ? -2 : 0, duration: 0.16, ease: 'power2.out' });
  gsap.to(el.shadow, { scaleX: on ? 1.15 : 1, opacity: on ? 0.73 : 1, duration: 0.16, ease: 'power2.out' });
}

const inter = (a: Rect, b: Rect) => !(a[2] < b[0] || a[0] > b[2] || a[3] < b[1] || a[1] > b[3]);

export function updateLandmarks(force = false) {
  const key = `${app.view.k}|${app.view.x}|${app.view.y}|${app.W}|${app.scene.selected}|${bannerRects.length}`;
  if (!force && key === lastKey) return;
  lastKey = key;
  const k = lk();
  const L = level();
  const baseSize = app.mobile ? 27 : 36;   // painted art carries more detail than the old glyphs, so it can be bigger
  const maxMul = app.mobile ? 50 / 27 : 66 / 36;
  const size = baseSize * Math.min(maxMul, Math.max(1, k ** 0.35));
  const rects: Rect[] = [];
  for (const el of lmEls) {
    let [x, y] = toScreen(el.p);
    let show = x > -60 && x < app.W + 60 && y > -60 && y < app.H + 80;
    if (app.mobile && L === 0 && k < 1.8 && !MOBILE_Z0.has(el.lm.id)) show = false;
    let off = false, ox = 0, oy = 0;
    const sel = app.scene.selected === el.lm.iso3;
    const r = (): Rect => [x - size * 0.42, y - size * 0.8, x + size * 0.42, y + size * 0.05];
    // Z2: capital banners win. A landmark under a banner steps aside on a short leader line.
    if (show && (L === 2 || sel) && bannerRects.some((b) => inter(b.rect, r()))) {
      const x0 = x, y0 = y;
      const tries: [number, number][] = [[-22, 18], [22, 18], [-26, 30], [26, 30], [0, 34], [-34, 4], [34, 4]];
      let pick = tries[0];
      for (const t of tries) {
        x = x0 + t[0]; y = y0 + t[1];
        if (!bannerRects.some((b) => inter(b.rect, r()))) { pick = t; break; }
      }
      off = true; [ox, oy] = pick; x = x0 + ox; y = y0 + oy;
    }
    el.x = x; el.y = y; el.size = size;
    if (show !== el.shown) { el.btn.style.visibility = show ? 'visible' : 'hidden'; el.shown = show; }
    if (!show) continue;
    el.btn.style.transform = `translate(${x - size / 2}px, ${y - (size * 56) / 64}px)`;
    el.btn.style.width = el.btn.style.height = `${size}px`;
    el.leader.style.display = off ? 'block' : 'none';
    if (off) {
      const dx = -ox, dy = -oy;
      el.leader.style.width = `${Math.hypot(dx, dy)}px`;
      el.leader.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`;
    }
    rects.push(r());
  }
  obstacles.landmarks = rects;
}

export function setDrained(selected: string | null) {
  for (const el of lmEls) el.btn.classList.toggle('drained', !!selected && el.lm.iso3 !== selected);
}

/** intro: stamp in west to east */
export function stampIn(tl: gsap.core.Timeline, at: number) {
  const order = [...lmEls].sort((a, b) => a.lm.lon - b.lm.lon);
  order.forEach((el, i) => {
    tl.fromTo(el.btn, { opacity: 0 }, { opacity: 1, duration: 0.01 }, at + i * 0.04);
    tl.fromTo(el.art, { scale: 1.25, transformOrigin: '50% 88%' }, { scale: 1, duration: 0.22, ease: 'power3.out' }, at + i * 0.04);
    tl.fromTo(el.shadow, { opacity: 0 }, { opacity: 1, duration: 0.2 }, at + i * 0.04 + 0.08);
  });
  tl.add(() => { lmState.revealed = true; }, at + 0.7);
}
export function showAllNow() {
  for (const el of lmEls) { gsap.set(el.btn, { opacity: 1 }); gsap.set(el.art, { scale: 1 }); gsap.set(el.shadow, { opacity: 1 }); }
  lmState.revealed = true;
}

/** Unfurling beat: the selected realm's landmark lifts with an ink-spatter puff */
export function stampLift(iso3: string) {
  const el = lmEls.find((e) => e.lm.iso3 === iso3);
  if (!el || app.reduced) return;
  const tl = gsap.timeline();
  tl.to(el.art, { scale: 1.18, transformOrigin: '50% 88%', duration: 0.12, ease: 'power3.out' })
    .to(el.art, { scale: 1, duration: 0.2, ease: 'power3.out' });
  gsap.fromTo(el.shadow, { scaleX: 1 }, { scaleX: 1.3, duration: 0.12, yoyo: true, repeat: 1, ease: 'power3.out' });
  for (let i = 0; i < 5; i++) {
    const d = document.createElement('span');
    d.className = 'spatter';
    el.btn.appendChild(d);
    const a = Math.PI * (1.1 + (i / 4) * 0.8) + (Math.random() - 0.5) * 0.3;
    const dist = el.size * (0.45 + Math.random() * 0.25);
    gsap.fromTo(d, { x: 0, y: 0, opacity: 0.9, scale: 1 }, {
      x: Math.cos(a) * dist, y: Math.sin(a) * dist * 0.6, opacity: 0, scale: 0.4, duration: 0.5, ease: 'expo.out', onComplete: () => d.remove(),
    });
  }
}
