import type { Quote } from '@fahr24/contracts';
import { describe, expect, it } from 'vitest';
import { createI18n } from '../i18n/i18n';
import {
  describeQuote,
  formatEuroCents,
  formatFare,
  formatRetrievedAt,
  hasDemoData,
} from './presentation';

const quote: Quote = {
  quoteId: 'q1',
  providerId: 'demo-taxi',
  productId: 'p1',
  productName: 'Taxi',
  availability: 'AVAILABLE',
  fare: { currency: 'EUR', kind: 'ESTIMATE', minAmountCents: 1250, maxAmountCents: 1250 },
  pickupEtaMinutes: 4,
  tripDurationSeconds: 600,
  source: 'DEMO',
  retrievedAt: '2026-12-15T10:30:45Z',
  expiresAt: null,
  disclaimer: null,
  bookingUrl: null,
};

describe('price formatting', () => {
  it('formats integer cents without precision loss', () => {
    expect(formatEuroCents(5, 'en')).toBe('€0.05');
    expect(formatEuroCents(123456, 'de')).toBe('1.234,56 €');
    expect(formatEuroCents(100, 'de')).toBe('1,00 €');
  });

  it('formats single prices and ranges', () => {
    expect(formatFare(quote.fare, 'de')).toBe('12,50 €');
    const range = { ...quote.fare!, kind: 'RANGE' as const, maxAmountCents: 1800 };
    expect(formatFare(range, 'en')).toBe('€12.50 – €18.00');
  });

  it('returns null (no price) when fare is null', () => {
    expect(formatFare(null, 'de')).toBeNull();
  });
});

describe('describeQuote', () => {
  const en = createI18n('en');

  it('shows price, kind, ETA, availability and provenance', () => {
    const view = describeQuote(quote, 'en', en);
    expect(view).toMatchObject({
      provider: 'demo-taxi',
      kind: 'Estimate',
      price: '€12.50',
      eta: '4 min',
      availability: 'Available',
      source: 'DEMO',
      retrievedAt: '2026-12-15 10:30 UTC',
    });
  });

  it('shows No price and no kind when fare is null', () => {
    const view = describeQuote({ ...quote, fare: null }, 'en', en);
    expect(view.price).toBe('No price');
    expect(view.kind).toBeNull();
  });

  it('shows Not available when ETA is null, but 0 minutes stays 0', () => {
    expect(describeQuote({ ...quote, pickupEtaMinutes: null }, 'en', en).eta).toBe('Not available');
    expect(describeQuote({ ...quote, pickupEtaMinutes: 0 }, 'en', en).eta).toBe('0 min');
  });

  it('localises to German', () => {
    const view = describeQuote(
      { ...quote, fare: null, pickupEtaMinutes: null },
      'de',
      createI18n('de'),
    );
    expect(view.price).toBe('Kein Preis');
    expect(view.eta).toBe('Nicht verfügbar');
  });

  it('never renders UNKNOWN availability as available', () => {
    const view = describeQuote({ ...quote, availability: 'UNKNOWN' }, 'en', en);
    expect(view.availability).toBe('Availability unknown');
    expect(view.availability).not.toMatch(/^Available/);
  });
});

describe('describeQuote accessibilityLabel', () => {
  it('groups provider, product, price, ETA, availability and provenance in one label', () => {
    const view = describeQuote(quote, 'en', createI18n('en'));
    expect(view.accessibilityLabel).toBe(
      'demo-taxi, Taxi, €12.50, Estimate, Pickup in 4 min, Available, source DEMO, retrieved 2026-12-15 10:30 UTC',
    );
  });

  it('says no price, never invents one, and keeps UNKNOWN availability unknown', () => {
    const view = describeQuote(
      { ...quote, fare: null, pickupEtaMinutes: null, availability: 'UNKNOWN' },
      'de',
      createI18n('de'),
    );
    expect(view.accessibilityLabel).toContain('Kein Preis');
    expect(view.accessibilityLabel).toContain('Verfügbarkeit unbekannt');
    expect(view.accessibilityLabel).not.toMatch(/€/);
  });
});

describe('hasDemoData', () => {
  it('is true when any option is DEMO', () => {
    expect(hasDemoData([{ source: 'TAXI_TARIFF' }, { source: 'DEMO' }])).toBe(true);
  });
  it('is false otherwise, including for no options', () => {
    expect(hasDemoData([{ source: 'TAXI_TARIFF' }])).toBe(false);
    expect(hasDemoData([])).toBe(false);
  });
});

describe('formatRetrievedAt', () => {
  it('renders UTC explicitly and keeps unparsable input unchanged', () => {
    expect(formatRetrievedAt('2026-12-15T11:30:00+01:00')).toBe('2026-12-15 10:30 UTC');
    expect(formatRetrievedAt('garbage')).toBe('garbage');
  });
});
