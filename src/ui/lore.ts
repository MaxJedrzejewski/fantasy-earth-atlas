// The torn lore page: real country name, the author's text verbatim (written in ink line by line), seat of power, neighbours.
import { gsap } from 'gsap';
import { app } from '../app';
import { realms, landmarks } from '../geo';
import { WASH } from '../render/palette';
import type { LoreFile } from '../types/lore';

let lore: LoreFile | null = null;
export async function loadLore() {
  lore = (await import('../data/lore.json')).default as LoreFile;
}

const wrap = () => document.getElementById('lore-wrap')!;
const page = () => document.getElementById('lore')!;
const q = <T extends HTMLElement>(s: string) => page().querySelector<T>(s)!;
let writeTl: gsap.core.Timeline | null = null;
let onTravel: (iso: string) => void = () => {};
let onClose: () => void = () => {};
export const loreState = { open: false, expanded: false };

const tri = (dir: 'l' | 'r') => `<svg viewBox="0 0 9 10" aria-hidden="true"><path d="${dir === 'l' ? 'M8 1L1 5L8 9Z' : 'M1 1L8 5L1 9Z'}" fill="currentColor"/></svg>`;

export function initLore(travel: (iso: string) => void, close: () => void) {
  onTravel = travel;
  onClose = close;
  q<HTMLButtonElement>('.lore-close').addEventListener('click', () => onClose());
  page().addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('button')) return;
    finishWriting();
  });
  initSheetDrag();
}

export function fill(iso: string) {
  const r = realms[iso];
  const entry = lore?.entries[iso];
  const lm = landmarks.find((l) => l.iso3 === iso);
  q('.lore-icon').innerHTML = `<use href="#${lm ? lm.symbolId : 'castle-ink'}"${lm ? ' filter="url(#lm-halo)"' : ''}/>`;
  q('#lore-title').textContent = entry?.title ?? r?.title ?? iso;
  const body = q('.lore-body');
  if (entry) {
    const text = entry.description;
    const first = String.fromCodePoint(text.codePointAt(0)!);
    body.innerHTML = '';
    const p = document.createElement('p');
    const cap = document.createElement('span');
    cap.className = 'dropcap';
    cap.setAttribute('aria-hidden', 'true');
    cap.textContent = first;
    const rest = document.createElement('span');
    rest.className = 'rest';
    rest.setAttribute('aria-hidden', 'true');
    rest.textContent = text.slice(first.length);
    const sr = document.createElement('span');
    sr.className = 'sr-only';
    sr.textContent = text;
    p.append(cap, rest, sr);
    body.appendChild(p);
    const cl = r?.bands ? r.bands.stops[Math.floor(r.bands.stops.length / 2)][1] : r?.climate ?? 'temperate';
    body.style.setProperty('--cap', WASH[cl][0]);
  } else {
    body.innerHTML = `<p class="unwritten">This realm's legend has not yet been written.</p>`;
  }
  q('.lore-seat').textContent = r?.capital ? `Seat of power: ${r.capital}` : '';
  const nav = q('.lore-nav');
  nav.innerHTML = '';
  (r?.neighbours ?? []).forEach((n, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    const t = realms[n]?.title ?? n;
    b.innerHTML = i === 0 ? `${tri('l')} ${t}` : `${t} ${tri('r')}`;
    b.setAttribute('aria-label', `Travel to ${t}`);
    b.addEventListener('click', () => onTravel(n));
    nav.appendChild(b);
  });
  q('.lore-scroll').scrollTop = 0;
}

/** Split the paragraph into measured lines so each can be masked and "written". */
function prepareLines(): HTMLElement[] {
  const rest = page().querySelector<HTMLElement>('.lore-body .rest');
  if (!rest) return [];
  const text = rest.textContent ?? '';
  const words = text.split(/(\s+)/);
  rest.innerHTML = words.map((w) => (/^\s+$/.test(w) ? w : `<span class="w">${w}</span>`)).join('');
  const spans = [...rest.querySelectorAll<HTMLElement>('.w')];
  const lines: string[][] = [];
  let top = -1;
  let cur: string[] = [];
  const tops = spans.map((s) => s.offsetTop);
  spans.forEach((s, i) => {
    if (tops[i] !== top && cur.length) { lines.push(cur); cur = []; }
    top = tops[i];
    cur.push(s.textContent ?? '');
  });
  if (cur.length) lines.push(cur);
  rest.innerHTML = '';
  // Leading space of the first line sits right after the drop cap, as in the source text.
  const lead = /^\s/.test(text) ? ' ' : '';
  return lines.map((ws, i) => {
    const ln = document.createElement('span');
    ln.className = 'ln';
    ln.textContent = (i === 0 ? lead : '') + ws.join(' ');
    rest.appendChild(ln);
    return ln;
  });
}

export function writeInk() {
  writeTl?.kill();
  if (app.reduced) return;
  const lines = prepareLines();
  if (!lines.length) return;
  lines.forEach((l) => l.style.setProperty('--p', '0'));
  const total = lines.reduce((a, l) => a + (l.textContent?.length ?? 0), 0);
  const dur = Math.min(1.8, total / 900);
  writeTl = gsap.timeline({ onComplete: finishWriting });
  let t = 0;
  for (const l of lines) {
    const d = Math.max(0.12, ((l.textContent?.length ?? 0) / total) * dur);
    const st = { p: 0 };
    writeTl.to(st, { p: 1, duration: d, ease: 'none', onUpdate: () => l.style.setProperty('--p', String(st.p * 1.05)) }, t);
    t += 0.09;
  }
}

export function finishWriting() {
  if (!writeTl) return;
  writeTl.kill();
  writeTl = null;
  const rest = page().querySelector<HTMLElement>('.lore-body .rest');
  if (rest && rest.querySelector('.ln')) {
    // put the exact source text back so it reflows naturally
    const sr = page().querySelector<HTMLElement>('.lore-body .sr-only');
    const full = sr?.textContent ?? '';
    rest.textContent = full.slice(String.fromCodePoint(full.codePointAt(0)!).length);
  }
}

const isSheet = () => app.W < 768;
const SHEET_REST = () => window.innerHeight * 0.32;

export function pageIn(tl: gsap.core.Timeline, at: number) {
  tl.add(() => {
    wrap().hidden = false;
    loreState.open = true;
    loreState.expanded = false;
  }, at - 0.001);
  if (isSheet()) {
    tl.fromTo(wrap(), { y: window.innerHeight }, { y: SHEET_REST(), duration: app.reduced ? 0.2 : 0.48, ease: 'expo.out', immediateRender: false }, at);
  } else {
    tl.fromTo(page(), { x: 40, rotate: 1.8, opacity: 0 }, { x: 0, rotate: -0.6, opacity: 1, duration: app.reduced ? 0.2 : 0.5, ease: 'expo.out', immediateRender: false }, at);
  }
  tl.add(() => { q<HTMLElement>('#lore-title').focus({ preventScroll: true }); }, at + 0.05);
}

export function pageOut(): Promise<void> {
  finishWriting();
  loreState.open = false;
  return new Promise((res) => {
    const done = () => { wrap().hidden = true; res(); };
    if (isSheet()) gsap.to(wrap(), { y: window.innerHeight, duration: app.reduced ? 0.15 : 0.35, ease: 'power2.in', onComplete: done });
    else gsap.to(page(), { x: 60, rotate: 3, opacity: 0, duration: app.reduced ? 0.15 : 0.35, ease: 'power2.in', onComplete: done });
  });
}

/** realm-to-realm: fade the old text away, then refill */
export function swapOut(tl: gsap.core.Timeline) {
  finishWriting();
  tl.to(['.lore-scroll'], { opacity: 0, duration: 0.25 }, 0);
}
export function swapIn(tl: gsap.core.Timeline, iso: string, at: number) {
  tl.add(() => fill(iso), at - 0.01);
  tl.to(['.lore-scroll'], { opacity: 1, duration: 0.3 }, at);
  tl.add(() => { q<HTMLElement>('#lore-title').focus({ preventScroll: true }); }, at + 0.05);
}

function initSheetDrag() {
  const grip = q<HTMLElement>('.lore-grip');
  let startY = 0, startT = 0, dragging = false;
  grip.addEventListener('pointerdown', (e) => {
    dragging = true;
    startY = e.clientY;
    startT = Number(gsap.getProperty(wrap(), 'y'));
    grip.setPointerCapture(e.pointerId);
  });
  grip.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    gsap.set(wrap(), { y: Math.max(0, startT + e.clientY - startY) });
  });
  const end = (e: PointerEvent) => {
    if (!dragging) return;
    dragging = false;
    const y = startT + e.clientY - startY;
    const H = window.innerHeight;
    const visible = H * 0.9 - y;
    if (visible < H * 0.3) { onClose(); return; }
    const toTop = y < SHEET_REST() - 40 || (Math.abs(y - startT) < 4 && !loreState.expanded);
    loreState.expanded = toTop;
    gsap.to(wrap(), { y: toTop ? 0 : SHEET_REST(), duration: 0.35, ease: 'expo.out' });
  };
  grip.addEventListener('pointerup', end);
  grip.addEventListener('pointercancel', end);
}
