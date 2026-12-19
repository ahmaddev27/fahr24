import { describe, it, expect } from 'vitest';
import {
  Availability,
  CompareRequest,
  CompareResponse,
  Coordinates,
  ErrorEnvelope,
  Fare,
  FareBreakdown,
  fareRangeFromBreakdown,
  PriceKind,
  Quote,
  QuoteSource,
} from './index';

const fare = { currency: 'EUR', kind: 'RANGE', minAmountCents: 1500, maxAmountCents: 2100 };
const quote = {
  quoteId: 'q1',
  providerId: 'taxi-berlin',
  productId: 'taxi',
  productName: 'Taxi',
  availability: 'AVAILABLE',
  fare,
  pickupEtaMinutes: 4,
  tripDurationSeconds: 900,
  source: 'TAXI_TARIFF',
  retrievedAt: '2026-12-15T10:00:00.000Z',
  expiresAt: null,
  disclaimer: null,
  bookingUrl: null,
};
const point = { lat: 52.52, lng: 13.405 };

describe('Coordinates', () => {
  it('accepts valid and boundary values', () => {
    expect(Coordinates.safeParse(point).success).toBe(true);
    expect(Coordinates.safeParse({ lat: -90, lng: 180 }).success).toBe(true);
  });
  it('rejects out-of-range and missing fields', () => {
    expect(Coordinates.safeParse({ lat: 91, lng: 0 }).success).toBe(false);
    expect(Coordinates.safeParse({ lat: 0, lng: -181 }).success).toBe(false);
    expect(Coordinates.safeParse({ lat: 0 }).success).toBe(false);
  });
});

describe('enums', () => {
  it('accept valid values', () => {
    expect(Availability.safeParse('UNKNOWN').success).toBe(true);
    expect(QuoteSource.safeParse('DEEP_LINK').success).toBe(true);
    expect(PriceKind.safeParse('ESTIMATE').success).toBe(true);
  });
  it('reject bad values, including removed USER_PROVIDED', () => {
    expect(Availability.safeParse('MAYBE').success).toBe(false);
    expect(QuoteSource.safeParse('USER_PROVIDED').success).toBe(false);
    expect(PriceKind.safeParse('EXACT').success).toBe(false);
  });
});

describe('Fare', () => {
  it('accepts valid fare and equal min/max', () => {
    expect(Fare.safeParse(fare).success).toBe(true);
    expect(Fare.safeParse({ ...fare, kind: 'FIXED', maxAmountCents: 1500 }).success).toBe(true);
  });
  it('rejects negative, fractional, max<min, wrong currency', () => {
    expect(Fare.safeParse({ ...fare, minAmountCents: -1 }).success).toBe(false);
    expect(Fare.safeParse({ ...fare, minAmountCents: 10.5 }).success).toBe(false);
    expect(Fare.safeParse({ ...fare, maxAmountCents: 100 }).success).toBe(false);
    expect(Fare.safeParse({ ...fare, currency: 'USD' }).success).toBe(false);
  });
});

describe('Quote', () => {
  it('accepts a valid quote, null fare, and tariff', () => {
    expect(Quote.safeParse(quote).success).toBe(true);
    expect(Quote.safeParse({ ...quote, fare: null, pickupEtaMinutes: null }).success).toBe(true);
    const tariff = {
      versionId: 'berlin-2025-01',
      sourceUrl: 'https://example.org/tariff',
      validFrom: '2025-01-01',
      validTo: null,
    };
    expect(Quote.safeParse({ ...quote, tariff }).success).toBe(true);
  });
  it('rejects bad enum, non-ISO date, non-url bookingUrl, missing field', () => {
    expect(Quote.safeParse({ ...quote, availability: 'MAYBE' }).success).toBe(false);
    expect(Quote.safeParse({ ...quote, retrievedAt: 'yesterday' }).success).toBe(false);
    expect(Quote.safeParse({ ...quote, bookingUrl: 'not a url' }).success).toBe(false);
    expect(Quote.safeParse({ ...quote, pickupEtaMinutes: -1 }).success).toBe(false);
    expect(Quote.safeParse({ ...quote, source: undefined }).success).toBe(false);
  });
  it('accepts optional appStoreUrls and rejects bad ones', () => {
    const urls = {
      ios: 'https://apps.apple.com/de/app/id1',
      android: 'https://play.google.com/store/apps/details?id=a',
    };
    expect(Quote.safeParse({ ...quote, appStoreUrls: urls }).success).toBe(true);
    expect(Quote.safeParse(quote).success).toBe(true);
    expect(Quote.safeParse({ ...quote, appStoreUrls: { ...urls, ios: 'nope' } }).success).toBe(
      false,
    );
  });
  it('rejects invalid tariff dates and url', () => {
    const tariff = {
      versionId: 'v',
      sourceUrl: 'https://e.org',
      validFrom: '2025-01-01',
      validTo: null,
    };
    expect(
      Quote.safeParse({ ...quote, tariff: { ...tariff, validFrom: '01/01/2025' } }).success,
    ).toBe(false);
    expect(Quote.safeParse({ ...quote, tariff: { ...tariff, sourceUrl: 'nope' } }).success).toBe(
      false,
    );
  });
});

describe('CompareRequest', () => {
  it('accepts with and without sortBy', () => {
    expect(CompareRequest.safeParse({ pickup: point, destination: point }).success).toBe(true);
    expect(
      CompareRequest.safeParse({ pickup: point, destination: point, sortBy: 'pickupEta' }).success,
    ).toBe(true);
  });
  it('rejects bad sortBy, bad coordinate, missing destination', () => {
    expect(
      CompareRequest.safeParse({ pickup: point, destination: point, sortBy: 'name' }).success,
    ).toBe(false);
    expect(
      CompareRequest.safeParse({ pickup: { lat: 99, lng: 0 }, destination: point }).success,
    ).toBe(false);
    expect(CompareRequest.safeParse({ pickup: point }).success).toBe(false);
  });
});

describe('CompareResponse', () => {
  const res = {
    requestId: 'r1',
    retrievedAt: '2026-12-15T10:00:00Z',
    options: [quote],
    warnings: [],
  };
  it('accepts valid', () => {
    expect(CompareResponse.safeParse(res).success).toBe(true);
  });
  it('accepts an optional route summary and rejects a malformed one', () => {
    const route = { distanceMeters: 8200, durationSeconds: 1260 };
    expect(CompareResponse.safeParse({ ...res, route }).success).toBe(true);
    expect(CompareResponse.safeParse({ ...res, route: null }).success).toBe(true);
    expect(
      CompareResponse.safeParse({ ...res, route: { distanceMeters: -1, durationSeconds: 1 } })
        .success,
    ).toBe(false);
  });
  it('rejects non-ISO date, invalid option, missing warnings', () => {
    expect(CompareResponse.safeParse({ ...res, retrievedAt: 'now' }).success).toBe(false);
    expect(
      CompareResponse.safeParse({ ...res, options: [{ ...quote, source: 'X' }] }).success,
    ).toBe(false);
    expect(CompareResponse.safeParse({ ...res, warnings: undefined }).success).toBe(false);
  });
});

describe('ErrorEnvelope', () => {
  it('accepts with and without details', () => {
    expect(
      ErrorEnvelope.safeParse({ error: { code: 'X', message: 'm' }, requestId: 'r' }).success,
    ).toBe(true);
    expect(
      ErrorEnvelope.safeParse({
        error: { code: 'X', message: 'm', details: { a: 1 } },
        requestId: 'r',
      }).success,
    ).toBe(true);
  });
  it('rejects missing requestId and missing message', () => {
    expect(ErrorEnvelope.safeParse({ error: { code: 'X', message: 'm' } }).success).toBe(false);
    expect(ErrorEnvelope.safeParse({ error: { code: 'X' }, requestId: 'r' }).success).toBe(false);
  });
});

describe('FareBreakdown', () => {
  const breakdown = {
    baseCents: 400,
    distanceMinCents: 1000,
    distanceMaxCents: 1100,
    alwaysSurchargesCents: 50,
    waitingMaxCents: 120,
    minimumFareCents: 800,
  };
  const tariff = {
    versionId: 'v1',
    sourceUrl: 'https://example.org/tarif',
    validFrom: '2026-04-01',
    validTo: null,
  };

  it('parses a valid breakdown on a quote tariff', () => {
    expect(FareBreakdown.safeParse(breakdown).success).toBe(true);
    const parsed = Quote.safeParse({ ...quote, tariff: { ...tariff, breakdown } });
    expect(parsed.success && parsed.data.tariff?.breakdown).toEqual(breakdown);
  });
  it('rejects a negative value', () => {
    expect(FareBreakdown.safeParse({ ...breakdown, baseCents: -1 }).success).toBe(false);
  });
  it('rejects a fractional value', () => {
    expect(FareBreakdown.safeParse({ ...breakdown, waitingMaxCents: 1.5 }).success).toBe(false);
  });
  it('still parses a quote without a breakdown', () => {
    expect(Quote.safeParse({ ...quote, tariff }).success).toBe(true);
  });

  describe('fareRangeFromBreakdown', () => {
    it('adds the parts for min and max', () => {
      expect(fareRangeFromBreakdown(breakdown)).toEqual({ minCents: 1450, maxCents: 1670 });
    });
    it('lifts min and max to the minimum fare', () => {
      const r = fareRangeFromBreakdown({ ...breakdown, minimumFareCents: 2000 });
      expect(r).toEqual({ minCents: 2000, maxCents: 2000 });
    });
    it('gives max equal to min when distance min equals max and nothing waits', () => {
      const flat = { ...breakdown, distanceMaxCents: 1000, waitingMaxCents: 0 };
      expect(fareRangeFromBreakdown(flat)).toEqual({ minCents: 1450, maxCents: 1450 });
    });
  });
});
