import { describe, expect, it } from 'vitest';
import { distanceMeters, isSameAddress } from './sameAddress';

const alex = { lat: 52.5219, lng: 13.4132 };

describe('isSameAddress', () => {
  it('detects identical coordinates', () => {
    expect(isSameAddress(alex, { ...alex })).toBe(true);
  });

  it('detects near-identical coordinates within epsilon (~11 m)', () => {
    expect(isSameAddress(alex, { lat: alex.lat + 0.0001, lng: alex.lng })).toBe(true);
  });

  it('treats clearly different places as different', () => {
    expect(isSameAddress(alex, { lat: 52.5163, lng: 13.3777 })).toBe(false);
  });

  it('just outside epsilon is different (~55 m)', () => {
    expect(isSameAddress(alex, { lat: alex.lat + 0.0005, lng: alex.lng })).toBe(false);
  });

  it('honours a custom epsilon', () => {
    expect(isSameAddress(alex, { lat: alex.lat + 0.0005, lng: alex.lng }, 100)).toBe(true);
  });

  it('is false when either side is missing', () => {
    expect(isSameAddress(null, alex)).toBe(false);
    expect(isSameAddress(alex, null)).toBe(false);
  });
});

describe('distanceMeters', () => {
  it('is zero for the same point and about 111 km per degree of latitude', () => {
    expect(distanceMeters(alex, alex)).toBe(0);
    expect(distanceMeters({ lat: 0, lng: 0 }, { lat: 1, lng: 0 })).toBeCloseTo(111_195, -2);
  });
});
