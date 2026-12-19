import type { CompareResponse, Quote } from '@fahr24/contracts';
import { beforeEach, describe, expect, it } from 'vitest';
import { clearOfferStore, currentRequestId, findQuote, rememberCompare } from './offerStore';

const quote = (quoteId: string): Quote => ({
  quoteId,
  providerId: 'taxi-tariff',
  productId: 'taxi-tariff',
  productName: 'Taxi',
  availability: 'UNKNOWN',
  fare: { currency: 'EUR', kind: 'RANGE', minAmountCents: 1850, maxAmountCents: 2400 },
  pickupEtaMinutes: null,
  tripDurationSeconds: 900,
  source: 'TAXI_TARIFF',
  retrievedAt: '2026-12-15T10:30:45Z',
  expiresAt: null,
  disclaimer: null,
  bookingUrl: null,
});

const response = (requestId: string, ids: string[]): CompareResponse => ({
  requestId,
  retrievedAt: '2026-12-15T10:30:45Z',
  options: ids.map(quote),
  warnings: [],
});

describe('offerStore', () => {
  beforeEach(clearOfferStore);

  it('returns null for an id that was never stored', () => {
    expect(findQuote('forged:1')).toBeNull();
    expect(currentRequestId()).toBeNull();
  });

  it('finds a quote of the remembered response by id', () => {
    rememberCompare(response('r1', ['a', 'b']));
    expect(findQuote('b')?.quoteId).toBe('b');
    expect(currentRequestId()).toBe('r1');
  });

  it('replaces the previous response on each new compare', () => {
    rememberCompare(response('r1', ['a']));
    rememberCompare(response('r2', ['c']));
    expect(findQuote('a')).toBeNull();
    expect(findQuote('c')?.quoteId).toBe('c');
    expect(currentRequestId()).toBe('r2');
  });

  it('is bounded', () => {
    const ids = Array.from({ length: 200 }, (_, i) => `q${i}`);
    rememberCompare(response('r1', ids));
    expect(findQuote('q0')).not.toBeNull();
    expect(findQuote('q199')).toBeNull();
  });

  it('does not match inherited object keys', () => {
    rememberCompare(response('r1', ['a']));
    expect(findQuote('__proto__')).toBeNull();
    expect(findQuote('constructor')).toBeNull();
  });

  it('ignores a non-string id', () => {
    rememberCompare(response('r1', ['a']));
    expect(findQuote(undefined)).toBeNull();
    expect(findQuote('')).toBeNull();
  });
});
