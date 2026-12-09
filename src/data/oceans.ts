// Original ocean names, with the real names shown beneath. minK = logical zoom from which they show.
export interface Ocean { name: string; real: string; lon: number; lat: number; size: number; minK: number; major?: boolean }
export const OCEANS: Ocean[] = [
  { name: 'The Grey Western Deep', real: 'North Atlantic Ocean', lon: -43, lat: 31, size: 1, minK: 1, major: true },
  { name: 'The Long Southern Water', real: 'South Atlantic Ocean', lon: -17, lat: -24, size: 1, minK: 1, major: true },
  { name: 'The Sea of Quiet Giants', real: 'North Pacific Ocean', lon: -138, lat: 21, size: 1, minK: 1, major: true },
  { name: 'The Endless Blue', real: 'South Pacific Ocean', lon: -128, lat: -20, size: 1, minK: 1, major: true },
  { name: 'The Monsoon Sea', real: 'Indian Ocean', lon: 77, lat: -14, size: 1, minK: 1, major: true },
  { name: 'The White Silence', real: 'Arctic Ocean', lon: -4, lat: 80.2, size: 0.8, minK: 1 },
  { name: 'The Howling Reach', real: 'Southern Ocean', lon: 40, lat: -50, size: 0.8, minK: 1 },
  { name: 'The Middle Sea', real: 'Mediterranean Sea', lon: 17.5, lat: 34.2, size: 0.62, minK: 2.2 },
  { name: 'The Sea of Wreckers', real: 'Caribbean Sea', lon: -74, lat: 14.6, size: 0.62, minK: 2.2 },
  { name: 'The Amber Sea', real: 'Baltic Sea', lon: 19.2, lat: 56.6, size: 0.55, minK: 3.4 },
];
export const CONTINENTS: { name: string; lon: number; lat: number }[] = [
  { name: 'North America', lon: -101, lat: 51 },
  { name: 'South America', lon: -60, lat: -14 },
  { name: 'Europe', lon: 22, lat: 55.5 },
  { name: 'Africa', lon: 19, lat: 3 },
  { name: 'Asia', lon: 92, lat: 52 },
  { name: 'Oceania', lon: 134, lat: -31 },
];
