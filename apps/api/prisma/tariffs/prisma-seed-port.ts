import type { PrismaClient } from '../../src/generated/prisma/client';
import { toTariffVersion } from '../../src/taxi/prisma-tariff.gateway';
import type { TariffSeedPort } from './seed-official';
import { toPrismaCreateInput } from './to-prisma';

const WITH_CHILDREN = {
  distanceTiers: { orderBy: { position: 'asc' } },
  surcharges: { orderBy: { id: 'asc' } },
} as const;

export function createPrismaSeedPort(prisma: PrismaClient): TariffSeedPort {
  return {
    async findById(id) {
      const row = await prisma.taxiTariffVersion.findUnique({
        where: { id },
        include: WITH_CHILDREN,
      });
      return row ? toTariffVersion(row) : null;
    },
    async create(version) {
      await prisma.taxiTariffVersion.create({ data: toPrismaCreateInput(version) });
    },
    async close(id, validUntil) {
      await prisma.taxiTariffVersion.update({
        where: { id },
        data: { validUntil: new Date(validUntil) },
      });
    },
  };
}
