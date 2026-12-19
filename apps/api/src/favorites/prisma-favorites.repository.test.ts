import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createPrismaClient, type PrismaClient } from '../db/prisma-client';
import { FavoriteLabelTakenError } from './favorites.repository';
import { PrismaFavoritesRepository } from './prisma-favorites.repository';

const url = process.env.DATABASE_URL;
const SUBJECTS = ['favtest-a', 'favtest-b'];
const place = { displayName: 'Test place', coordinates: { lat: 52.5, lng: 13.4 } };

// Needs a migrated database (CI provides one). Skipped locally when DATABASE_URL is unset.
describe.skipIf(!url)('PrismaFavoritesRepository (PostgreSQL)', () => {
  let prisma: PrismaClient;
  let repo: PrismaFavoritesRepository;
  let a = '';
  let b = '';

  beforeAll(async () => {
    prisma = createPrismaClient(url as string);
    repo = new PrismaFavoritesRepository(prisma);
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

  it('scopes read, update and delete by owner', async () => {
    const mine = await repo.create(a, { ...place, label: 'SAVED' });
    expect(await repo.findOwned(b, mine.id)).toBeNull();
    expect(
      await repo.updateOwned(b, mine.id, { ...place, label: 'SAVED', displayName: 'x' }),
    ).toBeNull();
    expect(await repo.deleteOwned(b, mine.id)).toBe(false);
    expect(await repo.findOwned(a, mine.id)).toEqual(mine);
    expect(await repo.listByOwner(b)).toEqual([]);
    expect(await repo.deleteOwned(a, mine.id)).toBe(true);
  });

  it('enforces one HOME per user at the database level', async () => {
    await repo.create(a, { ...place, label: 'HOME' });
    await expect(repo.create(a, { ...place, label: 'HOME' })).rejects.toBeInstanceOf(
      FavoriteLabelTakenError,
    );
    await repo.create(b, { ...place, label: 'HOME' });
    await repo.create(a, { ...place, label: 'SAVED' });
    await repo.create(a, { ...place, label: 'SAVED' });
  });

  it('counts only the owner rows', async () => {
    const [beforeA, beforeB] = [await repo.countByOwner(a), await repo.countByOwner(b)];
    await repo.create(a, { ...place, label: 'SAVED' });
    expect(await repo.countByOwner(a)).toBe(beforeA + 1);
    expect(await repo.countByOwner(b)).toBe(beforeB);
    expect(await repo.countByOwner('no-such-user')).toBe(0);
  });
});
