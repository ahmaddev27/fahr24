import { beforeEach, describe, expect, it } from 'vitest';
import { clearOfferStore, findQuote, rememberCompare } from './offerStore';
import { quoteIdParam } from './offerParam';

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
});
