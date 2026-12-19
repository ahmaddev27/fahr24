import { TaxiTariffVersion } from '@fahr24/contracts';
import { calculateFareRange } from '@fahr24/fare-calculator';
import { describe, expect, it } from 'vitest';
import { MUENCHEN_TARIFF_VERSIONS } from './muenchen';

const byId = (id: string): TaxiTariffVersion => {
  const found = MUENCHEN_TARIFF_VERSIONS.find((v) => v.id === id);
  if (!found) throw new Error(`missing version ${id}`);
  return found;
};

const dayAfter = (isoDate: string): string => {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
};

describe('MUENCHEN_TARIFF_VERSIONS', () => {
  it('parses every version with the TaxiTariffVersion schema', () => {
    for (const version of MUENCHEN_TARIFF_VERSIONS) {
      expect(TaxiTariffVersion.safeParse(version).success).toBe(true);
    }
  });

  it('uses city "muenchen", ids muenchen-<validFrom> and official stadt.muenchen.de sources', () => {
    for (const v of MUENCHEN_TARIFF_VERSIONS) {
      expect(v.city).toBe('muenchen');
      expect(v.id).toBe(`muenchen-${v.validFrom}`);
      expect(v.sourceUrl).toMatch(
        /^https:\/\/stadt\.muenchen\.de\/rathaus\/stadtrecht\/vorschrift\/410\//,
      );
    }
  });

  it('is contiguous and non-overlapping, with only the newest version open-ended', () => {
    const sorted = [...MUENCHEN_TARIFF_VERSIONS].sort((a, b) =>
      a.validFrom.localeCompare(b.validFrom),
    );
    sorted.forEach((v, i) => {
      const next = sorted[i + 1];
      if (!next) return expect(v.validUntil ?? null).toBeNull();
      expect(v.validUntil).toBe(
        // the day before the next version takes effect
        new Date(Date.parse(`${next.validFrom}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10),
      );
      expect(dayAfter(v.validUntil as string)).toBe(next.validFrom);
    });
  });

  it('models no fixed airport fare as a surcharge (they are flagged exclusions)', () => {
    for (const v of MUENCHEN_TARIFF_VERSIONS) {
      expect(v.surcharges.filter((s) => s.appliesWhen === 'airport')).toEqual([]);
    }
  });
});

/**
 * Golden cases. All numbers are derived by hand from the Taxitarifordnung (see
 * docs/tariffs/muenchen/README.md), NOT copied from calculator output.
 *
 * Calculator reminder: MIN = max(minimum, base + dist(d)); MAX = max(MIN,
 * base + dist(1.1 d) + wait) with wait = duration * 25% * 3900 c/h. Rounding
 * once, half-up, on the tier sum.
 *
 * Taximeter vs calculator: the real meter counts discrete 20 ct units
 * (minimum fare 590 already contains the first unit, then one unit per 74.07 m
 * up to and including 7 km, one per 80.00 m beyond), the calculator is
 * continuous with base = Grundpreis 570 (= 590 - 20). So the meter shows
 * 590 + 20 * completedUnits while the calculator shows 570 + continuous cost;
 * the meter is never below the calculator MIN and exceeds it by strictly less
 * than one unit (20 ct) up to the 0.01 m/km rounding of 74.07 m. We therefore
 * assert 0 <= meter - MIN <= 20.
 */
const UNIT = 20;
function meterCentsCurrent(meters: number): number {
  const first = Math.min(meters, 7000);
  const rest = Math.max(meters - 7000, 0);
  // 74.07 m = 7407/100 m ; 80 m units
  return 590 + UNIT * (Math.floor((first * 100) / 7407) + Math.floor(rest / 80));
}
function meterCentsFlat(meters: number): number {
  return 590 + UNIT * Math.floor((meters * 100) / 7407);
}

describe('golden cases: version in force since 2026-07-01', () => {
  const tariff = byId('muenchen-2026-07-01');

  it('encodes the clause values', () => {
    expect(tariff.baseFareCents).toBe(570);
    expect(tariff.minimumFareCents).toBe(590);
    expect(tariff.waitingCentsPerHour).toBe(3900);
    expect(tariff.distanceTiers).toEqual([
      { uptoMeters: 7000, centsPerKm: 270 },
      { uptoMeters: null, centsPerKm: 250 },
    ]);
    expect(tariff.rangeAssumptions).toEqual({
      distanceUncertaintyBps: 1000,
      maxWaitingShareBps: 2500,
    });
  });

  const cases = [
    // [name, meters, seconds, min, max]
    // 50 m: 570 + 50*270/1000 = 570 + 13.5 -> 584 < 590 so floor 590.
    //   MAX: 55 m -> 14.85 -> 15 => 585; wait 10*2500*3900/36e6 = 2.71 -> 3 => 588 -> floor 590.
    ['minimum-fare floor', 50, 10, 590, 590],
    // 2000 m: 2000*270/1000 = 540 -> 570+540 = 1110.
    //   MAX: 2200 m -> 594 -> 1164; wait 600*2500*3900/36e6 = 162.5 -> 163 => 1327.
    ['short trip 2 km', 2000, 600, 1110, 1327],
    // 7000 m exactly: all in tier 1: 7000*270/1000 = 1890 -> 2460.
    //   MAX: 7700 m = 7000*270 + 700*250 = 1,890,000+175,000 -> 2065 -> 2635; wait 1200 s -> 325 => 2960.
    ['exactly at 7 km boundary', 7000, 1200, 2460, 2960],
    // 7100 m: 7000*270 + 100*250 = 1,915,000 -> 1915 -> 2485.
    //   MAX: 7810 m = 1,890,000 + 810*250 = 2,092,500 -> 2093 (half up) -> 2663; wait 1260 s -> 341 => 3004.
    ['just past 7 km boundary', 7100, 1260, 2485, 3004],
    // 25000 m: 1,890,000 + 18000*250 = 6,390,000 -> 6390 -> 6960.
    //   MAX: 27500 m = 1,890,000 + 20500*250 = 7,015,000 -> 7015 -> 7585; wait 2400 s -> 650 => 8235.
    ['long trip 25 km', 25000, 2400, 6960, 8235],
    // 1000 m in 1800 s (stuck): 270 -> 840.
    //   MAX: 1100 m -> 297 -> 867; wait 1800*2500*3900/36e6 = 487.5 -> 488 => 1355.
    ['waiting-heavy 1 km / 30 min', 1000, 1800, 840, 1355],
  ] as const;

  it.each(cases)('%s', (_name, meters, seconds, min, max) => {
    const fare = calculateFareRange(tariff, { distanceMeters: meters, durationSeconds: seconds });
    expect(fare.minCents).toBe(min);
    expect(fare.maxCents).toBe(max);
  });

  it.each(cases)('%s: taximeter stays within one 20 ct unit above MIN', (_n, meters, seconds) => {
    const fare = calculateFareRange(tariff, { distanceMeters: meters, durationSeconds: seconds });
    const diff = meterCentsCurrent(meters) - fare.minCents;
    expect(diff).toBeGreaterThanOrEqual(0);
    expect(diff).toBeLessThanOrEqual(UNIT);
  });
});

describe('golden cases: prior version 2025-01-01 to 2026-06-30', () => {
  const tariff = byId('muenchen-2025-01-01');

  it('encodes the clause values (single flat rate, no 7 km step)', () => {
    expect(tariff.baseFareCents).toBe(570);
    expect(tariff.minimumFareCents).toBe(590);
    expect(tariff.waitingCentsPerHour).toBe(3900);
    expect(tariff.distanceTiers).toEqual([{ uptoMeters: null, centsPerKm: 270 }]);
  });

  const cases = [
    // 7100 m: 7100*270/1000 = 1917 -> 570+1917 = 2487.
    //   MAX: 7810 m -> 2108.7 -> 2109 -> 2679; wait 1200 s -> 325 => 3004.
    ['7.1 km flat rate', 7100, 1200, 2487, 3004],
    // 25000 m: 25000*270/1000 = 6750 -> 7320.
    //   MAX: 27500 m -> 7425 -> 7995; wait 2400 s -> 650 => 8645.
    ['25 km flat rate', 25000, 2400, 7320, 8645],
  ] as const;

  it.each(cases)('%s', (_name, meters, seconds, min, max) => {
    const fare = calculateFareRange(tariff, { distanceMeters: meters, durationSeconds: seconds });
    expect(fare.minCents).toBe(min);
    expect(fare.maxCents).toBe(max);
  });

  it.each(cases)('%s: taximeter stays within one 20 ct unit above MIN', (_n, meters, seconds) => {
    const fare = calculateFareRange(tariff, { distanceMeters: meters, durationSeconds: seconds });
    const diff = meterCentsFlat(meters) - fare.minCents;
    expect(diff).toBeGreaterThanOrEqual(0);
    expect(diff).toBeLessThanOrEqual(UNIT);
  });
});
