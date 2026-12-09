// Burnt, torn sheet edge: a charred border whose inner edge is displaced by turbulence. Rebuilt on resize only.
import { app } from '../app';

export function buildFrame(el: HTMLElement) {
  const W = app.W, H = app.H;
  const b = app.mobile ? 16 : 26;
  const seed = 7;
  el.innerHTML = `
  <svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">
    <defs>
      <filter id="burn" x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="3" seed="${seed}" result="n"/>
        <feDisplacementMap in="SourceGraphic" in2="n" scale="28" xChannelSelector="R" yChannelSelector="G"/>
      </filter>
      <filter id="burnRim" x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="3" seed="${seed}" result="n"/>
        <feDisplacementMap in="SourceGraphic" in2="n" scale="28" xChannelSelector="R" yChannelSelector="G" result="d"/>
        <feGaussianBlur in="d" stdDeviation="6"/>
      </filter>
      <linearGradient id="curl" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#ecdcae"/><stop offset=".55" stop-color="#c9a466"/><stop offset="1" stop-color="#6b4520"/>
      </linearGradient>
    </defs>
    <path fill-rule="evenodd" fill="#6b4520" opacity=".75" filter="url(#burnRim)"
      d="M-60 -60H${W + 60}V${H + 60}H-60Z M${b + 10} ${b + 10}V${H - b - 10}H${W - b - 10}V${b + 10}Z"/>
    <path fill-rule="evenodd" fill="#2e1a09" filter="url(#burn)"
      d="M-60 -60H${W + 60}V${H + 60}H-60Z M${b} ${b}V${H - b}H${W - b}V${b}Z"/>
    <path d="M${b - 4} ${b + 34}Q${b + 6} ${b + 10} ${b + 34} ${b - 4}L${b + 10} ${b + 6}Z" fill="url(#curl)" stroke="#2e1a09" stroke-width="1" opacity=".95"/>
    <path d="M${W - b + 4} ${H - b - 30}Q${W - b - 6} ${H - b - 8} ${W - b - 30} ${H - b + 4}L${W - b - 8} ${H - b - 6}Z" fill="url(#curl)" stroke="#2e1a09" stroke-width="1" opacity=".95"/>
  </svg>`;
}
