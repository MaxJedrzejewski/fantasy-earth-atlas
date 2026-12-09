import type { Climate } from '../render/palette';
export interface Bands { axis: 'lat' | 'lon'; stops: [number, Climate][]; north?: { lat: number; climate: Climate } }
export interface Realm {
  name: string; title: string; continent: string; label: [number, number]; pop: number;
  capital: string | null; climate: Climate; bands?: Bands; neighbours: string[]; landmark?: string;
}
