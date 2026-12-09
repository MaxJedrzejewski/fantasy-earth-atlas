// The Unfurling: ink drop → camera glide → world drains → paint bleed from the capital → border gilding
// → banner unroll → landmark stamp → torn page → ink writing. Plus close (reverse) and realm-to-realm travel.
import { gsap } from 'gsap';
import { CustomEase } from 'gsap/CustomEase';
import { interpolateZoom } from 'd3-interpolate';
import { geoPath } from 'd3-geo';
import { app, lk, setView, constrain, viewAt, setWideExtent, MAX_K, snapshot, worldLayers, viewLayers, setPerimeter, renderAll } from './app';
import { projection, BW, BH, landmarks } from './geo';
import type { View, SceneState } from './render/scene';
import { setDrained, stampLift, lmEls } from './overlay/landmarks';
import { unroll, rollUp, updateBanners } from './overlay/banners';
import { pin, unpin } from './overlay/caption';
import { fill, pageIn, pageOut, writeInk, swapOut, swapIn, loreState } from './ui/lore';
import { invalidateLabels } from './render/labels';
import { planRoads, clearRoads, roads } from './render/roads';
import type { Landmark } from './types/landmark';

gsap.registerPlugin(CustomEase);
const GLIDE = CustomEase.create('glide', 'M0,0 C0.65,0 0.35,1 1,1');

let savedView: View | null = null;
let busy = false;
let returnFocus: HTMLElement | null = null;

export function inkDrop(x: number, y: number, dur = 0.38, rings = 1) {
  const fx = document.getElementById('fx')!;
  for (let i = 0; i < rings; i++) {
    const d = document.createElement('div');
    d.className = 'ink-drop';
    d.style.left = `${x}px`;
    d.style.top = `${y}px`;
    fx.appendChild(d);
    gsap.fromTo(d, { scale: 0, opacity: 1 }, { scale: 1 - i * 0.35, opacity: 0, duration: dur + i * 0.12, delay: i * 0.08, ease: 'expo.out', onComplete: () => d.remove() });
  }
}

const toCW = (v: View): [number, number, number] => [(app.W / 2 - v.x) / v.k, (app.H / 2 - v.y) / v.k, app.W / v.k];
const fromCW = ([cx, cy, w]: number[]): View => { const k = app.W / w; return { k, x: app.W / 2 - cx * k, y: app.H / 2 - cy * k }; };

/** Fit box for the Unfurled country: left of the page on desktop, top 46% on mobile. */
function fitBox() {
  if (app.W < 768) return { x: 16, y: 56, w: app.W - 32, h: app.H * 0.46 - 72 };
  const page = app.W < 1024 ? 400 : 460;
  return { x: 32, y: 32, w: app.W - page - 64, h: app.H - 64 };
}

/** One fit for click, Seek and neighbour travel: the largest polygon, 12% padding, logical zoom <= MAX_K. */
export function targetView(iso: string): View {
  const c = app.geo.byIso.get(iso)!;
  const box = fitBox();
  const [x0, y0, x1, y1] = c.main;
  const bw = Math.max(0.01, x1 - x0) * 1.24, bh = Math.max(0.01, y1 - y0) * 1.24;
  const k = Math.max(1, Math.min(MAX_K * 0.9, Math.min(box.w / bw, box.h / bh) / app.fit));
  return viewAt([(x0 + x1) / 2, (y0 + y1) / 2], k, box);
}

function camera(tl: gsap.core.Timeline, to: View, dur: number, at = 0) {
  const from = { ...app.view };
  if (app.reduced) {
    tl.add(() => { setView(to); app.dirty = true; }, at + 0.12);
    return;
  }
  const interp = interpolateZoom(toCW(from), toCW(to));
  const st = { p: 0 };
  tl.to(st, { p: 1, duration: dur, ease: GLIDE, onUpdate: () => { setView(fromCW(interp(st.p))); app.dirty = true; } }, at);
  tl.add(() => setView(to), at + dur);
}

const nextFrame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));

export async function openRealm(iso: string, click?: [number, number]) {
  if (busy || !app.geo.byIso.has(iso) || iso === app.scene.selected) return;
  busy = true;
  app.locked = true;
  unpin();
  gsap.to('#hint', { opacity: 0, duration: 0.6 });
  if (click) inkDrop(click[0], click[1]);
  const prev = app.scene.selected;
  if (!prev) { savedView = { ...app.view }; returnFocus = document.activeElement as HTMLElement; }
  const c = app.geo.byIso.get(iso)!;
  setWideExtent(true);
  const to = targetView(iso);
  await nextFrame();
  // render the destination: drained world + the target view
  app.old = snapshot();
  app.oldAlpha = 1;
  const scene: SceneState = { selected: iso, drained: true };
  planRoads(c, to); // before rendering: the peaks keep clear of the roads
  app.base = worldLayers(scene);
  app.main = viewLayers(to, scene);
  setPerimeter(iso, geoPath(projection).measure(c.feature));
  app.scene = scene;
  const center = c.capital && c.capital.p[0] >= c.main[0] - 2 && c.capital.p[0] <= c.main[2] + 2 && c.capital.p[1] >= c.main[1] - 2 && c.capital.p[1] <= c.main[3] + 2 ? c.capital.p : c.label;
  const diag = Math.max(...[[c.main[0], c.main[1]], [c.main[2], c.main[1]], [c.main[0], c.main[3]], [c.main[2], c.main[3]]].map(([x, y]) => Math.hypot(x - center[0], y - center[1]))) * 1.18;
  app.blob = { cx: center[0], cy: center[1], r: 0, t: 0, seed: Math.random() * 10 };
  app.wet = 1;
  app.gild = 0;
  setDrained(iso);
  document.body.classList.add('sea-desat');
  invalidateLabels();
  if (prev) { const pc = app.geo.byIso.get(prev); if (pc) rollUp(pc); }

  const tl = gsap.timeline({
    onUpdate: () => { app.dirty = true; },
    onComplete: () => {
      app.old = null; app.blob = null; app.wet = 0; app.gild = 1;
      app.locked = false; busy = false; app.dirty = true;
      updateBanners(true);
      invalidateLabels();
      document.getElementById('live')!.textContent = `${c.realm.title} opened.`;
    },
  });
  camera(tl, to, 0.75, 0);
  tl.to(app, { oldAlpha: 0, duration: 0.6, ease: 'power2.inOut' }, 0);
  const blob = app.blob;
  if (app.reduced) {
    tl.add(() => { blob.r = diag; }, 0.35);
    tl.fromTo(app, { wet: 0 }, { wet: 0, duration: 0.3 }, 0.35);
    tl.add(() => { app.gild = 1; }, 0.6);
  } else {
    tl.to(blob, { r: diag, duration: 1.0, ease: 'power2.inOut', onUpdate: () => { blob.t += 0.016; } }, 0.35);
    tl.to(app, { wet: 0, duration: 0.25 }, 1.6);
    tl.to(app, { gild: 1, duration: 0.6, ease: 'power2.inOut' }, 0.9);
  }
  if (c.capital) unroll(tl, c, 1.15);
  if (app.reduced) tl.add(() => { roads.p = 1; }, 0.6);
  else tl.to(roads, { p: 1, duration: 0.4, ease: 'power1.inOut' }, 1.4);
  if (c.realm.landmark) tl.add(() => stampLift(iso), 1.2);
  if (prev && loreState.open) {
    swapOut(tl);
    swapIn(tl, iso, 1.3);
  } else {
    tl.add(() => fill(iso), 0);
    pageIn(tl, 1.3);
  }
  tl.add(() => writeInk(), app.reduced ? 1.3 : 1.6);
  if (app.reduced) tl.timeScale(1.6);
}

export async function closeRealm(toView?: View) {
  if (busy || !app.scene.selected) return;
  busy = true;
  app.locked = true;
  const sel = app.geo.byIso.get(app.scene.selected)!;
  rollUp(sel);
  pageOut();
  clearRoads();
  await nextFrame();
  setWideExtent(false);
  const to = constrain(toView ?? savedView ?? viewAt([BW / 2, BH / 2], 1));
  app.old = snapshot();
  app.oldAlpha = 1;
  app.gild = 0;
  const scene: SceneState = { selected: null, drained: false };
  app.scene = scene;
  app.base = worldLayers(scene);
  app.main = viewLayers(to, scene);
  setDrained(null);
  document.body.classList.remove('sea-desat');
  invalidateLabels();
  const tl = gsap.timeline({
    onUpdate: () => { app.dirty = true; },
    onComplete: () => {
      app.old = null; app.locked = false; busy = false; app.dirty = true; savedView = null;
      (returnFocus && document.contains(returnFocus) ? returnFocus : document.getElementById('stage'))?.focus({ preventScroll: true });
      returnFocus = null;
    },
  });
  camera(tl, to, app.reduced ? 0 : 0.7, 0.1);
  tl.to(app, { oldAlpha: 0, duration: 0.6, ease: 'power2.inOut' }, 0.1);
}

/** generic camera move (search by landmark, compass reset) */
export function flyTo(to: View, dur = 0.9): Promise<void> {
  return new Promise((res) => {
    app.locked = true;
    const tl = gsap.timeline({ onComplete: () => { app.locked = false; renderAll(); res(); } });
    camera(tl, constrain(to), dur);
  });
}

export async function seekLandmark(lm: Landmark) {
  if (app.scene.selected) await closeRealm();
  const el = lmEls.find((e) => e.lm.id === lm.id)!;
  await flyTo(viewAt(el.p, 6));
  pin(el);
}

export async function resetWorld() {
  const world = viewAt([BW / 2, BH / 2], 1);
  if (app.scene.selected) await closeRealm(world);
  else if (lk() > 1.001 || Math.abs(app.view.x - constrain(world).x) > 1) await flyTo(world, 0.8);
}
void landmarks;
