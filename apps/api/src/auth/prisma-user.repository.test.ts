import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createPrismaClient, type PrismaClient } from "../db/prisma-client";
import { PrismaUserRepository } from "./prisma-user.repository";

const url = process.env.DATABASE_URL;
const SUBJECT = "repotest-subject";

// Needs a migrated database (CI provides one). Skipped locally when DATABASE_URL is unset.
describe.skipIf(!url)("PrismaUserRepository (PostgreSQL)", () => {
  let prisma: PrismaClient;

  beforeAll(async () => {
    prisma = createPrismaClient(url as string);
    await prisma.user.deleteMany({ where: { providerSubject: SUBJECT } });
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { providerSubject: SUBJECT } });
    await prisma.$disconnect();
  });

  it("creates once and reuses the user for the same (provider, subject)", async () => {
    const repo = new PrismaUserRepository(prisma);
    const first = await repo.upsertFromIdentity({ provider: "apple", subject: SUBJECT });
    const second = await repo.upsertFromIdentity({ provider: "apple", subject: SUBJECT, email: "x@example.invalid" });
    expect(second.id).toBe(first.id);
    expect(await prisma.user.count({ where: { providerSubject: SUBJECT } })).toBe(1);
  });

  it("treats the same subject under another provider as a different user", async () => {
    const repo = new PrismaUserRepository(prisma);
    const apple = await repo.upsertFromIdentity({ provider: "apple", subject: SUBJECT });
    const google = await repo.upsertFromIdentity({ provider: "google", subject: SUBJECT });
    expect(google.id).not.toBe(apple.id);
  });
});
