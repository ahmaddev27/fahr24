import { fareRangeFromBreakdown, type FareBreakdown, type Quote } from '@fahr24/contracts';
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

const fareFor = (b: FareBreakdown): Quote['fare'] => {
  const { minCents, maxCents } = fareRangeFromBreakdown(b);
  return { currency: 'EUR', kind: 'RANGE', minAmountCents: minCents, maxAmountCents: maxCents };
};

describe('fare breakdown rows', () => {
  const parts: FareBreakdown = {
    baseCents: 400,
    distanceMinCents: 1000,
    distanceMaxCents: 1100,
    alwaysSurchargesCents: 50,
    waitingMaxCents: 120,
    minimumFareCents: 800,
  };
  const withParts = (b: Partial<FareBreakdown> = {}): Quote => ({
    ...taxi,
    fare: fareFor({ ...parts, ...b }),
    tariff: { ...taxi.tariff!, breakdown: { ...parts, ...b } },
  });
  const rows = (q: Quote, locale: 'en' | 'de' = 'en') =>
    describeOfferDetail(q, locale, createI18n(locale)).breakdown;

  it('shows every part with its amount, one sentence per row', () => {
    expect(rows(withParts())?.map((r) => r.text)).toEqual([
      'Base fare: €4.00',
      'Distance: €10.00 – €11.00',
      'Fixed surcharges: €0.50',
      'Waiting time: up to €1.20',
    ]);
  });

  it('formats German amounts and labels', () => {
    expect(rows(withParts(), 'de')?.map((r) => r.text)).toEqual([
      'Grundpreis: 4,00 €',
      'Strecke: 10,00 € – 11,00 €',
      'Feste Zuschläge: 0,50 €',
      'Wartezeit: bis 1,20 €',
    ]);
  });

  it('has no breakdown without one and keeps the label-only lists', () => {
    const view = describeOfferDetail(taxi, 'en', createI18n('en'));
    expect(view.breakdown).toBeNull();
    expect(view.includedFactors.length).toBeGreaterThan(0);
  });

  it('hides zero surcharges and zero waiting', () => {
    const texts = rows(withParts({ alwaysSurchargesCents: 0, waitingMaxCents: 0 }))?.map(
      (r) => r.text,
    );
    expect(texts).toEqual(['Base fare: €4.00', 'Distance: €10.00 – €11.00']);
  });

  it('shows a single distance value when min and max are equal', () => {
    const texts = rows(withParts({ distanceMaxCents: 1000 }))?.map((r) => r.text);
    expect(texts?.[1]).toBe('Distance: €10.00');
  });

  it('adds the minimum fare line only when it lifts the minimum', () => {
    const lifted = rows(withParts({ minimumFareCents: 2000 }))?.map((r) => r.text);
    expect(lifted?.at(-1)).toBe('Minimum fare applies: €20.00');
    expect(
      rows(withParts({ minimumFareCents: 1450 }))
        ?.map((r) => r.text)
        .join(),
    ).not.toContain('Minimum fare');
  });

  it('shows no breakdown for a non-range fare', () => {
    const q: Quote = { ...withParts(), fare: null };
    expect(rows(q)).toBeNull();
  });

  it('matches the quote fare, so rows are shown', () => {
    const q = withParts();
    expect(q.fare).toMatchObject({ minAmountCents: 1450, maxAmountCents: 1670 });
  });

  it('falls back to label-only lists when the breakdown contradicts the fare', () => {
    const q: Quote = { ...withParts({ baseCents: 500 }), fare: withParts().fare };
    const view = describeOfferDetail(q, 'en', createI18n('en'));
    expect(view.breakdown).toBeNull();
    expect(view.includedFactors.length).toBeGreaterThan(0);
    expect(view.excludedFactors[0]).toBe('Surcharges (e.g. luggage, extra passengers, night)');
  });

  it('words the excluded surcharges as other surcharges when a breakdown is shown', () => {
    const view = describeOfferDetail(withParts(), 'en', createI18n('en'));
    expect(view.excludedFactors[0]).toBe(
      'Other surcharges (e.g. luggage, extra passengers, night)',
    );
    const de = describeOfferDetail(withParts(), 'de', createI18n('de'));
    expect(de.excludedFactors[0]).toBe('Weitere Zuschläge (z. B. Gepäck, Zusatzpersonen, Nacht)');
  });
});
