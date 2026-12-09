// The compass rose: it is the loader (draws itself in ink), then shrinks into the corner as the reset button.
import { ART } from '../geo';

export function compassSVG() {
  // the ink ring still draws itself while the loader runs; the hand-inked rose fades in over it
  const ticks = Array.from({ length: 48 }, (_, i) => {
    const a = (i * Math.PI) / 24;
    const r1 = 66, r2 = i % 3 ? 68 : 70;
    return `M${(Math.cos(a) * r1).toFixed(2)} ${(Math.sin(a) * r1).toFixed(2)}L${(Math.cos(a) * r2).toFixed(2)} ${(Math.sin(a) * r2).toFixed(2)}`;
  }).join('');
  return `<svg viewBox="-75 -78 150 152" aria-hidden="true">
    <g class="c-ink" fill="none" stroke="#4b3519" stroke-width="1.1">
      <circle r="66" pathLength="1"/>
      <path d="${ticks}" pathLength="1" stroke-width=".8"/>
    </g>
    <g class="c-fill">
      <g class="c-needle"><image href="${ART}compass.webp" x="-61" y="-75" width="122" height="140"/></g>
    </g>
  </svg>`;
}
