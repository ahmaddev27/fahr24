import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { configureApp } from '../src/app.factory';
import { AppModule } from '../src/app.module';
import { PRISMA_CLIENT } from '../src/db/prisma.tokens';
import type { INestApplication } from '@nestjs/common';

const ENV = { NODE_ENV: 'test' };

async function bootWith(client: unknown): Promise<INestApplication> {
  const ref = await Test.createTestingModule({ imports: [AppModule.register(ENV)] })
    .overrideProvider(PRISMA_CLIENT)
    .useValue(client)
    .compile();
  const app = configureApp(ref.createNestApplication());
  await app.init();
  return app;
}

describe('GET /health/ready', () => {
  let app: INestApplication | undefined;
  afterEach(async () => {
    await app?.close();
    vi.useRealTimers();
  });

  it('answers 200 when the database answers SELECT 1', async () => {
    const $queryRaw = vi.fn().mockResolvedValue([{ '?column?': 1 }]);
    app = await bootWith({ $queryRaw, $disconnect: vi.fn() });
    const res = await request(app.getHttpServer()).get('/health/ready').expect(200);
    expect(res.body).toEqual({ status: 'ready' });
    expect($queryRaw).toHaveBeenCalledOnce();
  });

  it('answers 503 DATABASE_UNAVAILABLE without leaking the driver error', async () => {
    const $queryRaw = vi.fn().mockRejectedValue(new Error('connect ECONNREFUSED 10.1.2.3:5432'));
    app = await bootWith({ $queryRaw, $disconnect: vi.fn() });
    const res = await request(app.getHttpServer()).get('/health/ready').expect(503);
    expect(res.body.error).toEqual({
      code: 'DATABASE_UNAVAILABLE',
      message: 'Database is not reachable',
    });
    expect(JSON.stringify(res.body)).not.toContain('10.1.2.3');
  });

  it('answers 503 DATABASE_UNAVAILABLE when the query hangs past the timeout', async () => {
    const $queryRaw = vi.fn().mockReturnValue(new Promise(() => undefined));
    app = await bootWith({ $queryRaw, $disconnect: vi.fn() });
    const res = await request(app.getHttpServer()).get('/health/ready').expect(503);
    expect(res.body.error.code).toBe('DATABASE_UNAVAILABLE');
  }, 10_000);

  it('answers 503 DATABASE_NOT_CONFIGURED without DATABASE_URL', async () => {
    app = await bootWith(null);
    const res = await request(app.getHttpServer()).get('/health/ready').expect(503);
    expect(res.body.error.code).toBe('DATABASE_NOT_CONFIGURED');
  });

  it('keeps /health free of database access', async () => {
    const $queryRaw = vi.fn();
    app = await bootWith({ $queryRaw, $disconnect: vi.fn() });
    await request(app.getHttpServer()).get('/health').expect(200);
    expect($queryRaw).not.toHaveBeenCalled();
  });
});
