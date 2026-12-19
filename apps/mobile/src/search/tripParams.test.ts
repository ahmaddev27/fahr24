import { describe, expect, it } from 'vitest';
import { hasTripCoordinates, parseTripParams } from './routeSummary';

describe('parseTripParams', () => {
  it('reads the first value of each param and defaults to empty strings', () => {
    const trip = parseTripParams({ pickupLat: ['52.5', 'x'], pickupLng: '13.4', destText: 'Hbf' });
    expect(trip).toEqual({
      pickupLat: '52.5',
      pickupLng: '13.4',
      destLat: '',
      destLng: '',
      pickupText: '',
      destText: 'Hbf',
    });
  });

  it('needs all four coordinates before copy or favorite are offered', () => {
    expect(hasTripCoordinates(parseTripParams({}))).toBe(false);
    const full = { pickupLat: '1', pickupLng: '2', destLat: '3', destLng: '4' };
    expect(hasTripCoordinates(parseTripParams(full))).toBe(true);
    expect(hasTripCoordinates(parseTripParams({ ...full, destLng: '' }))).toBe(false);
    expect(hasTripCoordinates(parseTripParams({ ...full, pickupLat: undefined }))).toBe(false);
  });
});
