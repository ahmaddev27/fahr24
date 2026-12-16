import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import {
  AuthorizeResponse,
  Connection,
  ConnectionsListResponse,
  ErrorEnvelope,
} from '@fahr24/contracts';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { configureApp } from '../src/app.factory';
import { AppModule } from '../src/app.module';
import { AccessTokenService } from '../src/auth/access-token.service';
import { CONNECTIONS_REPOSITORY } from '../src/connections/connections.tokens';
import { InMemoryConnectionsRepository } from '../src/connections/in-memory-connections.repository';

const SECRET = 'test-secret-test-secret-test-secret-0123456789';
const tokens = new AccessTokenService(SECRET, 600);
const REDIRECT = 'fahr24://oauth/callback';
const ENV = { NODE_ENV: 'test', AUTH_JWT_SECRET: SECRET, FAHR24_ENABLE_MOCK_OAUTH: 'true' };

describe('connections API', () => {
  let app: INestApplication;
  let repo: InMemoryConnectionsRepository;
  let http: ReturnType<typeof request>;
  let alice = '';
  let bob = '';

  const as = async (user: string) => 'Bearer ' + (await tokens.issue(user)).accessToken;

  async function boot(env: Record<string, string>, override = true) {
    const builder = Test.createTestingModule({ imports: [AppModule.register(env)] });
    if (override) builder.overrideProvider(CONNECTIONS_REPOSITORY).useValue(repo);
    app = configureApp((await builder.compile()).createNestApplication());
    await app.init();
    return request(app.getHttpServer());
  }

  const authorize = (auth: string, provider = 'mock', redirectUri = REDIRECT) =>
    http
      .post(`/v1/connections/${provider}/authorize`)
      .set('Authorization', auth)
      .send({ redirectUri });

  const start = async (auth: string) => {
    const res = await authorize(auth);
    expect(res.status).toBe(200);
    const { authorizeUrl, state } = AuthorizeResponse.parse(res.body);
    return { state, code: new URL(authorizeUrl).searchParams.get('code') ?? '' };
  };

  const callback = (auth: string, body: object, provider = 'mock') =>
    http.post(`/v1/connections/${provider}/callback`).set('Authorization', auth).send(body);

  const errorCode = (res: { body: unknown }) => ErrorEnvelope.parse(res.body).error.code;

  beforeEach(async () => {
    repo = new InMemoryConnectionsRepository();
    http = await boot(ENV);
    [alice, bob] = [await as('user-alice'), await as('user-bob')];
  });
  afterEach(async () => {
    vi.useRealTimers();
    await app.close();
  });

  describe('authentication', () => {
    const routes: Array<['get' | 'post' | 'delete', string]> = [
      ['get', '/v1/connections'],
      ['post', '/v1/connections/mock/authorize'],
      ['post', '/v1/connections/mock/callback'],
      ['delete', '/v1/connections/mock'],
    ];

    it.each(routes)('%s %s without a token is 401', async (method, path) => {
      const res = await http[method](path)
        .send({ redirectUri: REDIRECT, code: 'c', state: 's' })
        .expect(401);
      expect(errorCode(res)).toBe('UNAUTHORIZED');
    });

    it('is 503 when authenticated but no database is configured', async () => {
      await app.close();
      http = await boot(ENV, false);
      const res = await http.get('/v1/connections').set('Authorization', alice).expect(503);
      expect(errorCode(res)).toBe('CONNECTIONS_DISABLED');
    });
  });

  describe('mock OAuth flow (PKCE + state)', () => {
    it('completes authorize then callback and lists the connection', async () => {
      const { state, code } = await start(alice);
      const res = await callback(alice, { code, state }).expect(200);
      expect(Connection.parse(res.body)).toMatchObject({ provider: 'mock', status: 'CONNECTED' });
      const list = ConnectionsListResponse.parse(
        (await http.get('/v1/connections').set('Authorization', alice).expect(200)).body,
      );
      expect(list.connections).toHaveLength(1);
    });

    it('stores no secret material in the connection', async () => {
      const { state, code } = await start(alice);
      const res = await callback(alice, { code, state }).expect(200);
      expect(Object.keys(res.body as object).sort()).toEqual([
        'createdAt',
        'id',
        'provider',
        'status',
      ]);
    });

    it('connecting twice keeps a single connection', async () => {
      for (let i = 0; i < 2; i++) {
        const { state, code } = await start(alice);
        await callback(alice, { code, state }).expect(200);
      }
      const list = ConnectionsListResponse.parse(
        (await http.get('/v1/connections').set('Authorization', alice)).body,
      );
      expect(list.connections).toHaveLength(1);
    });

    it('rejects a forged code (PKCE exchange fails) and connects nothing', async () => {
      const { state } = await start(alice);
      const res = await callback(alice, { code: 'forged-code', state }).expect(400);
      expect(errorCode(res)).toBe('INVALID_GRANT');
      expect(await repo.list('user-alice')).toEqual([]);
    });

    it('rejects a code bound to a different PKCE challenge', async () => {
      const first = await start(alice);
      const second = await start(alice);
      // second.code is bound to the other flow verifier, so pairing it with first.state fails the S256 check.
      const res = await callback(alice, { code: second.code, state: first.state }).expect(400);
      expect(errorCode(res)).toBe('INVALID_GRANT');
    });
  });

  describe('state (CSRF)', () => {
    it('rejects an unknown state', async () => {
      const { code } = await start(alice);
      expect(
        errorCode(await callback(alice, { code, state: 'not-a-real-state' }).expect(400)),
      ).toBe('INVALID_STATE');
    });

    it('rejects a missing state with 400', async () => {
      const { code } = await start(alice);
      await callback(alice, { code }).expect(400);
    });

    it('is single use: a replayed state is rejected', async () => {
      const { state, code } = await start(alice);
      await callback(alice, { code, state }).expect(200);
      expect(errorCode(await callback(alice, { code, state }).expect(400))).toBe('INVALID_STATE');
    });

    it('rejects an expired state', async () => {
      vi.useFakeTimers({ toFake: ['Date'] });
      // Long-lived token so only the flow state, not the access token, expires.
      const longLived =
        'Bearer ' + (await new AccessTokenService(SECRET, 86400).issue('user-alice')).accessToken;
      const { state, code } = await start(longLived);
      vi.setSystemTime(Date.now() + 11 * 60 * 1000);
      expect(errorCode(await callback(longLived, { code, state }).expect(400))).toBe(
        'INVALID_STATE',
      );
    });

    it('rejects a state started by another user', async () => {
      const { state, code } = await start(alice);
      expect(errorCode(await callback(bob, { code, state }).expect(400))).toBe('INVALID_STATE');
      expect(await repo.list('user-bob')).toEqual([]);
    });

    it("another user cannot burn the owner's state: the owner still completes, once", async () => {
      const { state, code } = await start(alice);
      expect(errorCode(await callback(bob, { code, state }).expect(400))).toBe('INVALID_STATE');
      await callback(alice, { code, state }).expect(200);
      expect(errorCode(await callback(alice, { code, state }).expect(400))).toBe('INVALID_STATE');
    });

    it("a wrong-provider callback does not burn the owner's state", async () => {
      const { state, code } = await start(alice);
      await callback(alice, { code, state }, 'uber').expect(409);
      await callback(alice, { code, state }).expect(200);
    });
  });

  describe('redirect validation', () => {
    it.each([
      'https://evil.example/cb',
      'fahr24://oauth/callback.evil',
      'fahr24://oauth/callback/../x',
      'FAHR24://oauth/callback',
      '//evil.example',
      ' fahr24://oauth/callback',
    ])('rejects non-allowlisted redirectUri %s', async (redirectUri) => {
      const res = await authorize(alice, 'mock', redirectUri);
      expect(res.status).toBe(400);
      expect(errorCode(res)).toBe('REDIRECT_URI_NOT_ALLOWED');
    });

    it('honours a configured allowlist', async () => {
      await app.close();
      http = await boot({
        ...ENV,
        CONNECTIONS_REDIRECT_URI_ALLOWLIST:
          'https://app.fahr24.example/cb, fahr24://oauth/callback',
      });
      expect((await authorize(alice, 'mock', 'https://app.fahr24.example/cb')).status).toBe(200);
    });

    it('rejects an empty or missing redirectUri', async () => {
      await http
        .post('/v1/connections/mock/authorize')
        .set('Authorization', alice)
        .send({})
        .expect(400);
      await http
        .post('/v1/connections/mock/authorize')
        .set('Authorization', alice)
        .send({ redirectUri: '' })
        .expect(400);
    });
  });

  describe('providers', () => {
    it.each(['uber', 'bolt', 'freenow'])(
      '%s authorize is 409 PROVIDER_NOT_AVAILABLE',
      async (provider) => {
        const res = await authorize(alice, provider);
        expect(res.status).toBe(409);
        expect(errorCode(res)).toBe('PROVIDER_NOT_AVAILABLE');
      },
    );

    it.each(['uber', 'bolt', 'freenow'])(
      '%s callback is 409 and never connects',
      async (provider) => {
        await callback(alice, { code: 'c', state: 's' }, provider).expect(409);
        expect(await repo.list('user-alice')).toEqual([]);
      },
    );

    it('an unknown provider is 404', async () => {
      expect((await authorize(alice, 'lyft')).status).toBe(404);
    });

    it('the mock is 409 unless enabled by flag', async () => {
      await app.close();
      http = await boot({ NODE_ENV: 'test', AUTH_JWT_SECRET: SECRET });
      expect((await authorize(alice)).status).toBe(409);
    });

    it('the mock is 409 in production even with the flag', async () => {
      await app.close();
      http = await boot({ ...ENV, NODE_ENV: 'production' });
      expect((await authorize(alice)).status).toBe(409);
    });
  });

  describe('disconnect and ownership', () => {
    const connect = async (auth: string) => {
      const { state, code } = await start(auth);
      await callback(auth, { code, state }).expect(200);
    };
    const count = async (auth: string) =>
      ConnectionsListResponse.parse(
        (await http.get('/v1/connections').set('Authorization', auth)).body,
      ).connections.length;

    it('deletes the connection, and a second disconnect is idempotent', async () => {
      await connect(alice);
      await http.delete('/v1/connections/mock').set('Authorization', alice).expect(204);
      await http.delete('/v1/connections/mock').set('Authorization', alice).expect(204);
      expect(await count(alice)).toBe(0);
    });

    it('disconnecting a real provider is a harmless 204', async () => {
      await http.delete('/v1/connections/uber').set('Authorization', alice).expect(204);
    });

    it('users only see their own connections', async () => {
      await connect(alice);
      expect(await count(bob)).toBe(0);
    });

    it('a user cannot disconnect another user', async () => {
      await connect(alice);
      await http.delete('/v1/connections/mock').set('Authorization', bob).expect(204);
      expect(await count(alice)).toBe(1);
    });
  });
});
