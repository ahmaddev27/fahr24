import { calculateFareRange } from '@fahr24/fare-calculator';
import { TaxiTariffVersion } from '@fahr24/contracts';
import { describe, expect, it } from 'vitest';
import { BERLIN_TARIFF_VERSIONS } from './berlin';

// Expected values are computed BY HAND from the official ordinance text (see
// docs/tariffs/berlin/README.md), never copied from calculator output.
//
// Tarifstufe 2 (Berlin, in force since 2022-12-20):
//   Grundpreis 4,30 EUR = 430 ct (also the Mindestfahrpreis)
//   Kilometerpreis 0-3 km 2,80 | 3-7 km 2,60 | ab 7 km 2,10 EUR/km
//   Wartezeit 39,00 EUR/h
//
// Formula used by the calculator (continuous): MIN = 430 + sum(km_in_tier * rate).
// The real taximeter is discrete: the Grundpreis already contains the first 0,20 EUR
// Teilstrecke and every further started 0,20 EUR Teilstrecke is charged. With the
// Teilstrecken at the tier rates, meter = 430 + 20 * floor((continuous - 430) / 20), so
// the meter is never higher than the continuous value and lower by LESS than one 20 ct
// unit. That is the documented tolerance: 0 <= continuous - meter < 20.

const TOLERANCE_UNIT_CENTS = 20;

interface GoldenCase {
  name: string;
  distanceMeters: number;
  durationSeconds: number;
  minCents: number; // continuous formula, by hand
  meterCents: number; // discrete taximeter, by hand
  maxCents?: number;
}

const GOLDEN_CASES: GoldenCase[] = [
  {
    // 1.4 km x 2,80 = 3,92 EUR; 430 + 392 = 822. Units (822-430)/20 = 19.6 -> 19 -> 430 + 380 = 810.
    // A Kurzstrecke street hail (flat 6,00 EUR up to 2 km) would cost LESS; not modeled.
    name: 'short trip 1.4 km (Kurzstrecke street hail would differ)',
    distanceMeters: 1_400,
    durationSeconds: 0,
    minCents: 822,
    meterCents: 810,
  },
  {
    // zero distance: 430 + 0 = 430, equal to the Mindestfahrpreis (Grundpreis) 430.
    name: 'zero distance returns the Mindestfahrpreis',
    distanceMeters: 0,
    durationSeconds: 0,
    minCents: 430,
    meterCents: 430,
  },
  {
    // exactly 3 km: 3 x 2,80 = 8,40 EUR; 430 + 840 = 1270. Units 840/20 = 42 -> 430 + 840 = 1270.
    name: 'exactly at the 3 km tier boundary',
    distanceMeters: 3_000,
    durationSeconds: 0,
    minCents: 1_270,
    meterCents: 1_270,
  },
  {
    // 3 km x 2,80 + 0.1 km x 2,60 = 8,40 + 0,26 = 8,66 EUR; 430 + 866 = 1296.
    // Units 866/20 = 43.3 -> 43 -> 430 + 860 = 1290.
    name: 'just past the 3 km boundary (3.1 km)',
    distanceMeters: 3_100,
    durationSeconds: 0,
    minCents: 1_296,
    meterCents: 1_290,
  },
  {
    // 3 x 2,80 + 4 x 2,60 = 8,40 + 10,40 = 18,80 EUR; 430 + 1880 = 2310. Units 94 -> 2310.
    name: 'exactly at the 7 km tier boundary',
    distanceMeters: 7_000,
    durationSeconds: 0,
    minCents: 2_310,
    meterCents: 2_310,
  },
  {
    // 18,80 + 0.1 x 2,10 = 18,80 + 0,21 = 19,01 EUR; 430 + 1901 = 2331.
    // Units 1901/20 = 95.05 -> 95 -> 430 + 1900 = 2330.
    name: 'just past the 7 km boundary (7.1 km)',
    distanceMeters: 7_100,
    durationSeconds: 0,
    minCents: 2_331,
    meterCents: 2_330,
  },
  {
    // 18,80 + 13 x 2,10 = 18,80 + 27,30 = 46,10 EUR; 430 + 4610 = 5040.
    // Units 4610/20 = 230.5 -> 230 -> 430 + 4600 = 5030.
    name: 'long trip 20 km',
    distanceMeters: 20_000,
    durationSeconds: 0,
    minCents: 5_040,
    meterCents: 5_030,
  },
  {
    // MIN: 18,80 + 3 x 2,10 = 25,10 EUR; 430 + 2510 = 2940.
    // MAX: distance inflated by 1000 bps (x1.10) = 11 000 m: 18,80 + 4 x 2,10 = 27,20 EUR -> 2720.
    //   waiting: 39,00 EUR/h x 25% share x 0.5 h (1800 s) = 4,875 EUR -> 487.5 ct, half-up 488.
    //   MAX = 430 + 2720 + 488 = 3638.
    name: 'waiting: 10 km, 30 min, MAX includes inflated distance and 25% waiting',
    distanceMeters: 10_000,
    durationSeconds: 1_800,
    minCents: 2_940,
    meterCents: 2_930, // units 2510/20 = 125.5 -> 125 -> 430 + 2500
    maxCents: 3_638,
  },
];

describe('Berlin tariff versions', () => {
  it('parses every version with the TaxiTariffVersion schema', () => {
    expect(BERLIN_TARIFF_VERSIONS.length).toBeGreaterThan(0);
    for (const version of BERLIN_TARIFF_VERSIONS) {
      expect(() => TaxiTariffVersion.parse(version)).not.toThrow();
      expect(version.city).toBe('berlin');
      expect(version.id).toBe(`berlin-${version.validFrom}`);
    }
  });

  it('keeps versions contiguous and non-overlapping', () => {
    const sorted = [...BERLIN_TARIFF_VERSIONS].sort((a, b) =>
      a.validFrom.localeCompare(b.validFrom),
    );
    sorted.slice(0, -1).forEach((version, i) => {
      const next = sorted[i + 1]!;
      expect(version.validUntil).toBeTruthy();
      const dayAfter = new Date(Date.parse(`${version.validUntil}T00:00:00Z`) + 86_400_000);
      expect(dayAfter.toISOString().slice(0, 10)).toBe(next.validFrom);
    });
    expect(sorted.at(-1)!.validUntil ?? null).toBeNull();
  });

  describe('current version (Tarifstufe 2, valid from 2022-12-20)', () => {
    const tariff = BERLIN_TARIFF_VERSIONS.find((v) => v.validFrom === '2022-12-20')!;

    it('encodes the ordinance numbers', () => {
      expect(tariff.baseFareCents).toBe(430);
      expect(tariff.minimumFareCents).toBe(430);
      expect(tariff.waitingCentsPerHour).toBe(3_900);
      expect(tariff.distanceTiers).toEqual([
        { uptoMeters: 3_000, centsPerKm: 280 },
        { uptoMeters: 7_000, centsPerKm: 260 },
        { uptoMeters: null, centsPerKm: 210 },
      ]);
      expect(tariff.rangeAssumptions).toEqual({
        distanceUncertaintyBps: 1_000,
        maxWaitingShareBps: 2_500,
      });
    });

    it('models Grossraum as a manual surcharge and no always-on surcharge', () => {
      expect(tariff.surcharges).toEqual([
        expect.objectContaining({ code: 'GROSSRAUM', cents: 600, appliesWhen: 'manual' }),
      ]);
    });

    it.each(GOLDEN_CASES)('golden: $name', (c) => {
      const fare = calculateFareRange(tariff, {
        distanceMeters: c.distanceMeters,
        durationSeconds: c.durationSeconds,
      });
      expect(fare.minCents).toBe(c.minCents);
      const gap = c.minCents - c.meterCents;
      expect(gap).toBeGreaterThanOrEqual(0);
      expect(gap).toBeLessThan(TOLERANCE_UNIT_CENTS);
      if (c.maxCents !== undefined) expect(fare.maxCents).toBe(c.maxCents);
    });
  });
});
