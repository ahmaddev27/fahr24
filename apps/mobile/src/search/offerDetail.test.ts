import type { Quote } from '@fahr24/contracts';
import { describe, expect, it } from 'vitest';
import { createI18n } from '../i18n/i18n';
import { describeOfferDetail, formatValidFrom } from './offerDetail';

const taxi: Quote = {
  quoteId: 'taxi:berlin-1',
  providerId: 'taxi',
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
  providerId: 'uber',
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
    expect(view.price).toBe('€18.50 – €24.00');
    expect(view.includedFactors.length).toBeGreaterThan(0);
    expect(view.excludedFactors.length).toBeGreaterThan(0);
    expect(view.disclaimer).toBe('The meter decides the final fare.');
    expect(view.tariff).toEqual({
      sourceUrl: 'https://example.org/tarif',
      validFrom: '2026-04-01',
      validTo: null,
    });
    expect(view.provider).toBe('Taxi');
    expect(view.explanation).toBeNull();
  });

  it('never shows a fare range for a null-fare app-launch option', () => {
    const view = describeOfferDetail(launch, 'en', en);
    expect(view).not.toHaveProperty('fare');
    expect(view.price).toBe('No price');
    expect(view.includedFactors).toEqual([]);
    expect(view.excludedFactors).toEqual([]);
    expect(view.explanation).toMatch(/provider app/i);
    expect(view.link).toBe('https://m.uber.com/');
    expect(view.tariff).toBeNull();
  });

  it('shows the range as price and Kein Preis, never 0 EUR, without a fare', () => {
    expect(describeOfferDetail(taxi, 'de', en).price).toBe('18,50 € – 24,00 €');
    expect(describeOfferDetail(launch, 'de', createI18n('de')).price).toBe('Kein Preis');
  });

  it('shows provider display names, never raw ids', () => {
    expect(describeOfferDetail(launch, 'en', en).provider).toBe('Uber');
    expect(describeOfferDetail({ ...launch, providerId: 'freenow' }, 'en', en).provider).toBe(
      'FREENOW',
    );
  });

  it('carries the tariff end date only when the data has one', () => {
    const ended = { ...taxi, tariff: { ...taxi.tariff!, validTo: '2027-03-31' } };
    expect(describeOfferDetail(ended, 'de', en).tariff?.validTo).toBe('31.03.2027');
    expect(describeOfferDetail(taxi, 'de', en).tariff?.validTo).toBeNull();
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

describe('F24-404: external links in a quote are https only', () => {
  const forged = (bookingUrl: string | null, sourceUrl = 'https://example.org/tarif'): Quote => ({
    ...taxi,
    bookingUrl,
    tariff: { ...taxi.tariff!, sourceUrl },
  });

  it.each([
    'javascript:alert(1)',
    'intent://scan/#Intent;scheme=zxing;end',
    'tel:+491234567',
    'sms:+491234567?body=hi',
    'file:///data/data/de.fahr24.app/databases',
    'http://m.uber.com/',
    'https://m.uber.com@evil.example/',
    'fahr24://offer',
  ])('drops %s as booking link and as tariff source', (url) => {
    const view = describeOfferDetail(forged(url, url), 'en', en);
    expect(view.link).toBeNull();
    expect(view.tariff?.sourceUrl).toBeNull();
  });

  it('keeps a plain https link', () => {
    const view = describeOfferDetail(forged('https://m.uber.com/'), 'en', en);
    expect(view.link).toBe('https://m.uber.com/');
    expect(view.tariff?.sourceUrl).toBe('https://example.org/tarif');
  });
});
