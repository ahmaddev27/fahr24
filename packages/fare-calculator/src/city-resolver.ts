import type { Coordinates, TariffCityKey } from '@fahr24/contracts';
import { CITY_BOUNDARIES, type CityBoundary, type LngLat } from './city-boundaries';

/**
 * Resolves a pickup point to a supported city key, or null when outside every
 * service area. Outside is a normal outcome (no taxi option), never an error.
 * Pure: no I/O and no logging, so coordinates can never leak.
 * Points exactly on a polygon edge or vertex count as inside.
 */
export function resolveCity(
  pickup: Coordinates,
  boundaries: readonly CityBoundary[] = CITY_BOUNDARIES,
): TariffCityKey | null {
  if (!Number.isFinite(pickup.lat) || !Number.isFinite(pickup.lng)) return null;
  const point: LngLat = [pickup.lng, pickup.lat];
  return boundaries.find((b) => containsPoint(b.polygon, point))?.city ?? null;
}

function containsPoint(polygon: readonly LngLat[], point: LngLat): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i]!;
    const b = polygon[j]!;
    if (isOnSegment(a, b, point)) return true;
    if (crossesRay(a, b, point)) inside = !inside;
  }
  return inside;
}

function crossesRay(a: LngLat, b: LngLat, [x, y]: LngLat): boolean {
  if (a[1] > y === b[1] > y) return false;
  return x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0];
}

function isOnSegment(a: LngLat, b: LngLat, [x, y]: LngLat): boolean {
  const cross = (x - a[0]) * (b[1] - a[1]) - (y - a[1]) * (b[0] - a[0]);
  if (cross !== 0) return false;
  return (
    x >= Math.min(a[0], b[0]) &&
    x <= Math.max(a[0], b[0]) &&
    y >= Math.min(a[1], b[1]) &&
    y <= Math.max(a[1], b[1])
  );
}
