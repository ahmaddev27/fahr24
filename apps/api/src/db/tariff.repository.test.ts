import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createPrismaClient, type PrismaClient } from "./prisma-client";
import { TariffRepository } from "./tariff.repository";

const url = process.env.DATABASE_URL;
const CITY = "repotest-city";

// Needs a migrated database (CI provides one). Skipped locally when DATABASE_URL is unset.
describe.skipIf(!url)("TariffRepository (PostgreSQL)", () => {
  let prisma: PrismaClient;

  beforeAll(async () => {
    prisma = createPrismaClient(url as string);
    await prisma.taxiTariffVersion.deleteMany({ where: { city: CITY } });
    await prisma.taxiTariffVersion.create({
      data: {
        id: "synthetic-repotest-v1",
        city: CITY,
        sourceUrl: "https://example.invalid/synthetic",
        retrievedAt: new Date("2026-01-01T00:00:00.000Z"),
        validFrom: new Date("2026-01-01"),
        baseFareCents: 1,
        waitingCentsPerHour: 1,
        minimumFareCents: 1,
        maxWaitingShareBps: 0,
        distanceUncertaintyBps: 0,
        distanceTiers: { create: [{ position: 0, uptoMeters: null, centsPerKm: 1 }] },
      },
    });
  });

  afterAll(async () => {
    await prisma.taxiTariffVersion.deleteMany({ where: { city: CITY } });
    await prisma.$disconnect();
  });

  it("returns the active version with ordered tiers", async () => {
    const found = await new TariffRepository(prisma).findActive(CITY, new Date("2026-06-01"));
    expect(found?.id).toBe("synthetic-repotest-v1");
    expect(found?.distanceTiers).toHaveLength(1);
  });

  it("returns null before validFrom", async () => {
    expect(await new TariffRepository(prisma).findActive(CITY, new Date("2025-01-01"))).toBeNull();
  });
});
