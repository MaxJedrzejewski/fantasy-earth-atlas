// Paper caption slip above a landmark: hover shows it, click pins it and adds the legend link.
import { gsap } from 'gsap';
import { app } from '../app';
import type { Landmark } from '../types/landmark';
import type { LmEl } from './landmarks';
import { realms } from '../geo';

let slip: HTMLElement;
let current: LmEl | null = null;
export let pinned: LmEl | null = null;
let showTimer = 0;
let onRead: (iso3: string) => void = () => {};

export function initCaption(el: HTMLElement, read: (iso3: string) => void) {
  slip = el;
  onRead = read;
  slip.addEventListener('click', (e) => e.stopPropagation());
}

function fill(lm: Landmark, withLink: boolean) {
  const title = realms[lm.iso3]?.title ?? lm.iso3;
  slip.innerHTML = `<span class="cap-name">${lm.name}</span><span class="cap-line">${lm.caption}</span>` +
    (withLink ? `<button type="button" class="cap-link">Read the legend of ${title}</button>` : '');
  slip.querySelector('.cap-link')?.addEventListener('click', (e) => { e.stopPropagation(); const iso = lm.iso3; unpin(); onRead(iso); });
}

export function hoverCaption(lm: Landmark | null, el?: LmEl) {
  if (pinned) return;
  clearTimeout(showTimer);
  if (!lm || !el) { hide(); return; }
  showTimer = window.setTimeout(() => { fill(lm, false); show(el); }, 120);
}

function show(el: LmEl) {
  current = el;
  slip.hidden = false;
  position();
  gsap.fromTo(slip, { opacity: 0 }, { opacity: 1, duration: app.reduced ? 0.12 : 0.16 });
}
function hide() {
  current = null;
  gsap.to(slip, { opacity: 0, duration: 0.12, onComplete: () => { if (!current) slip.hidden = true; } });
}

export function pin(el: LmEl) {
  pinned = el;
  fill(el.lm, true);
  show(el);
  slip.querySelector<HTMLButtonElement>('.cap-link')?.focus({ preventScroll: true });
}
export function unpin() {
  if (!pinned) return false;
  const btn = pinned.btn;
  pinned = null;
  hide();
  if (document.activeElement && slip.contains(document.activeElement)) btn.focus({ preventScroll: true });
  return true;
}

export function position() {
  if (!current || slip.hidden) return;
  const el = current;
  if (!el.shown) { slip.style.visibility = 'hidden'; return; }
  slip.style.visibility = 'visible';
  const w = slip.offsetWidth, h = slip.offsetHeight;
  let x = el.x - w / 2;
  x = Math.max(12, Math.min(app.W - w - 12, x));
  let y = el.y - el.size * 0.9 - 10 - h;
  let below = false;
  if (y < 10) { y = el.y + 14; below = true; }
  slip.style.transform = `translate(${x}px, ${y}px) rotate(-2deg)`;
  slip.classList.toggle('below', below);
  slip.style.setProperty('--tail', `${el.x - x}px`);
}
