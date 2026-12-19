import { describe, expect, it } from 'vitest';
import { canSwap, swapEnds, type SearchEnds } from './swap';

const ends: SearchEnds = {
  input: { pickupLat: '52.5', pickupLng: '13.4', destLat: '48.1', destLng: '11.5' },
  labels: { pickup: 'A', destination: 'B' },
};

describe('swapEnds', () => {
  it('exchanges coordinates and labels', () => {
    expect(swapEnds(ends)).toEqual({
      input: { pickupLat: '48.1', pickupLng: '11.5', destLat: '52.5', destLng: '13.4' },
      labels: { pickup: 'B', destination: 'A' },
    });
  });

  it('keeps the sort choice', () => {
    const result = swapEnds({ ...ends, input: { ...ends.input, sortBy: 'price' } });
    expect(result.input.sortBy).toBe('price');
  });
});

describe('canSwap', () => {
  it('needs both ends filled', () => {
    expect(canSwap(ends.input)).toBe(true);
    expect(canSwap({ ...ends.input, destLat: '' })).toBe(false);
    expect(canSwap({ ...ends.input, pickupLng: ' ' })).toBe(false);
  });
});
