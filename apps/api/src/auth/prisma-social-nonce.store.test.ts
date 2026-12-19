import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createPrismaClient, type PrismaClient } from '../db/prisma-client';
import { PrismaSocialNonceStore } from './prisma-social-nonce.store';

const url = process.env.DATABASE_URL;
const HASH = 'repotest-nonce-hash';
const EXPIRED = 'repotest-expired-hash';
const inMinutes = (m: number) => new Date(Date.now() + m * 60_000);

// Needs a migrated database (CI provides one). Skipped locally when DATABASE_URL is unset.
describe.skipIf(!url)('PrismaSocialNonceStore (PostgreSQL)', () => {
  let prisma: PrismaClient;
  const cleanup = () =>
    prisma.socialNonce.deleteMany({ where: { nonceHash: { in: [HASH, EXPIRED] } } });

  beforeAll(async () => {
    prisma = createPrismaClient(url as string);
    await cleanup();
  });

  afterAll(async () => {
    await cleanup();
    await prisma.$disconnect();
  });

  it('accepts a nonce once, refuses the second use, and purges expired rows', async () => {
    const store = new PrismaSocialNonceStore(prisma);
    await prisma.socialNonce.create({ data: { nonceHash: EXPIRED, expiresAt: inMinutes(-1) } });
    expect(await store.consume(HASH, inMinutes(5))).toBe(true);
    expect(await store.consume(HASH, inMinutes(5))).toBe(false);
    expect(await prisma.socialNonce.findUnique({ where: { nonceHash: EXPIRED } })).toBeNull();
  });

  it('lets exactly one of two concurrent uses win', async () => {
    const store = new PrismaSocialNonceStore(prisma);
    await cleanup();
    const results = await Promise.all([
      store.consume(HASH, inMinutes(5)),
      store.consume(HASH, inMinutes(5)),
    ]);
    expect(results.filter(Boolean)).toHaveLength(1);
  });
});
