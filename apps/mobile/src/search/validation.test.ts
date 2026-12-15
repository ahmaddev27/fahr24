import { describe, expect, it } from 'vitest';
import { parseCoordinate, validateSearch, type SearchInput } from './validation';

const valid: SearchInput = {
  pickupLat: '52.52',
  pickupLng: '13,405',
  destLat: '52.5',
  destLng: '13.3',
};

describe('validateSearch', () => {
  it('builds a CompareRequest, accepting decimal commas', () => {
    expect(validateSearch(valid)).toEqual({
      ok: true,
      request: {
        pickup: { lat: 52.52, lng: 13.405 },
        destination: { lat: 52.5, lng: 13.3 },
      },
    });
  });

  it('passes sortBy through', () => {
    const result = validateSearch({ ...valid, sortBy: 'pickupEta' });
    expect(result.ok && result.request.sortBy).toBe('pickupEta');
  });

  it('flags empty and non-numeric fields (empty is not 0)', () => {
    expect(validateSearch({ ...valid, pickupLat: '', destLng: 'abc' })).toEqual({
      ok: false,
      invalid: ['pickupLat', 'destLng'],
    });
  });

  it('flags out-of-range coordinates via the contract', () => {
    expect(validateSearch({ ...valid, pickupLat: '91', destLng: '-181' })).toEqual({
      ok: false,
      invalid: ['pickupLat', 'destLng'],
    });
  });

  it('parseCoordinate rejects Infinity and blanks', () => {
    expect(parseCoordinate('  ')).toBeNull();
    expect(parseCoordinate('Infinity')).toBeNull();
    expect(parseCoordinate(' 1,5 ')).toBe(1.5);
  });
});
