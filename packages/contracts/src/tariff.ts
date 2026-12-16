import { z } from 'zod';

// Taxi tariff data model (ADR-0008). Money: integer EUR cents. Distances: meters.
// Durations: seconds. Dates: ISO strings. Versions are immutable once published.

const isoDateTime = z.string().datetime({ offset: true });
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected ISO date YYYY-MM-DD');
const cents = z.number().int().nonnegative();
const basisPoints = z.number().int().min(0).max(10_000);

export const TariffCityKey = z
  .string()
  .regex(/^[a-z][a-z0-9-]{1,63}$/, 'Expected lowercase city key');
export type TariffCityKey = z.infer<typeof TariffCityKey>;

/** One distance band. `uptoMeters: null` marks the final, open-ended band. */
export const TariffDistanceTier = z.object({
  uptoMeters: z.number().int().positive().nullable(),
  centsPerKm: cents,
});
export type TariffDistanceTier = z.infer<typeof TariffDistanceTier>;

export const TariffSurchargeApplies = z.enum(['always', 'night', 'airport', 'manual']);
export type TariffSurchargeApplies = z.infer<typeof TariffSurchargeApplies>;

export const TariffSurcharge = z.object({
  code: z.string().regex(/^[A-Z][A-Z0-9_]{1,31}$/, 'Expected UPPER_SNAKE code'),
  label: z.string().min(1).max(120),
  cents,
  appliesWhen: TariffSurchargeApplies,
});
export type TariffSurcharge = z.infer<typeof TariffSurcharge>;

/**
 * Assumptions the calculator (F24-205) uses to widen a point estimate into a
 * MIN-MAX range. The lower bound is base + distance tiers (floored at the
 * minimum fare); the upper bound adds waiting time for `maxWaitingShareBps`
 * of the route duration and inflates distance by `distanceUncertaintyBps`.
 */
export const TariffRangeAssumptions = z.object({
  maxWaitingShareBps: basisPoints,
  distanceUncertaintyBps: basisPoints,
});
export type TariffRangeAssumptions = z.infer<typeof TariffRangeAssumptions>;

const baseFields = z.object({
  id: z.string().min(1).max(100),
  city: TariffCityKey,
  currency: z.literal('EUR'),
  sourceUrl: z.string().url(),
  retrievedAt: isoDateTime,
  validFrom: isoDate,
  validUntil: isoDate.nullable().optional(),
  baseFareCents: cents,
  distanceTiers: z.array(TariffDistanceTier).min(1),
  waitingCentsPerHour: cents,
  minimumFareCents: cents,
  surcharges: z.array(TariffSurcharge),
  rangeAssumptions: TariffRangeAssumptions,
});

function tiersAreOrdered(tiers: TariffDistanceTier[]): boolean {
  const last = tiers.length - 1;
  let previous = 0;
  return tiers.every((tier, i) => {
    if (i === last) return tier.uptoMeters === null;
    if (tier.uptoMeters === null || tier.uptoMeters <= previous) return false;
    previous = tier.uptoMeters;
    return true;
  });
}

export const TaxiTariffVersion = baseFields
  .refine((t) => tiersAreOrdered(t.distanceTiers), {
    message:
      'distanceTiers must have strictly increasing uptoMeters and a final tier with uptoMeters null',
    path: ['distanceTiers'],
  })
  .refine((t) => new Set(t.surcharges.map((s) => s.code)).size === t.surcharges.length, {
    message: 'surcharge codes must be unique',
    path: ['surcharges'],
  })
  .refine((t) => !t.validUntil || t.validUntil >= t.validFrom, {
    message: 'validUntil must be on or after validFrom',
    path: ['validUntil'],
  });
export type TaxiTariffVersion = z.infer<typeof TaxiTariffVersion>;
