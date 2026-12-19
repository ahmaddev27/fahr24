import { Module } from '@nestjs/common';
import type { PrismaClient } from '../db/prisma-client';
import { PRISMA_CLIENT } from '../db/prisma.tokens';
import { TariffRepository } from '../db/tariff.repository';
import { MapsModule } from '../maps/maps.module';
import { MAPS_GATEWAY } from '../maps/maps.tokens';
import type { MapsGateway } from '../maps/maps.types';
import { PrismaTariffGateway } from './prisma-tariff.gateway';
import { NullTariffGateway, type TariffGateway } from './tariff.gateway';
import { TAXI_TARIFF_PROVIDER, TARIFF_GATEWAY } from './taxi.tokens';
import { TaxiTariffProvider } from './taxi-tariff.provider';

/** Database-backed tariffs only when DATABASE_URL is set; otherwise the provider stays silent. */
export function buildTariffGateway(prisma: PrismaClient | null): TariffGateway {
  return prisma ? new PrismaTariffGateway(new TariffRepository(prisma)) : new NullTariffGateway();
}

@Module({
  imports: [MapsModule],
  providers: [
    { provide: TARIFF_GATEWAY, useFactory: buildTariffGateway, inject: [PRISMA_CLIENT] },
    {
      provide: TAXI_TARIFF_PROVIDER,
      useFactory: (t: TariffGateway, m: MapsGateway) => new TaxiTariffProvider(t, m),
      inject: [TARIFF_GATEWAY, MAPS_GATEWAY],
    },
  ],
  exports: [TAXI_TARIFF_PROVIDER, TARIFF_GATEWAY],
})
export class TaxiModule {}
