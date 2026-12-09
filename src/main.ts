import './styles/fonts.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/lore.css';
import { gsap } from 'gsap';
import spriteSvg from './assets/landmarks.svg?raw';
import { app, initStage, startLoop, renderAll, viewAt, setView, hitTest, lk } from './app';
import { loadGeo, loadIntroCoast, BW, BH, project, landmarks, ART, type GeoData } from './geo';
import { makeParchment, makeSea, makeHatch, makeGrain, deckleMask } from './render/textures';
import { placePeaks, peaks } from './render/mountains';
import { initLabels, drawLabels, labelIntro } from './render/labels';
import { initLandmarks, updateLandmarks, stampIn, showAllNow, lmEls } from './overlay/landmarks';
import { initCaption, hoverCaption, pin, unpin, pinned, position as positionCaption } from './overlay/caption';
import { initBanners, updateBanners } from './overlay/banners';
import { initSeaLife, updateSeaLife } from './overlay/sealife';
import { buildFrame } from './overlay/frame';
import { compassSVG } from './overlay/compass';
import { initLore, loadLore, loreState } from './ui/lore';
import { initSearch } from './ui/search';
import { openRealm, closeRealm, inkDrop, seekLandmark, resetWorld } from './unfurl';
import { CONTINENTS } from './data/oceans';

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
document.getElementById('sprite')!.innerHTML = spriteSvg.replaceAll('__ART__', ART);
// warm the cache so the stamp-in at the end of the intro never waits on an image
for (const f of ['castle', 'ship', 'cog', 'serpent', 'whale', 'banner-blank', 'compass']) new Image().src = `${ART}${f}.webp`;
for (const lm of landmarks) new Image().src = `${ART}${lm.symbolId}.webp`;

// ---------- paper, sea, frame (immediately) ----------
const parchment = makeParchment();
const parchURL = parchment.toDataURL('image/png');
$('#paper').style.backgroundImage = `url(${parchURL})`;
$('#grain').style.backgroundImage = `url(${makeGrain().toDataURL()})`;
document.body.style.background = `#c9a466 url(${parchURL})`;
$('#sea').style.backgroundImage = `url(${makeSea().toDataURL()})`;
$('#hatch').style.backgroundImage = `url(${makeHatch(512, 44, Math.min(2, devicePixelRatio || 1)).toDataURL()})`;
const lorePage = $('#lore');
lorePage.style.backgroundImage = `linear-gradient(rgba(236,220,174,.72), rgba(236,220,174,.72)), url(${parchURL})`;
lorePage.style.setProperty('--deckle-top', deckleMask(3, 'top'));
lorePage.style.setProperty('--deckle-bottom', deckleMask(9, 'bottom'));

app.W = innerWidth; app.H = innerHeight; app.mobile = innerWidth < 768;
buildFrame($('#frame'));

// ---------- compass loader ----------
const compass = $<HTMLButtonElement>('#compass');
compass.innerHTML = compassSVG();
const inkParts = compass.querySelectorAll<SVGElement>('.c-ink > *');
gsap.set(inkParts, { strokeDasharray: 1, strokeDashoffset: 1 });
gsap.set(compass.querySelector('.c-fill'), { opacity: 0 });
const loader = gsap.timeline();
loader.to(inkParts, { strokeDashoffset: 0, duration: app.reduced ? 0.2 : 1.2, ease: 'power2.inOut', stagger: 0.08 });
loader.to(compass.querySelector('.c-fill'), { opacity: 1, duration: 0.4 }, 0.5);
const swing = gsap.fromTo(compass.querySelector('.c-needle'), { rotate: -12 }, { rotate: 12, duration: 1.2, ease: 'sine.inOut', yoyo: true, repeat: -1, paused: true, transformOrigin: '0 0' });
loader.add(() => { if (!ready && !app.reduced) swing.play(); });
let ready = false;

async function boot() {
  const fonts = Promise.all([
    document.fonts.load('22px "Marcellus SC"'),
    document.fonts.load('19px "IM Fell English"'),
    document.fonts.load('italic 19px "IM Fell English"'),
  ]).catch(() => undefined);
  const introCoast = await loadIntroCoast();
  const [geo] = await Promise.all([loadGeo(introCoast), fonts, loadLore()]);
  placePeaks(geo);
  start(geo);
}

function compassDock(animate: boolean) {
  const m = app.W < 768;
  const size = m ? 56 : 72;
  const left = m ? 22 : 44;
  const top = m ? app.H - 30 - 48 - 18 - size : app.H - 44 - size;
  const to = { left, top, width: size, height: size, margin: 0 };
  if (animate) return gsap.to(compass, { ...to, duration: 0.8, ease: 'expo.out' });
  gsap.set(compass, to);
}

function start(geo: GeoData) {
  ready = true;
  swing.pause();
  gsap.to(compass.querySelector('.c-needle'), { rotate: 0, duration: 0.4 });
  const stage = $('#stage');
  initStage(stage, geo);
  initLabels($<HTMLCanvasElement>('#labels'));
  initBanners($('#banners'));
  initSeaLife($('#sealife') as unknown as SVGSVGElement);
  initCaption($('#caption'), (iso) => openRealm(iso));
  initLandmarks($('#lm-layer'), (lm, el) => {
    if (introTl?.isActive()) introTl.progress(1);
    const r = el.btn.getBoundingClientRect();
    inkDrop(r.left + r.width / 2, r.top + r.height * 0.8, 0.22);
    if (pinned === el) { unpin(); return; }
    unpin();
    pin(el);
  }, hoverCaption);
  initLore((iso) => openRealm(iso), () => closeRealm());
  initSearch((iso) => openRealm(iso), (lm) => seekLandmark(lm));

  // initial view
  const v0 = app.mobile ? viewAt(project(20, 30), 2.4) : viewAt([BW / 2, BH / 2], 1);
  setView(v0);
  renderAll();

  app.hooks.push((dt) => {
    updateBanners();
    updateLandmarks();
    positionCaption();
    drawLabels(dt);
    updateSeaLife(dt);
    const g = coast.parentNode as SVGSVGElement;
    if (g && coast.style.opacity !== '0') coast.setAttribute('transform', `translate(${app.view.x} ${app.view.y}) scale(${app.view.k})`);
  });
  startLoop();

  // ---------- interaction ----------
  let lastHover = 0;
  stage.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || app.locked || introTl?.isActive()) return;
    const now = performance.now();
    if (now - lastHover < 30) return;
    lastHover = now;
    if ((e.target as HTMLElement).closest('.lm, #caption')) { if (app.hover) { app.hover = null; app.dirty = true; } return; }
    const h = hitTest(e.clientX, e.clientY);
    if (h !== app.hover) { app.hover = h; app.dirty = true; stage.classList.toggle('over-realm', !!h); }
  });
  stage.addEventListener('pointerleave', () => { if (app.hover) { app.hover = null; app.dirty = true; } });
  stage.addEventListener('click', (e) => {
    if (introTl?.isActive()) { introTl.progress(1); return; }
    if ((e.target as HTMLElement).closest('.lm, #caption')) return;
    if (app.locked) return;
    hideHint();
    if (unpin()) return;
    const iso = hitTest(e.clientX, e.clientY);
    if (iso) openRealm(iso, [e.clientX, e.clientY]);
    else if (app.scene.selected) closeRealm();
    else inkDrop(e.clientX, e.clientY, 0.5, 2);
  });
  compass.addEventListener('click', (e) => { e.stopPropagation(); if (introTl?.isActive()) { introTl.progress(1); return; } resetWorld(); });
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (introTl?.isActive()) { introTl.progress(1); return; }
    if (unpin()) return;
    if (loreState.open) closeRealm();
  });
  window.addEventListener('resize', () => {
    buildFrame($('#frame'));
    if (!introTl?.isActive()) compassDock(false);
    updateBanners(true);
    updateLandmarks(true);
  });

  // ---------- intro ----------
  const coast = $('#intro-coast path') as unknown as SVGPathElement;
  coast.setAttribute('d', geo.introCoast);
  playIntro(coast);
}

let introTl: gsap.core.Timeline | null = null;
let hintShown = false;
function hideHint() {
  if (!hintShown) return;
  hintShown = false;
  gsap.to('#hint', { opacity: 0, duration: 0.6 });
}

function playIntro(coast: SVGPathElement) {
  const sealife = $('#sealife');
  const finish = () => {
    app.intro = null;
    labelIntro.cont = 1; labelIntro.all = 1;
    coast.style.opacity = '0';
    app.dirty = true;
  };
  if (app.reduced) {
    gsap.set(['#sea', '#seek'], { opacity: 1 });
    showAllNow();
    finish();
    compassDock(false);
    gsap.fromTo(['#stage', '#sea'], { opacity: 0 }, { opacity: 1, duration: 0.6 });
    gsap.to('#hint', { opacity: 1, duration: 0.6, delay: 0.3 });
    hintShown = true;
    return;
  }
  const len = coast.getTotalLength();
  gsap.set(coast, { strokeDasharray: len, strokeDashoffset: len, opacity: 1 });
  app.intro = { soak: CONTINENTS.map(() => ({ cx: 0, cy: 0, r: 0 })), peaks: 0 };
  labelIntro.cont = 0; labelIntro.all = 0;
  gsap.set(sealife, { opacity: 0 });
  const soakCenters: [number, number, number][] = [
    [-100, 45, 520], [-62, -15, 430], [15, 50, 380], [20, 5, 520], [90, 45, 760], [135, -25, 420],
  ];
  const mob = app.mobile;
  const tl = gsap.timeline({ onUpdate: () => { app.dirty = true; }, onComplete: finish });
  introTl = tl;
  tl.to(coast, { strokeDashoffset: 0, duration: 1.0, ease: 'power2.inOut' }, 0);
  tl.to('#sea', { opacity: 1, duration: 0.7 }, 0.8);
  soakCenters.forEach(([lon, lat, r], i) => {
    const s = app.intro!.soak![i];
    const [cx, cy] = project(lon, lat);
    s.cx = cx; s.cy = cy;
    tl.to(s, { r, duration: 0.6, ease: 'power2.inOut' }, 1.4 + (mob ? 0 : i * 0.12));
  });
  tl.add(() => { if (app.intro) app.intro.soak = null; }, 2.4);
  tl.to(coast, { opacity: 0, duration: 0.6 }, 2.2);
  tl.to(app.intro, { peaks: 1, duration: 1.2, ease: 'power1.inOut' }, 2.4);
  tl.to(labelIntro, { cont: 1, all: 1, duration: 0.8, ease: 'power2.out' }, 2.5);
  stampIn(tl, 2.9);
  tl.add(compassDock(true)!, 3.5);
  tl.to(sealife, { opacity: 1, duration: 0.8 }, 3.6);
  tl.to('#seek', { opacity: 1, duration: 0.6 }, 3.7);
  tl.add(() => { hintShown = true; }, 4.0);
  tl.to('#hint', { opacity: 1, duration: 0.8 }, 4.0);
  tl.eventCallback('onComplete', () => {
    finish();
    // when skipped, make sure the end state is complete
    gsap.set(['#sea', '#seek', sealife], { opacity: 1 });
    if (!hintShown) { hintShown = true; gsap.to('#hint', { opacity: 1, duration: 0.5 }); }
    compassDock(false);
    lmEls.forEach((el) => gsap.set(el.btn, { opacity: 1 }));
  });
  void lk;
}

boot().catch((err) => {
  console.error(err);
  $('#hint').textContent = 'The map could not be loaded. Check your connection and reload the page.';
  gsap.set('#hint', { opacity: 1 });
});
void setView; void closeRealm; void BH;
if (import.meta.env.DEV) (window as unknown as { __app: typeof app }).__app = app;
if (import.meta.env.DEV) (window as unknown as { __peaks: () => number }).__peaks = () => peaks.length;
if (import.meta.env.DEV) Object.assign(window, { __open: openRealm, __hit: hitTest });
if (import.meta.env.DEV) Object.assign(window, { __go: (lon: number, lat: number, k: number) => { setView(viewAt(project(lon, lat), k)); renderAll(); } });
