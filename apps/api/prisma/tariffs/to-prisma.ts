import type { TaxiTariffVersion } from '@fahr24/contracts';
import type { Prisma } from '../../src/generated/prisma/client';

/** Pure mapping from the contract to a Prisma create input (tiers keep their order as `position`). */
export function toPrismaCreateInput(v: TaxiTariffVersion): Prisma.TaxiTariffVersionCreateInput {
  return {
    id: v.id,
    city: v.city,
    currency: v.currency,
    sourceUrl: v.sourceUrl,
    retrievedAt: new Date(v.retrievedAt),
    validFrom: new Date(v.validFrom),
    validUntil: v.validUntil ? new Date(v.validUntil) : null,
    baseFareCents: v.baseFareCents,
    waitingCentsPerHour: v.waitingCentsPerHour,
    minimumFareCents: v.minimumFareCents,
    maxWaitingShareBps: v.rangeAssumptions.maxWaitingShareBps,
    distanceUncertaintyBps: v.rangeAssumptions.distanceUncertaintyBps,
    distanceTiers: {
      create: v.distanceTiers.map((t, position) => ({ position, ...t })),
    },
    surcharges: { create: v.surcharges.map((s) => ({ ...s })) },
  };
}
