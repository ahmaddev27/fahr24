import { describe, it, expect } from 'vitest';
import type { TaxiTariffVersion } from '@fahr24/contracts';
import { calculateFareRange } from './index';

// SYNTHETIC tariff for city "testville". Not a real tariff.
function tariff(overrides: Partial<TaxiTariffVersion> = {}): TaxiTariffVersion {
  return {
    id: 'testville-synthetic-1',
    city: 'testville',
    currency: 'EUR',
    sourceUrl: 'https://example.test/tariff',
    retrievedAt: '2026-12-16T00:00:00Z',
    validFrom: '2026-01-01',
    validUntil: null,
    baseFareCents: 400,
    distanceTiers: [
      { uptoMeters: 5000, centsPerKm: 200 },
      { uptoMeters: 15000, centsPerKm: 180 },
      { uptoMeters: null, centsPerKm: 150 },
    ],
    waitingCentsPerHour: 3000,
    minimumFareCents: 800,
    surcharges: [
      { code: 'ALWAYS_FEE', label: 'Always', cents: 50, appliesWhen: 'always' },
      { code: 'NIGHT_FEE', label: 'Night', cents: 100, appliesWhen: 'night' },
    ],
    rangeAssumptions: { maxWaitingShareBps: 1000, distanceUncertaintyBps: 500 },
    ...overrides,
  };
}

const route = (distanceMeters: number, durationSeconds = 0) => ({
  distanceMeters,
  durationSeconds,
});
const range = (t: TaxiTariffVersion, d: number, s = 0) => {
  const r = calculateFareRange(t, route(d, s));
  return [r.minCents, r.maxCents];
};

describe('calculateFareRange', () => {
  it('single tier within first band, with waiting and inflation', () => {
    // min 400+600+50=1050; max 400+630(3150m)+50+50 wait=1130
    expect(range(tariff(), 3000, 600)).toEqual([1050, 1130]);
  });

  it('applies tiers across multiple bands', () => {
    // 5000*200 + 5000*180 = 1900
    expect(
      range(
        tariff({ rangeAssumptions: { maxWaitingShareBps: 0, distanceUncertaintyBps: 0 } }),
        10000,
      ),
    ).toEqual([2350, 2350]);
    // + 5000*150 over 15km: 1e6+1.8e6+7.5e5 = 3550 at 20km
    expect(calculateFareRange(tariff(), route(20000)).minCents).toBe(4000);
  });

  it('exact tier boundary stays in the lower tier', () => {
    expect(calculateFareRange(tariff(), route(5000)).minCents).toBe(1450);
  });

  it('inflation can push max across a tier boundary', () => {
    // 4800m -> 5040m: 1e6 + 40*180 = 1007200 -> 1007
    expect(range(tariff(), 4800)).toEqual([1410, 1457]);
  });

  it('floors both bounds at the minimum fare', () => {
    expect(range(tariff(), 500, 60)).toEqual([800, 800]);
  });

  it('zero distance and duration gives the minimum fare', () => {
    const r = calculateFareRange(tariff(), route(0, 0));
    expect([r.minCents, r.maxCents]).toEqual([800, 800]);
  });

  it('zero distance with base above minimum returns base plus always surcharges', () => {
    expect(range(tariff({ minimumFareCents: 0 }), 0)).toEqual([450, 450]);
  });

  it('waiting adds to the upper bound only', () => {
    const t = tariff({
      baseFareCents: 0,
      minimumFareCents: 0,
      surcharges: [],
      distanceTiers: [{ uptoMeters: null, centsPerKm: 0 }],
      rangeAssumptions: { maxWaitingShareBps: 10000, distanceUncertaintyBps: 0 },
      waitingCentsPerHour: 3600,
    });
    expect(range(t, 0, 3600)).toEqual([0, 3600]);
    expect(range(t, 0, 1800)).toEqual([0, 1800]);
  });

  it('basis-point inflation on a single open-ended tier', () => {
    const t = tariff({
      baseFareCents: 0,
      minimumFareCents: 0,
      surcharges: [],
      waitingCentsPerHour: 0,
      distanceTiers: [{ uptoMeters: null, centsPerKm: 100 }],
      rangeAssumptions: { maxWaitingShareBps: 0, distanceUncertaintyBps: 10000 },
    });
    expect(range(t, 10000)).toEqual([1000, 2000]);
  });

  it('rounds half up once at the end', () => {
    const base = {
      baseFareCents: 0,
      minimumFareCents: 0,
      surcharges: [],
      waitingCentsPerHour: 0,
      rangeAssumptions: { maxWaitingShareBps: 0, distanceUncertaintyBps: 0 },
    };
    const half = tariff({ ...base, distanceTiers: [{ uptoMeters: null, centsPerKm: 500 }] });
    expect(range(half, 1)).toEqual([1, 1]); // 0.5 -> 1
    const third = tariff({ ...base, distanceTiers: [{ uptoMeters: null, centsPerKm: 333 }] });
    expect(range(third, 1)).toEqual([0, 0]); // 0.333 -> 0
    expect(range(third, 1501)).toEqual([500, 500]); // 499.833 -> 500
  });

  it("includes only 'always' surcharges and exposes them in the breakdown", () => {
    const r = calculateFareRange(tariff({ minimumFareCents: 0 }), route(0));
    expect(r.breakdown.alwaysSurchargesCents).toBe(50);
    const none = calculateFareRange(tariff({ minimumFareCents: 0, surcharges: [] }), route(0));
    expect(none.minCents).toBe(400);
  });

  it('keeps max >= min >= minimumFare and integers over a sweep', () => {
    const t = tariff();
    for (let d = 0; d <= 60000; d += 997) {
      const r = calculateFareRange(t, route(d, (d / 10) | 0));
      expect(Number.isInteger(r.minCents) && Number.isInteger(r.maxCents)).toBe(true);
      expect(r.minCents).toBeGreaterThanOrEqual(800);
      expect(r.maxCents).toBeGreaterThanOrEqual(r.minCents);
    }
  });

  it('rejects negative or fractional route metrics', () => {
    expect(() => calculateFareRange(tariff(), route(-1))).toThrow(RangeError);
    expect(() => calculateFareRange(tariff(), route(1.5))).toThrow(RangeError);
    expect(() => calculateFareRange(tariff(), route(1, -5))).toThrow(RangeError);
  });
});

describe('breakdown reconciliation', () => {
  function reconcile(t: TaxiTariffVersion, meters: number, seconds: number) {
    const r = calculateFareRange(t, { distanceMeters: meters, durationSeconds: seconds });
    const b = r.breakdown;
    const floor = t.minimumFareCents;
    const min = Math.max(floor, b.baseCents + b.distanceMinCents + b.alwaysSurchargesCents);
    const max = Math.max(
      min,
      floor,
      b.baseCents + b.distanceMaxCents + b.alwaysSurchargesCents + b.waitingMaxCents,
    );
    return { r, min, max };
  }

  it('carries the tariff minimum fare and reconciles when the minimum applies', () => {
    const { r, min, max } = reconcile(tariff(), 100, 60);
    expect(r.breakdown.minimumFareCents).toBe(800);
    expect(
      r.breakdown.baseCents + r.breakdown.distanceMinCents + r.breakdown.alwaysSurchargesCents,
    ).toBeLessThan(800);
    expect(r.minCents).toBe(800);
    expect(r.minCents).toBe(min);
    expect(r.maxCents).toBe(max);
  });

  it('reconciles when the minimum fare does not apply', () => {
    const { r, min, max } = reconcile(tariff(), 20000, 1800);
    expect(r.breakdown.minimumFareCents).toBe(800);
    expect(r.minCents).toBeGreaterThan(800);
    expect(r.minCents).toBe(min);
    expect(r.maxCents).toBe(max);
  });
});
