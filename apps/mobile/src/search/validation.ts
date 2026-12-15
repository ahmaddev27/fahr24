import { CompareRequest } from '@fahr24/contracts';

export type SearchField = 'pickupLat' | 'pickupLng' | 'destLat' | 'destLng';
export type SortBy = 'price' | 'pickupEta';

export interface SearchInput {
  pickupLat: string;
  pickupLng: string;
  destLat: string;
  destLng: string;
  sortBy?: SortBy;
}

export type SearchValidation =
  { ok: true; request: CompareRequest } | { ok: false; invalid: SearchField[] };

const FIELDS: SearchField[] = ['pickupLat', 'pickupLng', 'destLat', 'destLng'];

/** Accepts "52.52" and "52,52"; rejects empty or non-numeric text (Number("") would be 0). */
export function parseCoordinate(text: string): number | null {
  const normalised = text.trim().replace(',', '.');
  if (normalised === '') return null;
  const value = Number(normalised);
  return Number.isFinite(value) ? value : null;
}

export function validateSearch(input: SearchInput): SearchValidation {
  const parsed = FIELDS.map((field) => [field, parseCoordinate(input[field])] as const);
  const missing = parsed.filter(([, value]) => value === null).map(([field]) => field);
  if (missing.length > 0) return { ok: false, invalid: missing };

  const n = Object.fromEntries(parsed) as Record<SearchField, number>;
  const result = CompareRequest.safeParse({
    pickup: { lat: n.pickupLat, lng: n.pickupLng },
    destination: { lat: n.destLat, lng: n.destLng },
    ...(input.sortBy ? { sortBy: input.sortBy } : {}),
  });
  if (result.success) return { ok: true, request: result.data };
  return { ok: false, invalid: invalidFields(result.error.issues) };
}

function invalidFields(issues: { path: PropertyKey[] }[]): SearchField[] {
  const fields = new Set<SearchField>();
  for (const { path } of issues) {
    const [where, axis] = path;
    if (where === 'pickup') fields.add(axis === 'lat' ? 'pickupLat' : 'pickupLng');
    if (where === 'destination') fields.add(axis === 'lat' ? 'destLat' : 'destLng');
  }
  return fields.size > 0 ? [...fields] : FIELDS;
}
