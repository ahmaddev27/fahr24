import type { Coordinates } from '@fahr24/contracts';
import type { QuickFill } from './favoritesController';

export type FillTarget = 'pickup' | 'destination';

export interface FillRequest extends QuickFill {
  target: FillTarget;
}

type RouteParams = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined): string =>
  (Array.isArray(value) ? value[0] : value) ?? '';

export function isFillTarget(value: string): value is FillTarget {
  return value === 'pickup' || value === 'destination';
}

/** Which field a favorites pick should fill; anything unknown means the destination. */
export function targetFromParam(value: string | string[] | undefined): FillTarget {
  const text = first(value);
  return isFillTarget(text) ? text : 'destination';
}

/** Route params that carry a quick-fill back to the search screen. `fillAt` makes repeat fills distinct. */
export function toFillParams(
  target: FillTarget,
  fill: QuickFill,
  now: number,
): Record<string, string> {
  return {
    fillTarget: target,
    fillLat: String(fill.coordinates.lat),
    fillLng: String(fill.coordinates.lng),
    fillName: fill.address,
    fillAt: String(now),
  };
}

function toCoordinates(latText: string, lngText: string): Coordinates | null {
  if (latText === '' || lngText === '') return null;
  const lat = Number(latText);
  const lng = Number(lngText);
  const valid = Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
  return Number.isFinite(lat) && Number.isFinite(lng) && valid ? { lat, lng } : null;
}

/** Returns null for missing or malformed params, so a bad deep link never fills the search. */
export function parseFillParams(params: RouteParams): (FillRequest & { at: string }) | null {
  const target = first(params.fillTarget);
  const coordinates = toCoordinates(first(params.fillLat), first(params.fillLng));
  if (!isFillTarget(target) || coordinates === null) return null;
  return { target, coordinates, address: first(params.fillName), at: first(params.fillAt) };
}
