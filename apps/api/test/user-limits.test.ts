import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import { ErrorEnvelope } from '@fahr24/contracts';
import request from 'supertest';
import { afterEach, describe, expect, it } from 'vitest';
import { configureApp } from '../src/app.factory';
import { AppModule } from '../src/app.module';
import { AccessTokenService } from '../src/auth/access-token.service';
import { FAVORITES_REPOSITORY } from '../src/favorites/favorites.tokens';
import { InMemoryFavoritesRepository } from '../src/favorites/in-memory-favorites.repository';
import { FixedWindowRateLimiter } from '../src/places/rate-limiter';
import { WRITE_RATE_LIMITER } from '../src/write-limit/write-limit.tokens';

const SECRET = 'test-secret-test-secret-test-secret-0123456789';
const tokens = new AccessTokenService(SECRET, 600);
const place = (i: number) => ({
  label: 'SAVED' as const,
  displayName: 'Place ' + i,
  coordinates: { lat: 52.5 + i / 1000, lng: 13.4 },
});

describe('F-14: per-user favorites cap and write rate limit', () => {
  let app: INestApplication;
  let repo: InMemoryFavoritesRepository;
  let clock = 0;

  async function boot(env: Record<string, string>) {
    repo = new InMemoryFavoritesRepository();
    const limiter = () =>
      new FixedWindowRateLimiter({
        maxRequests: Number(env.WRITE_RATE_LIMIT_MAX ?? 1000),
        windowMs: 60_000,
        now: () => clock,
      });
    const mod = await Test.createTestingModule({
      imports: [AppModule.register({ NODE_ENV: 'test', AUTH_JWT_SECRET: SECRET, ...env })],
    })
      .overrideProvider(FAVORITES_REPOSITORY)
      .useValue(repo)
      .overrideProvider(WRITE_RATE_LIMITER)
      .useValue(limiter())
      .compile();
    app = configureApp(mod.createNestApplication());
    await app.init();
    return request(app.getHttpServer());
  }

  const as = async (user: string) => 'Bearer ' + (await tokens.issue(user)).accessToken;

  afterEach(async () => {
    clock = 0;
    await app?.close();
  });

  describe('favorites cap', () => {
    it('allows creates up to the cap', async () => {
      const http = await boot({ FAVORITES_MAX_PER_USER: '3' });
      const auth = await as('alice');
      for (let i = 0; i < 3; i++)
        await http.post('/v1/favorites').set('Authorization', auth).send(place(i)).expect(201);
    });

    it('answers 422 FAVORITES_LIMIT_REACHED over the cap and stores nothing', async () => {
      const http = await boot({ FAVORITES_MAX_PER_USER: '2' });
      const auth = await as('alice');
      for (let i = 0; i < 2; i++)
        await http.post('/v1/favorites').set('Authorization', auth).send(place(i)).expect(201);
      const res = await http
        .post('/v1/favorites')
        .set('Authorization', auth)
        .send(place(9))
        .expect(422);
      expect(ErrorEnvelope.parse(res.body).error.code).toBe('FAVORITES_LIMIT_REACHED');
      expect(await repo.countByOwner('alice')).toBe(2);
    });

    it('counts per user: another user is unaffected', async () => {
      const http = await boot({ FAVORITES_MAX_PER_USER: '1' });
      const [alice, bob] = [await as('alice'), await as('bob')];
      await http.post('/v1/favorites').set('Authorization', alice).send(place(1)).expect(201);
      await http.post('/v1/favorites').set('Authorization', alice).send(place(2)).expect(422);
      await http.post('/v1/favorites').set('Authorization', bob).send(place(1)).expect(201);
    });

    it('frees a slot when a favorite is deleted', async () => {
      const http = await boot({ FAVORITES_MAX_PER_USER: '1' });
      const auth = await as('alice');
      const first = await http.post('/v1/favorites').set('Authorization', auth).send(place(1));
      await http
        .delete('/v1/favorites/' + first.body.id)
        .set('Authorization', auth)
        .expect(204);
      await http.post('/v1/favorites').set('Authorization', auth).send(place(2)).expect(201);
    });

    it('still lets a user update a favorite at the cap', async () => {
      const http = await boot({ FAVORITES_MAX_PER_USER: '1' });
      const auth = await as('alice');
      const first = await http.post('/v1/favorites').set('Authorization', auth).send(place(1));
      await http
        .put('/v1/favorites/' + first.body.id)
        .set('Authorization', auth)
        .send(place(2))
        .expect(200);
    });

    it('rolls back concurrent inserts that slipped past the pre-check', async () => {
      const http = await boot({ FAVORITES_MAX_PER_USER: '2' });
      const auth = await as('alice');
      await repo.create('alice', place(1));
      const create = repo.create.bind(repo);
      // A parallel request lands its row between the service's count and its insert.
      repo.create = async (userId, input) => {
        await create(userId, place(7));
        return create(userId, input);
      };
      await http.post('/v1/favorites').set('Authorization', auth).send(place(2)).expect(422);
      expect(await repo.countByOwner('alice')).toBeLessThanOrEqual(2);
    });
  });

  describe('write rate limit', () => {
    it('answers 429 RATE_LIMITED after the limit', async () => {
      const http = await boot({ WRITE_RATE_LIMIT_MAX: '3' });
      const auth = await as('alice');
      for (let i = 0; i < 3; i++)
        await http.post('/v1/favorites').set('Authorization', auth).send(place(i)).expect(201);
      const res = await http
        .post('/v1/favorites')
        .set('Authorization', auth)
        .send(place(9))
        .expect(429);
      expect(ErrorEnvelope.parse(res.body).error.code).toBe('RATE_LIMITED');
    });

    it('is keyed by user, not shared across users', async () => {
      const http = await boot({ WRITE_RATE_LIMIT_MAX: '1' });
      const [alice, bob] = [await as('alice'), await as('bob')];
      await http.post('/v1/favorites').set('Authorization', alice).send(place(1)).expect(201);
      await http.post('/v1/favorites').set('Authorization', alice).send(place(2)).expect(429);
      await http.post('/v1/favorites').set('Authorization', bob).send(place(1)).expect(201);
    });

    it('resets when the window passes', async () => {
      const http = await boot({ WRITE_RATE_LIMIT_MAX: '1' });
      const auth = await as('alice');
      await http.post('/v1/favorites').set('Authorization', auth).send(place(1)).expect(201);
      await http.post('/v1/favorites').set('Authorization', auth).send(place(2)).expect(429);
      clock += 60_000;
      await http.post('/v1/favorites').set('Authorization', auth).send(place(2)).expect(201);
    });

    it('does not count reads', async () => {
      const http = await boot({ WRITE_RATE_LIMIT_MAX: '1' });
      const auth = await as('alice');
      for (let i = 0; i < 5; i++)
        await http.get('/v1/favorites').set('Authorization', auth).expect(200);
      await http.post('/v1/favorites').set('Authorization', auth).send(place(1)).expect(201);
    });

    it('shares one budget with connections writes', async () => {
      const http = await boot({ WRITE_RATE_LIMIT_MAX: '1' });
      const auth = await as('alice');
      await http.post('/v1/favorites').set('Authorization', auth).send(place(1)).expect(201);
      await http.delete('/v1/connections/mock').set('Authorization', auth).expect(429);
    });

    it('limits consent writes but never blocks account erasure', async () => {
      const http = await boot({ WRITE_RATE_LIMIT_MAX: '1' });
      const auth = await as('alice');
      await http.post('/v1/favorites').set('Authorization', auth).send(place(1)).expect(201);
      await http
        .post('/v1/consent')
        .set('Authorization', auth)
        .send({ consentType: 'ANALYTICS', granted: true })
        .expect(429);
      const erase = await http.delete('/v1/me').set('Authorization', auth);
      expect(erase.status).not.toBe(429);
    });

    it('rejects unauthenticated writes with 401 before counting', async () => {
      const http = await boot({ WRITE_RATE_LIMIT_MAX: '1' });
      await http.post('/v1/favorites').send(place(1)).expect(401);
      await http.post('/v1/favorites').send(place(1)).expect(401);
    });
  });
});
