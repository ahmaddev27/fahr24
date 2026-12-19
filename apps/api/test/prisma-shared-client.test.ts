import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module';
import { SOCIAL_NONCE_STORE, USER_REPOSITORY } from '../src/auth/auth.tokens';
import { CONNECTIONS_REPOSITORY } from '../src/connections/connections.tokens';
import { FAVORITES_REPOSITORY } from '../src/favorites/favorites.tokens';
import { GDPR_REPOSITORY } from '../src/gdpr/gdpr.tokens';
import { TARIFF_GATEWAY } from '../src/taxi/taxi.tokens';

const created = vi.hoisted(() => ({ clients: [] as Array<{ $disconnect: () => Promise<void> }> }));

vi.mock('../src/db/prisma-client', () => ({
  createPrismaClient: vi.fn(() => {
    const client = { $disconnect: vi.fn().mockResolvedValue(undefined) };
    created.clients.push(client);
    return client;
  }),
}));

const BASE_ENV = {
  NODE_ENV: 'test',
  AUTH_JWT_SECRET: 'test-secret-test-secret-test-secret-0123456789',
};

type WithClient = { prisma?: unknown; repository?: { prisma?: unknown } };

function clientOf(provider: WithClient): unknown {
  return provider.prisma ?? provider.repository?.prisma;
}

describe('shared Prisma client', () => {
  beforeEach(() => {
    created.clients.length = 0;
  });

  async function compile(env: Record<string, string | undefined>) {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule.register(env)],
    }).compile();
    const app = moduleRef.createNestApplication();
    await app.init();
    return { app, moduleRef };
  }

  it('hands every Prisma-backed repository the same single client', async () => {
    const { app, moduleRef } = await compile({
      ...BASE_ENV,
      DATABASE_URL: 'postgresql://u:p@127.0.0.1:1/db',
    });
    const tokens = [
      USER_REPOSITORY,
      SOCIAL_NONCE_STORE,
      CONNECTIONS_REPOSITORY,
      FAVORITES_REPOSITORY,
      GDPR_REPOSITORY,
      TARIFF_GATEWAY,
    ];
    const clients = tokens.map((t) => clientOf(moduleRef.get<WithClient>(t, { strict: false })));
    expect(created.clients).toHaveLength(1);
    for (const client of clients) expect(client).toBe(created.clients[0]);
    await app.close();
  });

  it('disconnects the client exactly once on app.close()', async () => {
    const { app } = await compile({ ...BASE_ENV, DATABASE_URL: 'postgresql://u:p@127.0.0.1:1/db' });
    await app.close();
    expect(created.clients).toHaveLength(1);
    expect(created.clients[0]?.$disconnect).toHaveBeenCalledTimes(1);
  });

  it('creates no client without DATABASE_URL', async () => {
    const { app, moduleRef } = await compile({ ...BASE_ENV });
    expect(created.clients).toHaveLength(0);
    expect(moduleRef.get(USER_REPOSITORY, { strict: false })).toBeNull();
    await app.close();
  });
});
