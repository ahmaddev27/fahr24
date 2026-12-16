import { describe, it, expect } from 'vitest';
import { Quote } from '@fahr24/contracts';
import {
  DemoProvider,
  DemoProviderDisabledError,
  assertDemoProviderAllowed,
  createDemoProviderIfEnabled,
} from './demo-provider';

const input = {
  pickup: { lat: 52.52, lng: 13.405 },
  destination: { lat: 52.5, lng: 13.45 },
};
const now = () => new Date('2026-12-15T10:00:00.000Z');
const dev = { FAHR24_ENABLE_DEMO_PROVIDER: 'true', NODE_ENV: 'development' };

describe('demo provider gate', () => {
  it('refuses under production even when the flag is true', () => {
    const env = { FAHR24_ENABLE_DEMO_PROVIDER: 'true', NODE_ENV: 'production' };
    expect(() => assertDemoProviderAllowed(env)).toThrow(DemoProviderDisabledError);
    expect(() => createDemoProviderIfEnabled(env)).toThrow(DemoProviderDisabledError);
  });

  it('does not register when the flag is unset', () => {
    expect(createDemoProviderIfEnabled({ NODE_ENV: 'development' })).toBeUndefined();
    expect(
      createDemoProviderIfEnabled({
        NODE_ENV: 'development',
        FAHR24_ENABLE_DEMO_PROVIDER: 'false',
      }),
    ).toBeUndefined();
    expect(() => assertDemoProviderAllowed({ NODE_ENV: 'development' })).toThrow(
      DemoProviderDisabledError,
    );
  });

  it('does not throw in production when the flag is unset', () => {
    expect(createDemoProviderIfEnabled({ NODE_ENV: 'production' })).toBeUndefined();
  });

  it('works in dev and test when the flag is true', () => {
    expect(createDemoProviderIfEnabled(dev)?.id).toBe('demo');
    expect(createDemoProviderIfEnabled({ ...dev, NODE_ENV: 'test' })?.id).toBe('demo');
  });

  it('refuses to construct directly under production', () => {
    const env = { FAHR24_ENABLE_DEMO_PROVIDER: 'true', NODE_ENV: 'production' };
    expect(() => new DemoProvider(env)).toThrow(DemoProviderDisabledError);
  });
});

describe('DemoProvider quotes', () => {
  const provider = new DemoProvider(dev, now);

  it('is deterministic for the same input', async () => {
    expect(await provider.quote(input)).toEqual(await provider.quote(input));
  });

  it('returns valid quotes labelled DEMO with retrievedAt', async () => {
    const quotes = await provider.quote(input);
    expect(quotes.length).toBeGreaterThan(0);
    for (const q of quotes) {
      expect(Quote.safeParse(q).success).toBe(true);
      expect(q.source).toBe('DEMO');
      expect(q.providerId).toBe('demo');
      expect(q.retrievedAt).toBe('2026-12-15T10:00:00.000Z');
      expect(q.productName.toLowerCase()).toContain('demo');
    }
  });

  it('uses integer EUR cents and never makes UNKNOWN available', async () => {
    const quotes = await provider.quote(input);
    for (const q of quotes) {
      if (q.fare) {
        expect(q.fare.currency).toBe('EUR');
        expect(Number.isInteger(q.fare.minAmountCents)).toBe(true);
        expect(Number.isInteger(q.fare.maxAmountCents)).toBe(true);
      }
      if (q.availability !== 'AVAILABLE') expect(q.fare).toBeNull();
    }
    expect(quotes.some((q) => q.availability === 'UNKNOWN')).toBe(true);
  });

  it('declares capabilities consistent with its quotes', () => {
    const caps = provider.capabilities();
    expect(caps.liveQuotes).toBe(false);
    expect(caps.fareEstimate).toBe(true);
  });
});
