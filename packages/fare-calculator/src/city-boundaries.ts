import type { TariffCityKey } from '@fahr24/contracts';

/**
 * Simplified service-area polygons for supported taxi cities (F24-206).
 *
 * These are coarse, hand-simplified outlines of the municipal boundaries, NOT
 * survey-grade geometry. They only decide "which tariff applies"; precision at
 * the city fringe is deliberately traded for a tiny, auditable data file.
 *
 * Vertices are [lng, lat] (GeoJSON order), WGS84, listed once (ring is closed
 * implicitly).
 */
export type LngLat = readonly [lng: number, lat: number];

export interface CityBoundary {
  readonly city: TariffCityKey;
  readonly polygon: readonly LngLat[];
  readonly sourceUrl: string;
  readonly retrievedAt: string;
}

export const CITY_BOUNDARIES: readonly CityBoundary[] = [
  {
    city: 'berlin',
    sourceUrl: 'https://www.openstreetmap.org/relation/62422',
    retrievedAt: '2026-12-16',
    polygon: [
      [13.09, 52.4],
      [13.2, 52.34],
      [13.4, 52.34],
      [13.56, 52.38],
      [13.76, 52.42],
      [13.76, 52.55],
      [13.62, 52.65],
      [13.4, 52.675],
      [13.25, 52.65],
      [13.09, 52.56],
    ],
  },
  {
    city: 'muenchen',
    sourceUrl: 'https://www.openstreetmap.org/relation/62428',
    retrievedAt: '2026-12-16',
    polygon: [
      [11.36, 48.1],
      [11.45, 48.06],
      [11.6, 48.06],
      [11.72, 48.1],
      [11.72, 48.2],
      [11.62, 48.25],
      [11.45, 48.25],
      [11.36, 48.18],
    ],
  },
];
