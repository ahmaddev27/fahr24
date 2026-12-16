import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createPrismaClient, type PrismaClient } from '../db/prisma-client';
import { PrismaConnectionsRepository } from './prisma-connections.repository';

const url = process.env.DATABASE_URL;
const SUBJECTS = ['conntest-a', 'conntest-b'];

// Needs a migrated database (CI provides one). Skipped locally when DATABASE_URL is unset.
describe.skipIf(!url)('PrismaConnectionsRepository (PostgreSQL)', () => {
  let prisma: PrismaClient;
  let repo: PrismaConnectionsRepository;
  let a = '';
  let b = '';

  beforeAll(async () => {
    prisma = createPrismaClient(url as string);
    repo = new PrismaConnectionsRepository(prisma);
    await prisma.user.deleteMany({ where: { providerSubject: { in: SUBJECTS } } });
    const ids = await Promise.all(
      SUBJECTS.map(
        async (providerSubject) =>
          (await prisma.user.create({ data: { authProvider: 'apple', providerSubject } })).id,
      ),
    );
    [a, b] = [ids[0] ?? '', ids[1] ?? ''];
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { providerSubject: { in: SUBJECTS } } });
    await prisma.$disconnect();
  });

  it('upserts once per user and provider, scoped by owner', async () => {
    const first = await repo.upsert(a, 'mock');
    expect((await repo.upsert(a, 'mock')).id).toBe(first.id);
    expect(first).toMatchObject({ provider: 'mock', status: 'CONNECTED' });
    expect(await repo.list(b)).toEqual([]);
  });

  it('deletes only the owner rows and is idempotent', async () => {
    await repo.upsert(b, 'mock');
    expect(await repo.deleteByProvider(a, 'mock')).toHaveLength(1);
    expect(await repo.deleteByProvider(a, 'mock')).toEqual([]);
    expect(await repo.list(b)).toHaveLength(1);
  });

  it('is removed with the user (cascade)', async () => {
    await prisma.user.delete({ where: { id: b } });
    expect(await repo.list(b)).toEqual([]);
  });
});
