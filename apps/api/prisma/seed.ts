import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';
import { OFFICIAL_TARIFF_VERSIONS } from './tariffs';
import { createPrismaSeedPort } from './tariffs/prisma-seed-port';
import { seedOfficialTariffs } from './tariffs/seed-official';

/**
 * SYNTHETIC PLACEHOLDER DATA ONLY (city "testville"). These numbers are not a real tariff and
 * must never be used for fare estimates. Official tariffs are seeded from ./tariffs.
 */
const SYNTHETIC_CITY = 'testville';

async function main(): Promise<void> {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is required to seed');
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
  try {
    await prisma.taxiTariffVersion.deleteMany({ where: { city: SYNTHETIC_CITY } });
    await prisma.taxiTariffVersion.create({
      data: {
        id: 'synthetic-testville-v1',
        city: SYNTHETIC_CITY,
        sourceUrl: 'https://example.invalid/synthetic-placeholder',
        retrievedAt: new Date('2026-01-01T00:00:00.000Z'),
        validFrom: new Date('2026-01-01'),
        baseFareCents: 100,
        waitingCentsPerHour: 1000,
        minimumFareCents: 100,
        maxWaitingShareBps: 5000,
        distanceUncertaintyBps: 1000,
        distanceTiers: {
          create: [
            { position: 0, uptoMeters: 1000, centsPerKm: 100 },
            { position: 1, uptoMeters: null, centsPerKm: 50 },
          ],
        },
        surcharges: {
          create: [
            { code: 'synthetic', label: 'Synthetic surcharge', cents: 10, appliesWhen: 'manual' },
          ],
        },
      },
    });
    const seeded = await seedOfficialTariffs(
      createPrismaSeedPort(prisma),
      OFFICIAL_TARIFF_VERSIONS,
    );
    console.log(
      `official tariffs: ${seeded.created} created, ${seeded.closed} closed, ${seeded.unchanged} unchanged`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : 'seed failed');
  process.exit(1);
});
