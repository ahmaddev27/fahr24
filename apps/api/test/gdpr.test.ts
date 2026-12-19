import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import {
  ConsentEvent,
  ConsentStateResponse,
  DataExport,
  ErrorEnvelope,
  type FavoriteInput,
} from '@fahr24/contracts';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { configureApp } from '../src/app.factory';
import { AppModule } from '../src/app.module';
import { AccessTokenService } from '../src/auth/access-token.service';
import { CONNECTIONS_REPOSITORY } from '../src/connections/connections.tokens';
import { InMemoryConnectionsRepository } from '../src/connections/in-memory-connections.repository';
import { FAVORITES_REPOSITORY } from '../src/favorites/favorites.tokens';
import { InMemoryFavoritesRepository } from '../src/favorites/in-memory-favorites.repository';
import { GDPR_REPOSITORY } from '../src/gdpr/gdpr.tokens';
import { InMemoryGdprRepository } from '../src/gdpr/in-memory-gdpr.repository';

const SECRET = 'test-secret-test-secret-test-secret-0123456789';
const tokens = new AccessTokenService(SECRET, 600);
const EMAIL_A = 'alice@example.com';
const EMAIL_B = 'bob@example.com';
const place: FavoriteInput = {
  label: 'HOME',
  displayName: 'Alexanderplatz 1, Berlin',
  coordinates: { lat: 52.5219, lng: 13.4132 },
};

describe('GDPR API', () => {
  let app: INestApplication;
  let favorites: InMemoryFavoritesRepository;
  let connections: InMemoryConnectionsRepository;
  let gdpr: InMemoryGdprRepository;
  let http: ReturnType<typeof request>;
  let alice = '';
  let bob = '';

  const as = async (user: string) => 'Bearer ' + (await tokens.issue(user)).accessToken;

  async function boot(env: Record<string, string>, override = true) {
    const builder = Test.createTestingModule({ imports: [AppModule.register(env)] });
    if (override)
      builder
        .overrideProvider(FAVORITES_REPOSITORY)
        .useValue(favorites)
        .overrideProvider(CONNECTIONS_REPOSITORY)
        .useValue(connections)
        .overrideProvider(GDPR_REPOSITORY)
        .useValue(gdpr);
    app = configureApp((await builder.compile()).createNestApplication());
    await app.init();
    return request(app.getHttpServer());
  }

  beforeEach(async () => {
    favorites = new InMemoryFavoritesRepository();
    connections = new InMemoryConnectionsRepository();
    gdpr = new InMemoryGdprRepository(favorites, connections);
    gdpr.seedUser('user-alice', EMAIL_A);
    gdpr.seedUser('user-bob', EMAIL_B);
    http = await boot({ NODE_ENV: 'test', AUTH_JWT_SECRET: SECRET });
    [alice, bob] = [await as('user-alice'), await as('user-bob')];
  });
  afterEach(() => app.close());

  const consent = (auth: string, body: object) =>
    http.post('/v1/consent').set('Authorization', auth).send(body);
  const exportOf = async (auth: string) =>
    DataExport.parse((await http.get('/v1/me/export').set('Authorization', auth).expect(200)).body);

  describe('authentication', () => {
    const routes: Array<['get' | 'post' | 'delete', string]> = [
      ['post', '/v1/consent'],
      ['get', '/v1/consent'],
      ['get', '/v1/me/export'],
      ['delete', '/v1/me'],
    ];

    it.each(routes)('%s %s without a token is 401', async (method, path) => {
      const res = await http[method](path)
        .send({ consentType: 'ANALYTICS', granted: true })
        .expect(401);
      expect(ErrorEnvelope.parse(res.body).error.code).toBe('UNAUTHORIZED');
    });

    it.each(routes)('%s %s with an invalid or forged token is 401', async (method, path) => {
      const forged = (
        await new AccessTokenService('another-secret-another-secret-another-0', 600).issue(
          'user-alice',
        )
      ).accessToken;
      for (const header of ['Bearer not.a.jwt', 'Bearer ' + forged]) {
        await http[method](path)
          .set('Authorization', header)
          .send({ consentType: 'ANALYTICS', granted: true })
          .expect(401);
      }
    });

    it('is 503 when authenticated but no database is configured', async () => {
      await app.close();
      http = await boot({ NODE_ENV: 'test', AUTH_JWT_SECRET: SECRET }, false);
      const res = await http.get('/v1/me/export').set('Authorization', alice).expect(503);
      expect(ErrorEnvelope.parse(res.body).error.code).toBe('ACCOUNT_DATA_DISABLED');
    });
  });

  describe('consent', () => {
    it('appends an event and an audit event, never mutating history', async () => {
      const first = ConsentEvent.parse(
        (await consent(alice, { consentType: 'ANALYTICS', granted: true }).expect(201)).body,
      );
      await consent(alice, { consentType: 'ANALYTICS', granted: false }).expect(201);
      const data = await exportOf(alice);
      expect(data.consentEvents.map((c) => c.granted)).toEqual([true, false]);
      expect(data.consentEvents[0]).toEqual(first);
      expect(data.auditEvents.map((a) => a.action)).toEqual([
        'CONSENT_GRANTED',
        'CONSENT_WITHDRAWN',
        'EXPORT_REQUESTED',
      ]);
    });

    it('GET returns the latest state per type', async () => {
      await consent(alice, { consentType: 'ANALYTICS', granted: true }).expect(201);
      await consent(alice, { consentType: 'MARKETING', granted: true }).expect(201);
      await consent(alice, { consentType: 'ANALYTICS', granted: false }).expect(201);
      await consent(bob, { consentType: 'TERMS', granted: true }).expect(201);
      const res = await http.get('/v1/consent').set('Authorization', alice).expect(200);
      const state = ConsentStateResponse.parse(res.body).consents;
      expect(state.map((c) => [c.consentType, c.granted]).sort()).toEqual([
        ['ANALYTICS', false],
        ['MARKETING', true],
      ]);
    });

    it('rejects invalid bodies and ignores a client-supplied userId', async () => {
      await consent(alice, { consentType: 'NOPE', granted: true }).expect(400);
      await consent(alice, { consentType: 'TERMS' }).expect(400);
      await consent(alice, { consentType: 'TERMS', granted: true, userId: 'user-bob' }).expect(201);
      expect((await exportOf(bob)).consentEvents).toEqual([]);
      expect((await exportOf(alice)).consentEvents).toHaveLength(1);
    });
  });

  describe('export', () => {
    it('returns the caller data only', async () => {
      await favorites.create('user-alice', place);
      await favorites.create('user-bob', { ...place, displayName: 'Bob secret place' });
      await consent(bob, { consentType: 'MARKETING', granted: true }).expect(201);
      const data = await exportOf(alice);
      expect(data.profile).toMatchObject({ id: 'user-alice', email: EMAIL_A });
      expect(data.favorites).toHaveLength(1);
      expect(data.consentEvents).toEqual([]);
      expect(JSON.stringify(data)).not.toMatch(/bob|Bob secret/);
      expect(data.auditEvents.map((a) => a.action)).toEqual(['EXPORT_REQUESTED']);
    });

    it('includes the caller ride-app connections and nothing else about them', async () => {
      await connections.upsert('user-alice', 'mock');
      await connections.upsert('user-alice', 'uber');
      await connections.upsert('user-bob', 'bolt');
      const data = await exportOf(alice);
      expect(data.connections.map((c) => c.provider)).toEqual(['mock', 'uber']);
      for (const c of data.connections)
        expect(Object.keys(c).sort()).toEqual(['createdAt', 'id', 'provider', 'status']);
      expect(JSON.stringify(data)).not.toContain('bolt');
      expect((await exportOf(bob)).connections.map((c) => c.provider)).toEqual(['bolt']);
    });

    it('audit events carry no metadata', async () => {
      const data = await exportOf(alice);
      expect(Object.keys(data.auditEvents[0] ?? {}).sort()).toEqual(['action', 'createdAt', 'id']);
    });
  });

  describe('deletion', () => {
    it('removes the user and cascades favorites and consent, leaving the other user intact', async () => {
      await favorites.create('user-alice', place);
      await favorites.create('user-bob', place);
      await consent(alice, { consentType: 'ANALYTICS', granted: true }).expect(201);
      await http.delete('/v1/me').set('Authorization', alice).expect(204);
      expect(await favorites.listByOwner('user-alice')).toEqual([]);
      expect(await favorites.listByOwner('user-bob')).toHaveLength(1);
      const stored = gdpr.dump();
      expect(stored.users.map((u) => u.id)).toEqual(['user-bob']);
      expect(stored.consents).toEqual([]);
    });

    it('keeps one anonymous ACCOUNT_DELETED audit row and no other trace', async () => {
      await consent(alice, { consentType: 'ANALYTICS', granted: true }).expect(201);
      await http.delete('/v1/me').set('Authorization', alice).expect(204);
      const rows = gdpr.dump().audits;
      expect(rows).toHaveLength(1);
      expect(rows[0]?.userId).toBeNull();
      expect(rows[0]?.event.action).toBe('ACCOUNT_DELETED');
      expect(JSON.stringify(rows)).not.toContain('user-alice');
    });

    it('the token no longer resolves to a user: every route is 401, second delete included', async () => {
      await http.delete('/v1/me').set('Authorization', alice).expect(204);
      await http.delete('/v1/me').set('Authorization', alice).expect(401);
      await http.get('/v1/me/export').set('Authorization', alice).expect(401);
      await http.get('/v1/consent').set('Authorization', alice).expect(401);
      await consent(alice, { consentType: 'TERMS', granted: true }).expect(401);
    });

    it('cannot delete another user: the target is always the token subject', async () => {
      await http
        .delete('/v1/me')
        .query({ userId: 'user-bob' })
        .set('Authorization', alice)
        .expect(204);
      expect(gdpr.dump().users.map((u) => u.id)).toEqual(['user-bob']);
    });
  });

  it('never logs emails, coordinates, addresses or tokens', async () => {
    const out: string[] = [];
    const spies = [process.stdout, process.stderr].map((s) =>
      vi.spyOn(s, 'write').mockImplementation((chunk: unknown) => (out.push(String(chunk)), true)),
    );
    await favorites.create('user-alice', place);
    await consent(alice, { consentType: 'ANALYTICS', granted: true });
    await http.get('/v1/me/export').set('Authorization', alice);
    await http.delete('/v1/me').set('Authorization', alice);
    await http.get('/v1/me/export').set('Authorization', alice);
    spies.forEach((s) => s.mockRestore());
    const logged = out.join('\n');
    for (const secret of [
      SECRET,
      alice.slice(7),
      EMAIL_A,
      'Alexanderplatz',
      '52.5219',
      '13.4132',
    ]) {
      expect(logged).not.toContain(secret);
    }
  });
});
