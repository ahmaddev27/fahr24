import type { TaxiTariffVersion } from '@fahr24/contracts';
import type { TariffRepository } from '../db/tariff.repository';
import type { TariffGateway } from './tariff.gateway';

type Row = NonNullable<Awaited<ReturnType<TariffRepository['findActive']>>>;

const isoDate = (d: Date) => d.toISOString().slice(0, 10);

export function toTariffVersion(row: Row): TaxiTariffVersion {
  return {
    id: row.id,
    city: row.city,
    currency: 'EUR',
    sourceUrl: row.sourceUrl,
    retrievedAt: row.retrievedAt.toISOString(),
    validFrom: isoDate(row.validFrom),
    validUntil: row.validUntil ? isoDate(row.validUntil) : null,
    baseFareCents: row.baseFareCents,
    distanceTiers: row.distanceTiers.map((t) => ({
      uptoMeters: t.uptoMeters,
      centsPerKm: t.centsPerKm,
    })),
    waitingCentsPerHour: row.waitingCentsPerHour,
    minimumFareCents: row.minimumFareCents,
    surcharges: row.surcharges.map((s) => ({
      code: s.code,
      label: s.label,
      cents: s.cents,
      appliesWhen: s.appliesWhen,
    })),
    rangeAssumptions: {
      maxWaitingShareBps: row.maxWaitingShareBps,
      distanceUncertaintyBps: row.distanceUncertaintyBps,
    },
  };
}

/** Adapts the Prisma repository to the provider port. */
export class PrismaTariffGateway implements TariffGateway {
  constructor(private readonly repository: Pick<TariffRepository, 'findActive'>) {}

  async findActive(city: string, on: Date): Promise<TaxiTariffVersion | null> {
    const row = await this.repository.findActive(city, on);
    return row ? toTariffVersion(row) : null;
  }
}
