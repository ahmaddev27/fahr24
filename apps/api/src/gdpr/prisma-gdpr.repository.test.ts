import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createPrismaClient, type PrismaClient } from '../db/prisma-client';
import { PrismaFavoritesRepository } from '../favorites/prisma-favorites.repository';
import { PrismaGdprRepository } from './prisma-gdpr.repository';

const url = process.env.DATABASE_URL;
const SUBJECTS = ['gdprtest-a', 'gdprtest-b'];

// Needs a migrated database (CI provides one). Skipped locally when DATABASE_URL is unset.
describe.skipIf(!url)('PrismaGdprRepository (PostgreSQL)', () => {
  let prisma: PrismaClient;
  let repo: PrismaGdprRepository;
  let a = '';
  let b = '';

  beforeAll(async () => {
    prisma = createPrismaClient(url as string);
    repo = new PrismaGdprRepository(prisma);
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

  it('appends consent history with audit events and exports only the owner data', async () => {
    await repo.recordConsent(a, { consentType: 'ANALYTICS', granted: true }, 'CONSENT_GRANTED');
    await repo.recordConsent(a, { consentType: 'ANALYTICS', granted: false }, 'CONSENT_WITHDRAWN');
    await repo.recordConsent(b, { consentType: 'MARKETING', granted: true }, 'CONSENT_GRANTED');
    await new PrismaFavoritesRepository(prisma).create(a, {
      label: 'SAVED',
      displayName: 'x',
      coordinates: { lat: 52.5, lng: 13.4 },
    });
    await prisma.connection.createMany({
      data: [
        { userId: a, provider: 'UBER' },
        { userId: a, provider: 'MOCK' },
        { userId: b, provider: 'BOLT' },
      ],
    });
    const data = await repo.exportUserData(a);
    expect(data?.connections.map((c) => c.provider).sort()).toEqual(['mock', 'uber']);
    for (const c of data?.connections ?? [])
      expect(Object.keys(c).sort()).toEqual(['createdAt', 'id', 'provider', 'status']);
    expect(data?.consentEvents.map((c) => c.granted)).toEqual([true, false]);
    expect(data?.favorites).toHaveLength(1);
    expect(data?.auditEvents.map((e) => e.action)).toEqual([
      'CONSENT_GRANTED',
      'CONSENT_WITHDRAWN',
      'EXPORT_REQUESTED',
    ]);
  });

  it('deletes the user with cascade and keeps one anonymous ACCOUNT_DELETED row', async () => {
    const before = await prisma.auditEvent.count({
      where: { userId: null, action: 'ACCOUNT_DELETED' },
    });
    expect(await repo.deleteAccount(a)).toBe(true);
    expect(await repo.deleteAccount(a)).toBe(false);
    expect(await prisma.favorite.count({ where: { userId: a } })).toBe(0);
    expect(await prisma.consentEvent.count({ where: { userId: a } })).toBe(0);
    expect(await prisma.auditEvent.count({ where: { userId: a } })).toBe(0);
    expect(await prisma.connection.count({ where: { userId: a } })).toBe(0);
    expect(
      await prisma.auditEvent.count({ where: { userId: null, action: 'ACCOUNT_DELETED' } }),
    ).toBe(before + 1);
    expect(await repo.exportUserData(a)).toBeNull();
    expect(await prisma.consentEvent.count({ where: { userId: b } })).toBe(1);
  });
});
