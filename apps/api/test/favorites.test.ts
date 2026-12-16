import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import { ErrorEnvelope, Favorite, FavoritesListResponse } from '@fahr24/contracts';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { configureApp } from '../src/app.factory';
import { AppModule } from '../src/app.module';
import { AccessTokenService } from '../src/auth/access-token.service';
import { FAVORITES_REPOSITORY } from '../src/favorites/favorites.tokens';
import { InMemoryFavoritesRepository } from '../src/favorites/in-memory-favorites.repository';

const SECRET = 'test-secret-test-secret-test-secret-0123456789';
const tokens = new AccessTokenService(SECRET, 600);
const home = {
  label: 'HOME',
  displayName: 'Alexanderplatz 1, Berlin',
  coordinates: { lat: 52.5219, lng: 13.4132 },
};
const saved = {
  label: 'SAVED',
  displayName: 'Brandenburger Tor',
  coordinates: { lat: 52.5163, lng: 13.3777 },
};

describe('favorites API', () => {
  let app: INestApplication;
  let repo: InMemoryFavoritesRepository;
  let http: ReturnType<typeof request>;
  let alice = '';
  let bob = '';

  const as = async (user: string) => 'Bearer ' + (await tokens.issue(user)).accessToken;

  async function boot(env: Record<string, string>, override = true) {
    const builder = Test.createTestingModule({ imports: [AppModule.register(env)] });
    if (override) builder.overrideProvider(FAVORITES_REPOSITORY).useValue(repo);
    app = configureApp((await builder.compile()).createNestApplication());
    await app.init();
    return request(app.getHttpServer());
  }

  beforeEach(async () => {
    repo = new InMemoryFavoritesRepository();
    http = await boot({ NODE_ENV: 'test', AUTH_JWT_SECRET: SECRET });
    [alice, bob] = [await as('user-alice'), await as('user-bob')];
  });
  afterEach(() => app.close());

  type Method = 'get' | 'post' | 'put' | 'delete';
  const call = (method: Method, path: string) => http[method](path);

  const create = async (auth: string, body: object = saved) =>
    Favorite.parse(
      (await http.post('/v1/favorites').set('Authorization', auth).send(body).expect(201)).body,
    );

  describe('authentication', () => {
    const routes: Array<[Method, string]> = [
      ['get', '/v1/favorites'],
      ['post', '/v1/favorites'],
      ['get', '/v1/favorites/some-id'],
      ['put', '/v1/favorites/some-id'],
      ['delete', '/v1/favorites/some-id'],
    ];

    it.each(routes)('%s %s without a token is 401', async (method, path) => {
      const res = await call(method, path).send(saved).expect(401);
      expect(ErrorEnvelope.parse(res.body).error.code).toBe('UNAUTHORIZED');
    });

    it.each(routes)('%s %s with an invalid token is 401', async (method, path) => {
      const forged = (
        await new AccessTokenService('another-secret-another-secret-another-0', 600).issue(
          'user-alice',
        )
      ).accessToken;
      for (const header of ['Bearer not.a.jwt', 'Bearer ' + forged]) {
        await call(method, path).set('Authorization', header).send(saved).expect(401);
      }
    });

    it('is 401 for everyone when auth is disabled (no AUTH_JWT_SECRET)', async () => {
      await app.close();
      http = await boot({ NODE_ENV: 'test' });
      await http.get('/v1/favorites').set('Authorization', alice).expect(401);
    });

    it('is 503 when authenticated but no database is configured', async () => {
      await app.close();
      http = await boot({ NODE_ENV: 'test', AUTH_JWT_SECRET: SECRET }, false);
      const res = await http.get('/v1/favorites').set('Authorization', alice).expect(503);
      expect(ErrorEnvelope.parse(res.body).error.code).toBe('FAVORITES_DISABLED');
    });
  });

  describe('own favorites', () => {
    it('creates, lists, gets, updates and deletes', async () => {
      const created = await create(alice);
      expect(created).toMatchObject(saved);
      const list = FavoritesListResponse.parse(
        (await http.get('/v1/favorites').set('Authorization', alice).expect(200)).body,
      );
      expect(list.favorites).toEqual([created]);
      const got = await http
        .get('/v1/favorites/' + created.id)
        .set('Authorization', alice)
        .expect(200);
      expect(got.body).toEqual(created);
      const next = { ...saved, displayName: 'Reichstag', label: 'WORK' };
      const updated = Favorite.parse(
        (
          await http
            .put('/v1/favorites/' + created.id)
            .set('Authorization', alice)
            .send(next)
            .expect(200)
        ).body,
      );
      expect(updated).toMatchObject({ ...next, id: created.id });
      await http
        .delete('/v1/favorites/' + created.id)
        .set('Authorization', alice)
        .expect(204);
      await http
        .get('/v1/favorites/' + created.id)
        .set('Authorization', alice)
        .expect(404);
    });

    it('list only contains the caller favorites', async () => {
      await create(alice);
      await create(bob, home);
      const list = FavoritesListResponse.parse(
        (await http.get('/v1/favorites').set('Authorization', bob).expect(200)).body,
      );
      expect(list.favorites.map((f) => f.label)).toEqual(['HOME']);
    });

    it('ignores a client-supplied userId and cannot create for someone else', async () => {
      const created = Favorite.parse(
        (
          await http
            .post('/v1/favorites')
            .set('Authorization', alice)
            .send({ ...saved, userId: 'user-bob' })
            .expect(201)
        ).body,
      );
      expect(created).not.toHaveProperty('userId');
      expect(await repo.listByOwner('user-bob')).toEqual([]);
      expect(await repo.listByOwner('user-alice')).toHaveLength(1);
    });
  });

  describe('IDOR: another user favorite is 404 and untouched', () => {
    it('GET, PUT and DELETE by a non-owner answer 404 with the same envelope as a missing id', async () => {
      const victim = await create(bob, home);
      const missing = ErrorEnvelope.parse(
        (await http.get('/v1/favorites/missing-id').set('Authorization', alice).expect(404)).body,
      );
      const probes = [
        http.get('/v1/favorites/' + victim.id).set('Authorization', alice),
        http
          .put('/v1/favorites/' + victim.id)
          .set('Authorization', alice)
          .send({ ...saved, displayName: 'Hijacked' }),
        http.delete('/v1/favorites/' + victim.id).set('Authorization', alice),
      ];
      for (const probe of probes) {
        const body = ErrorEnvelope.parse((await probe.expect(404)).body);
        expect(body.error).toEqual(missing.error);
      }
      expect(await repo.findOwned('user-bob', victim.id)).toEqual(victim);
    });
  });

  describe('validation', () => {
    it.each([
      ['bad label', { ...saved, label: 'FAVOURITE' }],
      ['missing label', { displayName: 'x', coordinates: saved.coordinates }],
      ['missing coordinates', { label: 'SAVED', displayName: 'x' }],
      ['out-of-range latitude', { ...saved, coordinates: { lat: 91, lng: 0 } }],
      ['empty displayName', { ...saved, displayName: '  ' }],
      ['oversized displayName', { ...saved, displayName: 'a'.repeat(201) }],
    ])('POST rejects %s with 400', async (_name, body) => {
      const res = await http
        .post('/v1/favorites')
        .set('Authorization', alice)
        .send(body)
        .expect(400);
      expect(ErrorEnvelope.parse(res.body).error.code).toBe('VALIDATION_FAILED');
    });

    it('PUT rejects an invalid body with 400', async () => {
      const created = await create(alice);
      await http
        .put('/v1/favorites/' + created.id)
        .set('Authorization', alice)
        .send({ label: 'X' })
        .expect(400);
    });
  });

  describe('one HOME and one WORK per user', () => {
    it('rejects a second HOME with 409 but allows other users and repeated SAVED', async () => {
      await create(alice, home);
      const res = await http
        .post('/v1/favorites')
        .set('Authorization', alice)
        .send(home)
        .expect(409);
      expect(ErrorEnvelope.parse(res.body).error.code).toBe('FAVORITE_LABEL_TAKEN');
      await create(bob, home);
      await create(alice, saved);
      await create(alice, { ...saved, displayName: 'Another saved place' });
    });

    it('rejects relabeling a favorite to an occupied HOME, but allows re-saving the same HOME', async () => {
      const existingHome = await create(alice, home);
      const other = await create(alice, saved);
      await http
        .put('/v1/favorites/' + other.id)
        .set('Authorization', alice)
        .send({ ...saved, label: 'HOME' })
        .expect(409);
      await http
        .put('/v1/favorites/' + existingHome.id)
        .set('Authorization', alice)
        .send({ ...home, displayName: 'New home' })
        .expect(200);
    });
  });
});
