import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createPrismaClient, type PrismaClient } from '../../src/db/prisma-client';
import { OFFICIAL_TARIFF_VERSIONS } from './index';
import { createPrismaSeedPort } from './prisma-seed-port';
import { seedOfficialTariffs } from './seed-official';

const url = process.env.DATABASE_URL;
const ids = OFFICIAL_TARIFF_VERSIONS.map((v) => v.id);

// Needs a migrated database (CI provides one). Skipped locally when DATABASE_URL is unset.
describe.skipIf(!url)('official tariff seeding (PostgreSQL)', () => {
  let prisma: PrismaClient;

  beforeAll(async () => {
    prisma = createPrismaClient(url as string);
    await prisma.taxiTariffVersion.deleteMany({ where: { id: { in: ids } } });
  });

  afterAll(async () => {
    await prisma.taxiTariffVersion.deleteMany({ where: { id: { in: ids } } });
    await prisma.$disconnect();
  });

  it('creates every version once, round-trips it unchanged, and is idempotent', async () => {
    const port = createPrismaSeedPort(prisma);
    const first = await seedOfficialTariffs(port, OFFICIAL_TARIFF_VERSIONS);
    expect(first.created).toBe(OFFICIAL_TARIFF_VERSIONS.length);
    const second = await seedOfficialTariffs(port, OFFICIAL_TARIFF_VERSIONS);
    expect(second).toEqual({ created: 0, unchanged: OFFICIAL_TARIFF_VERSIONS.length });
  });
});
