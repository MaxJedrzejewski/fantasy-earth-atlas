// "Seek a realm": country names (titles + map names) and landmark names, top 5, arrows + Enter.
import { realms, landmarks } from '../geo';
import type { Landmark } from '../types/landmark';

type Item = { kind: 'realm'; iso: string; label: string; keys: string[] } | { kind: 'landmark'; lm: Landmark; label: string; sub: string; keys: string[] };
const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();

export function initSearch(onRealm: (iso: string) => void, onLandmark: (lm: Landmark) => void) {
  const input = document.getElementById('seek-input') as HTMLInputElement;
  const list = document.getElementById('seek-results') as HTMLUListElement;
  const items: Item[] = [];
  for (const [iso, r] of Object.entries(realms)) {
    const keys = [...new Set([r.title, r.name].map(norm))];
    items.push({ kind: 'realm', iso, label: r.title, keys });
  }
  for (const lm of landmarks) {
    const t = realms[lm.iso3]?.title ?? lm.iso3;
    items.push({ kind: 'landmark', lm, label: lm.name, sub: t, keys: [norm(lm.name)] });
  }
  let results: Item[] = [];
  let active = -1;

  const score = (it: Item, q: string) => {
    let best = 0;
    for (const k of it.keys) {
      if (k === q) best = Math.max(best, 4);
      else if (k.startsWith(q)) best = Math.max(best, 3);
      else if (k.split(' ').some((w) => w.startsWith(q))) best = Math.max(best, 2);
      else if (q.length > 2 && k.includes(q)) best = Math.max(best, 1);
    }
    return best;
  };

  const render = () => {
    list.innerHTML = '';
    if (!input.value.trim()) { close(); return; }
    if (!results.length) {
      list.innerHTML = `<li class="none" role="option" aria-disabled="true">No realm by that name on this map.</li>`;
    }
    results.forEach((it, i) => {
      const li = document.createElement('li');
      li.id = `seek-opt-${i}`;
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', String(i === active));
      li.innerHTML = it.kind === 'realm' ? it.label : `${it.label}<small>${it.sub}</small>`;
      li.addEventListener('pointerdown', (e) => { e.preventDefault(); pick(i); });
      list.appendChild(li);
    });
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    input.setAttribute('aria-activedescendant', active >= 0 ? `seek-opt-${active}` : '');
  };
  const close = () => { list.hidden = true; input.setAttribute('aria-expanded', 'false'); active = -1; };
  const pick = (i: number) => {
    const it = results[i];
    if (!it) return;
    input.value = '';
    close();
    input.blur();
    if (it.kind === 'realm') onRealm(it.iso); else onLandmark(it.lm);
  };

  input.addEventListener('input', () => {
    const q = norm(input.value);
    results = q ? items.map((it) => ({ it, s: score(it, q) })).filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s || a.it.label.length - b.it.label.length).slice(0, 5).map((x) => x.it) : [];
    active = results.length ? 0 : -1;
    render();
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (results.length) { active = (active + 1) % results.length; render(); } }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (results.length) { active = (active - 1 + results.length) % results.length; render(); } }
    else if (e.key === 'Enter') { e.preventDefault(); pick(Math.max(0, active)); }
    else if (e.key === 'Escape') { e.stopPropagation(); input.value = ''; close(); input.blur(); }
  });
  input.addEventListener('blur', () => setTimeout(close, 120));
  return { isOpen: () => !list.hidden };
}
