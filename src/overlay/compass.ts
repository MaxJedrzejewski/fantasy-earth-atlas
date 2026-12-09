// The compass rose: it is the loader (draws itself in ink), then shrinks into the corner as the reset button.
const R = 60;
function star(n: number, r1: number, r2: number, rot = 0) {
  const pts: string[] = [];
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? r2 : r1;
    const a = rot + (i * Math.PI) / n - Math.PI / 2;
    pts.push(`${(Math.cos(a) * r).toFixed(2)},${(Math.sin(a) * r).toFixed(2)}`);
  }
  return pts.join(' ');
}
function halves(n: number, r1: number, r2: number, rot: number) {
  // each point as two triangles: lit (left) and shade (right)
  let lit = '', shade = '';
  for (let i = 0; i < n; i++) {
    const a = rot + (i * 2 * Math.PI) / n - Math.PI / 2;
    const tip = [Math.cos(a) * r1, Math.sin(a) * r1];
    const l = [Math.cos(a - Math.PI / n) * r2, Math.sin(a - Math.PI / n) * r2];
    const r = [Math.cos(a + Math.PI / n) * r2, Math.sin(a + Math.PI / n) * r2];
    lit += `M0 0L${tip[0].toFixed(2)} ${tip[1].toFixed(2)}L${l[0].toFixed(2)} ${l[1].toFixed(2)}Z`;
    shade += `M0 0L${tip[0].toFixed(2)} ${tip[1].toFixed(2)}L${r[0].toFixed(2)} ${r[1].toFixed(2)}Z`;
  }
  return { lit, shade };
}
export function compassSVG() {
  const big = halves(4, R, R * 0.16, 0);
  const small = halves(4, R * 0.62, R * 0.12, Math.PI / 4);
  const ticks = Array.from({ length: 32 }, (_, i) => {
    const a = (i * Math.PI) / 16;
    const r1 = R * 0.78, r2 = i % 4 ? R * 0.74 : R * 0.7;
    return `M${(Math.cos(a) * r1).toFixed(2)} ${(Math.sin(a) * r1).toFixed(2)}L${(Math.cos(a) * r2).toFixed(2)} ${(Math.sin(a) * r2).toFixed(2)}`;
  }).join('');
  return `<svg viewBox="-75 -78 150 152" aria-hidden="true">
    <g class="c-ink" fill="none" stroke="#4b3519" stroke-width="1.2">
      <circle r="${R * 0.82}" pathLength="1"/><circle r="${R * 0.78}" pathLength="1" stroke-width=".7"/>
      <path d="${ticks}" pathLength="1" stroke-width=".8"/>
      <polygon points="${star(16, R * 0.5, R * 0.42)}" pathLength="1" stroke-width=".5" opacity=".6"/>
    </g>
    <g class="c-fill">
      <path d="${small.lit}" fill="#ecdcae" stroke="#4b3519" stroke-width=".9" stroke-linejoin="round"/>
      <path d="${small.shade}" fill="#ad8445" stroke="#4b3519" stroke-width=".9" stroke-linejoin="round"/>
      <g class="c-needle">
        <path d="${big.lit}" fill="#ecdcae" stroke="#3a2812" stroke-width="1.1" stroke-linejoin="round"/>
        <path d="${big.shade}" fill="#6f5733" stroke="#3a2812" stroke-width="1.1" stroke-linejoin="round"/>
        <circle r="3.4" fill="#ecdcae" stroke="#3a2812" stroke-width="1"/>
      </g>
      <text y="-66" text-anchor="middle" class="c-n">N</text>
    </g>
  </svg>`;
}
