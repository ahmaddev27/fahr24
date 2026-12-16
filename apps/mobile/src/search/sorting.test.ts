import type { Quote } from '@fahr24/contracts';
import { describe, expect, it } from 'vitest';
import { initialSort, kindLabelKey, sortOptions, toggleSort } from './sorting';

function make(
  id: string,
  cents: number | null,
  eta: number | null,
  kind: 'FIXED' | 'RANGE' | 'ESTIMATE' = 'FIXED',
): Quote {
  return {
    quoteId: id,
    providerId: 'p',
    productId: id,
    productName: id,
    availability: 'AVAILABLE',
    fare:
      cents === null
        ? null
        : { currency: 'EUR', kind, minAmountCents: cents, maxAmountCents: cents },
    pickupEtaMinutes: eta,
    tripDurationSeconds: 600,
    source: 'TAXI_TARIFF',
    retrievedAt: '2026-12-15T10:30:45Z',
    expiresAt: null,
    disclaimer: null,
    bookingUrl: null,
  };
}

const ids = (quotes: Quote[]) => quotes.map((q) => q.quoteId);

describe('sortOptions', () => {
  const options = [
    make('none', null, 1),
    make('high', 3000, 9),
    make('low', 1000, 5),
    make('mid', 2000, null),
  ];

  it('sorts by price ascending with unpriced options last', () => {
    expect(ids(sortOptions(options, 'price'))).toEqual(['low', 'mid', 'high', 'none']);
  });

  it('sorts by pickup ETA with unknown ETA last', () => {
    expect(ids(sortOptions(options, 'pickupEta'))).toEqual(['none', 'low', 'high', 'mid']);
  });

  it('does not mutate the input', () => {
    const copy = [...options];
    sortOptions(options, 'price');
    expect(options).toEqual(copy);
  });
});

describe('toggleSort / initialSort', () => {
  it('switches between price and pickupEta', () => {
    expect(toggleSort('price')).toBe('pickupEta');
    expect(toggleSort('pickupEta')).toBe('price');
  });

  it('defaults to price for missing or unknown values', () => {
    expect(initialSort('pickupEta')).toBe('pickupEta');
    expect(initialSort('price')).toBe('price');
    expect(initialSort('')).toBe('price');
    expect(initialSort('junk')).toBe('price');
  });
});

describe('kindLabelKey', () => {
  it.each(['FIXED', 'RANGE', 'ESTIMATE'] as const)('maps %s', (kind) => {
    expect(kindLabelKey(make('a', 100, 1, kind))).toBe(`results.kind.${kind}`);
  });

  it('returns null for a quote without fare', () => {
    expect(kindLabelKey(make('a', null, 1))).toBeNull();
  });
});
