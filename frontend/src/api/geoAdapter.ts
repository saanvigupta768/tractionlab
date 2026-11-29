/**
 * geoAdapter.ts — Geographic helpers and country coordinate mappings.
 * All metrics (views, signups, price clicks, waitlist rate) are computed server-side
 * from real events logged in the database.
 */

export interface CountryCoordinate {
  code: string;
  name: string;
  region: string;
  lat: number;
  lon: number;
}

export const COUNTRY_NAMES: Record<string, { name: string; region: string }> = {
  US: { name: 'United States', region: 'North America' },
  IN: { name: 'India', region: 'Asia-Pacific' },
  GB: { name: 'United Kingdom', region: 'Europe' },
  DE: { name: 'Germany', region: 'Europe' },
  FR: { name: 'France', region: 'Europe' },
  CA: { name: 'Canada', region: 'North America' },
  AU: { name: 'Australia', region: 'Asia-Pacific' },
  SG: { name: 'Singapore', region: 'Asia-Pacific' },
  JP: { name: 'Japan', region: 'Asia-Pacific' },
  NL: { name: 'Netherlands', region: 'Europe' },
  BR: { name: 'Brazil', region: 'Latin America' },
  ES: { name: 'Spain', region: 'Europe' },
  IT: { name: 'Italy', region: 'Europe' },
  SE: { name: 'Sweden', region: 'Europe' },
  CH: { name: 'Switzerland', region: 'Europe' },
  AE: { name: 'United Arab Emirates', region: 'Middle East' },
  IL: { name: 'Israel', region: 'Middle East' },
  KR: { name: 'South Korea', region: 'Asia-Pacific' },
};

export const getCountryName = (code: string): string => {
  return COUNTRY_NAMES[code.toUpperCase()]?.name || code.toUpperCase();
};

export const getCountryRegion = (code: string): string => {
  return COUNTRY_NAMES[code.toUpperCase()]?.region || 'Global';
};
import type { CountryIntelligence } from '../types';

// Real per-country data comes from the API. This is intentionally empty
// (no fake country statistics); globe components must handle an empty map.
export const GEO_DATA: Record<string, CountryIntelligence> = {};