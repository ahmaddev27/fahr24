import type { Coordinates } from '@fahr24/contracts';

/** Two points closer than this are treated as the same place (GPS jitter, rounding). */
export const SAME_ADDRESS_EPSILON_METERS = 30;

const EARTH_RADIUS_METERS = 6_371_000;
const toRadians = (degrees: number): number => (degrees * Math.PI) / 180;

export function distanceMeters(a: Coordinates, b: Coordinates): number {
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(a.lat)) * Math.cos(toRadians(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function isSameAddress(
  pickup: Coordinates | null,
  destination: Coordinates | null,
  epsilonMeters: number = SAME_ADDRESS_EPSILON_METERS,
): boolean {
  if (!pickup || !destination) return false;
  return distanceMeters(pickup, destination) <= epsilonMeters;
}
