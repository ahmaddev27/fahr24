import type { Quote } from '@fahr24/contracts';
import { describe, expect, it } from 'vitest';
import { createI18n } from '../i18n/i18n';
import { describeOfferDetail, formatValidFrom, parseQuoteParam } from './offerDetail';

const taxi: Quote = {
  quoteId: 'taxi:berlin-1',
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
  disclaimer: 'The meter decides the final fare.',
  bookingUrl: null,
  tariff: {
    versionId: 'berlin-1',
    sourceUrl: 'https://example.org/tarif',
    validFrom: '2026-04-01',
    validTo: null,
  },
};

const launch: Quote = {
  ...taxi,
  quoteId: 'launch:1',
  providerId: 'uber-launch',
  productName: 'Uber',
  fare: null,
  source: 'APP_LAUNCH',
  disclaimer: null,
  bookingUrl: 'https://m.uber.com/',
  tariff: undefined,
};

const en = createI18n('en');

describe('describeOfferDetail', () => {
  it('shows min, max, factors, disclaimer and tariff provenance for a taxi range', () => {
    const view = describeOfferDetail(taxi, 'en', en);
    expect(view.fare).toEqual({ min: '€18.50', max: '€24.00' });
    expect(view.includedFactors.length).toBeGreaterThan(0);
    expect(view.excludedFactors.length).toBeGreaterThan(0);
    expect(view.disclaimer).toBe('The meter decides the final fare.');
    expect(view.tariff).toEqual({
      sourceUrl: 'https://example.org/tarif',
      validFrom: '2026-04-01',
    });
    expect(view.explanation).toBeNull();
  });

  it('never shows a fare range for a null-fare app-launch option', () => {
    const view = describeOfferDetail(launch, 'en', en);
    expect(view.fare).toBeNull();
    expect(view.includedFactors).toEqual([]);
    expect(view.excludedFactors).toEqual([]);
    expect(view.explanation).toMatch(/provider app/i);
    expect(view.link).toBe('https://m.uber.com/');
    expect(view.tariff).toBeNull();
  });

  it('does not turn UNKNOWN availability into AVAILABLE', () => {
    expect(describeOfferDetail(taxi, 'en', en).availability).toBe('Availability unknown');
  });

  it('renders ETA as unavailable instead of inventing one', () => {
    expect(describeOfferDetail(taxi, 'en', en).eta).toBe('Not available');
  });
});

describe('formatValidFrom', () => {
  it('renders ISO dates per locale', () => {
    expect(formatValidFrom('2026-04-01', 'de')).toBe('01.04.2026');
    expect(formatValidFrom('2026-04-01', 'en')).toBe('2026-04-01');
  });
  it('returns unparseable input unchanged', () => {
    expect(formatValidFrom('soon', 'de')).toBe('soon');
  });
});

describe('parseQuoteParam', () => {
  it('round-trips a valid quote', () => {
    expect(parseQuoteParam(JSON.stringify(taxi))?.quoteId).toBe('taxi:berlin-1');
  });
  it('rejects garbage and invalid shapes', () => {
    expect(parseQuoteParam('')).toBeNull();
    expect(parseQuoteParam('{not json')).toBeNull();
    expect(parseQuoteParam(JSON.stringify({ quoteId: 'x' }))).toBeNull();
  });
});
