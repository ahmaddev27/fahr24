import { beforeEach, describe, expect, it } from 'vitest';
import { clearOfferStore, findQuote, rememberCompare } from './offerStore';
import { quoteIdParam, requestIdParam, resolveOffer } from './offerParam';

describe('offer screen param handling (F-03)', () => {
  beforeEach(clearOfferStore);

  it('accepts a single non-empty id only', () => {
    expect(quoteIdParam('taxi:1')).toBe('taxi:1');
    expect(quoteIdParam(undefined)).toBeNull();
    expect(quoteIdParam('')).toBeNull();
    expect(quoteIdParam(['a', 'b'])).toBeNull();
  });

  it('resolves an unknown id to nothing', () => {
    expect(findQuote(quoteIdParam('unknown'))).toBeNull();
  });

  it('ignores a forged quote payload passed as the id', () => {
    rememberCompare({
      requestId: 'r',
      retrievedAt: '2026-12-15T10:30:45Z',
      options: [],
      warnings: [],
    });
    const forged = JSON.stringify({ quoteId: 'x', providerId: 'bolt', source: 'DEEP_LINK' });
    expect(findQuote(quoteIdParam(forged))).toBeNull();
  });

  it('reads the request id as a single non-empty string only', () => {
    expect(requestIdParam('r1')).toBe('r1');
    expect(requestIdParam(undefined)).toBeNull();
    expect(requestIdParam('')).toBeNull();
    expect(requestIdParam(['a'])).toBeNull();
  });

  describe('resolveOffer', () => {
    const stored = (requestId: string) =>
      rememberCompare({
        requestId,
        retrievedAt: '2026-12-15T10:30:45Z',
        options: [
          {
            quoteId: 'taxi:t1',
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
          },
        ],
        warnings: [],
      });

    it('passes when request id and quote id both match', () => {
      stored('new');
      expect(resolveOffer('taxi:t1', 'new')?.quoteId).toBe('taxi:t1');
    });

    it('refuses a stale request id even when the quote id exists in the newer search', () => {
      stored('new');
      expect(resolveOffer('taxi:t1', 'old')).toBeNull();
    });

    it('refuses a missing request id', () => {
      stored('new');
      expect(resolveOffer('taxi:t1', undefined)).toBeNull();
    });

    it('refuses an unknown quote id', () => {
      stored('new');
      expect(resolveOffer('nope', 'new')).toBeNull();
    });
  });
});
