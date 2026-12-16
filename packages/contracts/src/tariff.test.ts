import { describe, it, expect } from 'vitest';
import { TaxiTariffVersion } from './index';

// SYNTHETIC, NON-OFFICIAL placeholder data. "testville" is not a real city and
// none of these numbers is a real tariff.
const synthetic = {
  id: 'testville-synthetic-v1',
  city: 'testville',
  currency: 'EUR',
  sourceUrl: 'https://example.invalid/synthetic-tariff',
  retrievedAt: '2026-01-01T00:00:00Z',
  validFrom: '2026-01-01',
  validUntil: null,
  baseFareCents: 100,
  distanceTiers: [
    { uptoMeters: 1000, centsPerKm: 200 },
    { uptoMeters: 5000, centsPerKm: 150 },
    { uptoMeters: null, centsPerKm: 100 },
  ],
  waitingCentsPerHour: 3000,
  minimumFareCents: 300,
  surcharges: [
    { code: 'BOOKING', label: 'Synthetic booking surcharge', cents: 50, appliesWhen: 'manual' },
  ],
  rangeAssumptions: { maxWaitingShareBps: 1500, distanceUncertaintyBps: 500 },
};

function omit<T extends object, K extends keyof T>(obj: T, key: K): Omit<T, K> {
  const rest: Partial<T> = { ...obj };
  delete rest[key];
  return rest as Omit<T, K>;
}

describe('TaxiTariffVersion', () => {
  it('parses a valid synthetic tariff', () => {
    expect(TaxiTariffVersion.parse(synthetic).city).toBe('testville');
  });

  it('allows validUntil omitted or set', () => {
    const rest = omit(synthetic, 'validUntil');
    expect(TaxiTariffVersion.safeParse(rest).success).toBe(true);
    expect(TaxiTariffVersion.safeParse({ ...synthetic, validUntil: '2026-12-31' }).success).toBe(
      true,
    );
  });

  it('rejects non-EUR currency', () => {
    expect(TaxiTariffVersion.safeParse({ ...synthetic, currency: 'USD' }).success).toBe(false);
  });

  it('rejects negative or fractional cents', () => {
    expect(TaxiTariffVersion.safeParse({ ...synthetic, baseFareCents: -1 }).success).toBe(false);
    expect(TaxiTariffVersion.safeParse({ ...synthetic, minimumFareCents: 1.5 }).success).toBe(
      false,
    );
    const bad = { ...synthetic, surcharges: [{ ...synthetic.surcharges[0], cents: -5 }] };
    expect(TaxiTariffVersion.safeParse(bad).success).toBe(false);
  });

  it('rejects missing provenance', () => {
    const noSource = omit(synthetic, 'sourceUrl');
    const noRetrieved = omit(synthetic, 'retrievedAt');
    expect(TaxiTariffVersion.safeParse(noSource).success).toBe(false);
    expect(TaxiTariffVersion.safeParse(noRetrieved).success).toBe(false);
    expect(TaxiTariffVersion.safeParse({ ...synthetic, sourceUrl: 'not-a-url' }).success).toBe(
      false,
    );
  });

  it('rejects invalid dates and validUntil before validFrom', () => {
    expect(TaxiTariffVersion.safeParse({ ...synthetic, validFrom: '01.01.2026' }).success).toBe(
      false,
    );
    expect(TaxiTariffVersion.safeParse({ ...synthetic, retrievedAt: 'yesterday' }).success).toBe(
      false,
    );
    expect(TaxiTariffVersion.safeParse({ ...synthetic, validUntil: '2025-12-31' }).success).toBe(
      false,
    );
  });

  it('rejects unordered or equal tier thresholds', () => {
    const unordered = [
      { uptoMeters: 5000, centsPerKm: 200 },
      { uptoMeters: 1000, centsPerKm: 150 },
      { uptoMeters: null, centsPerKm: 100 },
    ];
    const equal = [
      { uptoMeters: 1000, centsPerKm: 200 },
      { uptoMeters: 1000, centsPerKm: 150 },
      { uptoMeters: null, centsPerKm: 100 },
    ];
    expect(TaxiTariffVersion.safeParse({ ...synthetic, distanceTiers: unordered }).success).toBe(
      false,
    );
    expect(TaxiTariffVersion.safeParse({ ...synthetic, distanceTiers: equal }).success).toBe(false);
  });

  it('requires the last tier to be open-ended and only the last', () => {
    const closedLast = [{ uptoMeters: 1000, centsPerKm: 200 }];
    const nullMiddle = [
      { uptoMeters: null, centsPerKm: 200 },
      { uptoMeters: null, centsPerKm: 100 },
    ];
    expect(TaxiTariffVersion.safeParse({ ...synthetic, distanceTiers: closedLast }).success).toBe(
      false,
    );
    expect(TaxiTariffVersion.safeParse({ ...synthetic, distanceTiers: nullMiddle }).success).toBe(
      false,
    );
    expect(TaxiTariffVersion.safeParse({ ...synthetic, distanceTiers: [] }).success).toBe(false);
    const single = [{ uptoMeters: null, centsPerKm: 200 }];
    expect(TaxiTariffVersion.safeParse({ ...synthetic, distanceTiers: single }).success).toBe(true);
  });

  it('rejects duplicate surcharge codes and bad range assumptions', () => {
    const dup = { ...synthetic, surcharges: [synthetic.surcharges[0], synthetic.surcharges[0]] };
    expect(TaxiTariffVersion.safeParse(dup).success).toBe(false);
    const range = {
      ...synthetic,
      rangeAssumptions: { maxWaitingShareBps: 10_001, distanceUncertaintyBps: 0 },
    };
    expect(TaxiTariffVersion.safeParse(range).success).toBe(false);
  });
});
