// Canvas mirror of src/styles/tokens.css.
export const C = {
  parch100: '#ecdcae', parch200: '#ddc38c', parch300: '#c9a466', parch400: '#ad8445',
  parchBurn: '#6b4520', parchChar: '#2e1a09', landBare: '#cdb98f',
  sea300: '#93a39c', sea400: '#7d8f8c', sea500: '#66787a', seaHatch: '#3f4c4a', shoreHalo: '#b8bfac',
  washEdge: '#2f3d12',
  riverFill: '#b9c3bd', riverEdge: '#56645f', lakeFill: '#c2cbc4',
  peakLit: '#dcb871', peakShade: '#8a5a2b', peakInk: '#4a2e14', peakSnow: '#f1ecdc',
  ink900: '#24160a', ink800: '#3a2812', ink700: '#4b3519', ink600: '#5e4523', ink500: '#6f5733',
  borderInk: 'rgba(58,40,18,.38)',
  gilt100: '#f6e2a0', gilt300: '#e8c35a', gilt500: '#c99536', gilt700: '#8a6420', gilt900: '#4a3312',
  labelGilt: '#f3dea6',
} as const;

export type Climate = 'temperate' | 'tropical' | 'mediterranean' | 'steppe' | 'arid' | 'boreal' | 'highland' | 'polar';
export const WASH: Record<Climate, [string, string]> = {
  temperate: ['#6e8f2c', '#93ae3f'],
  tropical: ['#3f6a27', '#5d8a35'],
  mediterranean: ['#c8952f', '#ddb04c'],
  steppe: ['#b3a23e', '#cdbb55'],
  arid: ['#d6bd82', '#e6d29e'],
  boreal: ['#4f6a45', '#6a8458'],
  highland: ['#9a7a45', '#b8955a'],
  polar: ['#cfd0be', '#e6e6d8'],
};

/** Washes pushed a little more saturated for the selected realm, so pale climates still read against drained paper. */
export const WASH_SEL: Partial<Record<Climate, [string, string]>> = {
  arid: ['#e0c27a', '#f0d898'],
  mediterranean: ['#d4962a', '#e8b448'],
  steppe: ['#bca52e', '#d6c050'],
  polar: ['#d8d8c0', '#f0eee0'],
};
export const washCol = (cl: Climate, i: 0 | 1, sel = false) => (sel && WASH_SEL[cl]?.[i]) || WASH[cl][i];
