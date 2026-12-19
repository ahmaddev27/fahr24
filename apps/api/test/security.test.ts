import 'reflect-metadata';
import { createHmac } from 'node:crypto';
import { Test } from '@nestjs/testing';
import { Logger, type INestApplication } from '@nestjs/common';
import {
  AuthorizeResponse,
  ConnectionsListResponse,
  DataExport,
  ErrorEnvelope,
  FavoritesListResponse,
  MeResponse,
} from '@fahr24/contracts';
import { SignJWT } from 'jose';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { configureApp } from '../src/app.factory';
import { AppModule } from '../src/app.module';
import { AccessTokenService } from '../src/auth/access-token.service';
import { AuthGuard } from '../src/auth/auth.guard';
import { AUTH_RATE_LIMITER, SOCIAL_TOKEN_VERIFIER, USER_REPOSITORY } from '../src/auth/auth.tokens';
import { FakeSocialTokenVerifier } from '../src/auth/fake-social-token-verifier';
import { GUEST_PRINCIPAL, type AuthGateway } from '../src/auth/auth.types';
import { InMemoryUserRepository } from '../src/auth/in-memory-user.repository';
import type { UserRepository } from '../src/auth/user.repository';
import { CONNECTIONS_REPOSITORY, OAUTH_PROVIDERS } from '../src/connections/connections.tokens';
import { InMemoryConnectionsRepository } from '../src/connections/in-memory-connections.repository';
import { MockOAuthProvider } from '../src/connections/mock-oauth.provider';
import { s256Challenge } from '../src/connections/pkce';
import { FAVORITES_REPOSITORY } from '../src/favorites/favorites.tokens';
import { InMemoryFavoritesRepository } from '../src/favorites/in-memory-favorites.repository';
import { GDPR_REPOSITORY } from '../src/gdpr/gdpr.tokens';
import { InMemoryGdprRepository } from '../src/gdpr/in-memory-gdpr.repository';
import { FixedWindowRateLimiter } from '../src/places/rate-limiter';

const SECRET = 'test-secret-test-secret-test-secret-0123456789';
const REDIRECT = 'fahr24://oauth/callback';
const ENV = {
  NODE_ENV: 'test',
  AUTH_JWT_SECRET: SECRET,
  APPLE_CLIENT_IDS: 'com.fahr24.app',
  GOOGLE_CLIENT_IDS: 'g-client-1',
  FAHR24_ENABLE_MOCK_OAUTH: 'true',
};
const NONCE = 'n'.repeat(40);
const EMAIL_A = 'alice.private@example.com';
const EMAIL_B = 'bob.private@example.com';
const ADDRESS = 'Alexanderplatz 1, Berlin';
const PLACE = { label: 'HOME', displayName: ADDRESS, coordinates: { lat: 52.5219, lng: 13.4132 } };
const OTHER_PLACE = {
  label: 'SAVED',
  displayName: 'Brandenburger Tor',
  coordinates: { lat: 52.5163, lng: 13.3777 },
};

/** Users exist exactly while the GDPR fake still holds them, so account deletion revokes tokens end to end. */
class GdprBackedUsers implements UserRepository {
  constructor(private readonly gdpr: InMemoryGdprRepository) {}
  async upsertFromIdentity(): Promise<never> {
    throw new Error('not used in security tests');
  }
  async exists(userId: string): Promise<boolean> {
    return this.gdpr.dump().users.some((u) => u.id === userId);
  }
}

/** Captures the PKCE verifier the service hands to the provider, so leak tests know what to look for. */
class RecordingProvider extends MockOAuthProvider {
  verifiers: string[] = [];
  challenges: string[] = [];
  override authorize(params: Parameters<MockOAuthProvider['authorize']>[0]) {
    this.challenges.push(params.codeChallenge);
    return super.authorize(params);
  }
  override exchange(params: { code: string; codeVerifier: string }): Promise<boolean> {
    this.verifiers.push(params.codeVerifier);
    return super.exchange(params);
  }
}

const b64url = (value: object | string): string =>
  Buffer.from(typeof value === 'string' ? value : JSON.stringify(value)).toString('base64url');

describe('security suite', () => {
  let app: INestApplication;
  let http: ReturnType<typeof request>;
  let favorites: InMemoryFavoritesRepository;
  let gdpr: InMemoryGdprRepository;
  let connections: InMemoryConnectionsRepository;
  let provider: RecordingProvider;
  let alice = '';
  let bob = '';
  let aliceId = '';
  let bobId = '';
  const tokens = new AccessTokenService(SECRET, 600);
  const bearer = async (userId: string) => 'Bearer ' + (await tokens.issue(userId)).accessToken;
  const verifier = new FakeSocialTokenVerifier().accept(
    'google',
    'valid-google-token-aaaaaaaa',
    NONCE,
    {
      subject: 'g-1',
      email: EMAIL_A,
    },
  );

  async function boot(
    extra: { limiter?: FixedWindowRateLimiter; env?: Record<string, string> } = {},
  ) {
    const builder = Test.createTestingModule({
      imports: [AppModule.register({ ...ENV, ...extra.env })],
    })
      .overrideProvider(FAVORITES_REPOSITORY)
      .useValue(favorites)
      .overrideProvider(GDPR_REPOSITORY)
      .useValue(gdpr)
      .overrideProvider(CONNECTIONS_REPOSITORY)
      .useValue(connections)
      .overrideProvider(OAUTH_PROVIDERS)
      .useValue({ mock: provider })
      .overrideProvider(USER_REPOSITORY)
      .useValue(new GdprBackedUsers(gdpr))
      .overrideProvider(SOCIAL_TOKEN_VERIFIER)
      .useValue(verifier);
    if (extra.limiter) builder.overrideProvider(AUTH_RATE_LIMITER).useValue(extra.limiter);
    app = configureApp((await builder.compile()).createNestApplication());
    await app.init();
    http = request(app.getHttpServer());
  }

  beforeEach(async () => {
    favorites = new InMemoryFavoritesRepository();
    connections = new InMemoryConnectionsRepository();
    gdpr = new InMemoryGdprRepository(favorites, connections);
    provider = new RecordingProvider();
    aliceId = '11111111-1111-4111-8111-111111111111';
    bobId = '22222222-2222-4222-8222-222222222222';
    gdpr.seedUser(aliceId, EMAIL_A);
    gdpr.seedUser(bobId, EMAIL_B);
    await boot();
    [alice, bob] = [await bearer(aliceId), await bearer(bobId)];
  });
  afterEach(async () => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    await app.close();
  });

  const errorCode = (res: { body: unknown }) => ErrorEnvelope.parse(res.body).error.code;
  const saveFavorite = async (auth: string, body: object = PLACE) =>
    (await http.post('/v1/favorites').set('Authorization', auth).send(body).expect(201)).body as {
      id: string;
    };
  const startFlow = async (auth: string) => {
    const res = await http
      .post('/v1/connections/mock/authorize')
      .set('Authorization', auth)
      .send({ redirectUri: REDIRECT })
      .expect(200);
    const { authorizeUrl, state } = AuthorizeResponse.parse(res.body);
    return { state, code: new URL(authorizeUrl).searchParams.get('code') ?? '' };
  };
  const callback = (auth: string, body: object, name = 'mock') =>
    http.post(`/v1/connections/${name}/callback`).set('Authorization', auth).send(body);

  const PROTECTED: Array<['get' | 'post' | 'put' | 'delete', string]> = [
    ['get', '/v1/favorites'],
    ['post', '/v1/favorites'],
    ['put', '/v1/favorites/x'],
    ['delete', '/v1/favorites/x'],
    ['get', '/v1/connections'],
    ['post', '/v1/connections/mock/authorize'],
    ['post', '/v1/connections/mock/callback'],
    ['delete', '/v1/connections/mock'],
    ['post', '/v1/consent'],
    ['get', '/v1/consent'],
    ['get', '/v1/me/export'],
    ['delete', '/v1/me'],
  ];

  describe('auth bypass', () => {
    const forged = async (): Promise<Record<string, string>> => {
      const good = (await tokens.issue(aliceId)).accessToken;
      const [header, , signature] = good.split('.') as [string, string, string];
      const claims = (sub: string) => ({
        sub,
        iss: 'fahr24',
        iat: 1,
        exp: Math.floor(Date.now() / 1000) + 600,
      });
      const hmac = (data: string, key: string) =>
        createHmac('sha256', key).update(data).digest('base64url');
      const signed = (key: string) => {
        const body = b64url(claims(aliceId));
        return `${header}.${body}.${hmac(`${header}.${body}`, key)}`;
      };
      return {
        'alg none': `${b64url({ alg: 'none', typ: 'JWT' })}.${b64url(claims(aliceId))}.`,
        'alg none with signature': `${b64url({ alg: 'none', typ: 'JWT' })}.${b64url(claims(aliceId))}.${signature}`,
        'wrong secret': signed('another-secret-another-secret-0123456789'),
        'empty secret': signed(''),
        'tampered payload (other subject, original signature)': `${header}.${b64url(claims(bobId))}.${signature}`,
        'truncated signature': good.slice(0, -6),
        garbage: 'not.a.jwt',
        'empty parts': '..',
      };
    };

    it('rejects every forged token on every protected route with 401', async () => {
      for (const [name, token] of Object.entries(await forged())) {
        for (const [method, path] of PROTECTED) {
          const res = await http[method](path)
            .set('Authorization', 'Bearer ' + token)
            .send({});
          expect([name, res.status]).toEqual([name, 401]);
          expect(errorCode(res)).toBe('UNAUTHORIZED');
        }
      }
    });

    it('treats every forged token as a guest on /v1/me', async () => {
      for (const token of Object.values(await forged())) {
        const res = await http
          .get('/v1/me')
          .set('Authorization', 'Bearer ' + token)
          .expect(200);
        expect(MeResponse.parse(res.body)).toEqual({ kind: 'guest' });
      }
    });

    it.each([
      'Bearer',
      'Bearer ',
      'Basic YWxpY2U6cGFzcw==',
      'Token abc',
      'Bearer a b',
      'bearertoken',
      '',
    ])('rejects malformed Authorization header %j', async (header) => {
      for (const [method, path] of PROTECTED) {
        const res = await http[method](path).set('Authorization', header).send({});
        expect(res.status).toBe(401);
      }
    });

    it('rejects an expired token', async () => {
      const expired = await new AccessTokenService(
        SECRET,
        60,
        () => new Date(Date.now() - 3_600_000),
      ).issue(aliceId);
      for (const [method, path] of PROTECTED) {
        expect(
          (
            await http[method](path)
              .set('Authorization', 'Bearer ' + expired.accessToken)
              .send({})
          ).status,
        ).toBe(401);
      }
    });

    it('rejects a token signed with the right secret but another algorithm (HS512)', async () => {
      const token = await new SignJWT({})
        .setProtectedHeader({ alg: 'HS512' })
        .setSubject(aliceId)
        .setIssuer('fahr24')
        .setExpirationTime('10m')
        .sign(new TextEncoder().encode(SECRET));
      await http
        .get('/v1/favorites')
        .set('Authorization', 'Bearer ' + token)
        .expect(401);
    });

    it('rejects a correctly signed token with a foreign issuer, missing subject or missing expiry', async () => {
      const key = new TextEncoder().encode(SECRET);
      const base = () => new SignJWT({}).setProtectedHeader({ alg: 'HS256' });
      const candidates = [
        await base().setSubject(aliceId).setIssuer('evil').setExpirationTime('10m').sign(key),
        await base().setIssuer('fahr24').setExpirationTime('10m').sign(key),
        await base().setSubject(aliceId).setIssuer('fahr24').sign(key),
      ];
      for (const token of candidates)
        await http
          .get('/v1/favorites')
          .set('Authorization', 'Bearer ' + token)
          .expect(401);
    });

    it('ignores a token passed in the query string or a cookie', async () => {
      const token = alice.replace('Bearer ', '');
      await http.get(`/v1/favorites?access_token=${token}&token=${token}`).expect(401);
      await http
        .get('/v1/favorites')
        .set('Cookie', `accessToken=${token}; token=${token}`)
        .expect(401);
    });

    it('rejects the token of a deleted account with 401, never 500', async () => {
      await http.delete('/v1/me').set('Authorization', alice).expect(204);
      for (const [method, path] of PROTECTED) {
        const res = await http[method](path).set('Authorization', alice).send(PLACE);
        expect([method, path, res.status]).toEqual([method, path, 401]);
      }
    });

    it("keeps the deleted user's token out of /v1/favorites writes (would be a foreign-key 500)", async () => {
      await http.delete('/v1/me').set('Authorization', alice).expect(204);
      const res = await http.post('/v1/favorites').set('Authorization', alice).send(PLACE);
      expect(res.status).toBe(401);
      expect(await favorites.listByOwner(aliceId)).toEqual([]);
    });

    it('reports a deleted account as guest on GET /v1/me', async () => {
      await http
        .get('/v1/me')
        .set('Authorization', alice)
        .expect(200, { kind: 'authenticated', userId: aliceId });
      await http.delete('/v1/me').set('Authorization', alice).expect(204);
      await http.get('/v1/me').set('Authorization', alice).expect(200, { kind: 'guest' });
    });

    it('answers an oversized body with 413 in the standard envelope, not 500', async () => {
      const res = await http
        .post('/v1/places/autocomplete')
        .send({ query: 'a'.repeat(200_000), sessionToken: 's' });
      expect(res.status).toBe(413);
      expect(res.body.error).toEqual({
        code: 'PAYLOAD_TOO_LARGE',
        message: 'Request body too large',
      });
      expect(typeof res.body.requestId).toBe('string');
    });

    it('answers malformed JSON with 400 and a generic message', async () => {
      const res = await http
        .post('/v1/places/autocomplete')
        .set('Content-Type', 'application/json')
        .send('{"query": "secret-fragment');
      expect(res.status).toBe(400);
      expect(res.body.error).toEqual({ code: 'BAD_REQUEST', message: 'Malformed request body' });
    });

    it('does not affect other users when one account is deleted', async () => {
      await http.delete('/v1/me').set('Authorization', alice).expect(204);
      await http.get('/v1/favorites').set('Authorization', bob).expect(200);
    });

    it('a token for a user that never existed is 401', async () => {
      const ghost = await bearer('33333333-3333-4333-8333-333333333333');
      await http.get('/v1/favorites').set('Authorization', ghost).expect(401);
    });

    describe('AuthGuard unit', () => {
      const gateway = (userId: string | null): AuthGateway => ({
        resolvePrincipal: async () =>
          userId ? { kind: 'authenticated', userId } : GUEST_PRINCIPAL,
      });
      const context = () => {
        const req: { headers: Record<string, string>; authUserId?: string } = { headers: {} };
        return { req, ctx: { switchToHttp: () => ({ getRequest: () => req }) } as never };
      };

      it('passes when the user exists and exposes only the verified id', async () => {
        const users = new InMemoryUserRepository();
        const { id } = await users.upsertFromIdentity({ provider: 'google', subject: 's' });
        const { req, ctx } = context();
        await expect(new AuthGuard(gateway(id), users).canActivate(ctx)).resolves.toBe(true);
        expect(req.authUserId).toBe(id);
      });

      it('is 401 once the user row is gone, and sets no user id', async () => {
        const users = new InMemoryUserRepository();
        const { id } = await users.upsertFromIdentity({ provider: 'google', subject: 's' });
        users.remove(id);
        const { req, ctx } = context();
        await expect(new AuthGuard(gateway(id), users).canActivate(ctx)).rejects.toMatchObject({
          status: 401,
        });
        expect(req.authUserId).toBeUndefined();
      });

      it('is 401 for a guest, with or without a user repository', async () => {
        await expect(
          new AuthGuard(gateway(null), new InMemoryUserRepository()).canActivate(context().ctx),
        ).rejects.toMatchObject({ status: 401 });
        await expect(
          new AuthGuard(gateway(null), null).canActivate(context().ctx),
        ).rejects.toMatchObject({ status: 401 });
      });

      it('skips the existence check only when no database is configured (downstream routes answer 503)', async () => {
        await expect(
          new AuthGuard(gateway('any-user'), null).canActivate(context().ctx),
        ).resolves.toBe(true);
      });
    });
  });

  describe('IDOR', () => {
    it("user B cannot read, update or delete user A's favorite (404, A's data untouched)", async () => {
      const { id } = await saveFavorite(alice);
      await http.get(`/v1/favorites/${id}`).set('Authorization', bob).expect(404);
      await http.put(`/v1/favorites/${id}`).set('Authorization', bob).send(OTHER_PLACE).expect(404);
      await http.delete(`/v1/favorites/${id}`).set('Authorization', bob).expect(404);
      const list = FavoritesListResponse.parse(
        (await http.get('/v1/favorites').set('Authorization', alice).expect(200)).body,
      );
      expect(list.favorites).toHaveLength(1);
      expect(list.favorites[0]).toMatchObject({ id, displayName: ADDRESS });
    });

    it("answers 404 identically for another user's id and a nonexistent id (no existence oracle)", async () => {
      const { id } = await saveFavorite(alice);
      const theirs = await http.get(`/v1/favorites/${id}`).set('Authorization', bob);
      const missing = await http.get('/v1/favorites/does-not-exist').set('Authorization', bob);
      expect([theirs.status, errorCode(theirs)]).toEqual([missing.status, errorCode(missing)]);
    });

    it("lists only the caller's favorites and ignores a userId in the query string", async () => {
      await saveFavorite(alice);
      const res = await http
        .get(`/v1/favorites?userId=${aliceId}&ownerId=${aliceId}`)
        .set('Authorization', bob)
        .expect(200);
      expect(FavoritesListResponse.parse(res.body).favorites).toEqual([]);
    });

    it('ignores a client-supplied userId in the body: the owner is always the token user', async () => {
      const created = await http
        .post('/v1/favorites')
        .set('Authorization', bob)
        .send({ ...PLACE, userId: aliceId, ownerId: aliceId });
      expect(created.status).toBe(201);
      expect(await favorites.listByOwner(aliceId)).toEqual([]);
      expect(await favorites.listByOwner(bobId)).toHaveLength(1);
    });

    it('has no route that takes a user id in the path', async () => {
      await saveFavorite(alice);
      for (const path of [
        `/v1/users/${aliceId}/favorites`,
        `/v1/favorites/user/${aliceId}`,
        `/v1/users/${aliceId}/export`,
        `/v1/users/${aliceId}`,
      ]) {
        expect([path, (await http.get(path).set('Authorization', bob)).status]).toEqual([
          path,
          404,
        ]);
      }
    });

    it("user B cannot see, disconnect or hijack user A's connection", async () => {
      const { state, code } = await startFlow(alice);
      await callback(alice, { code, state }).expect(200);
      const list = ConnectionsListResponse.parse(
        (await http.get('/v1/connections').set('Authorization', bob).expect(200)).body,
      );
      expect(list.connections).toEqual([]);
      await http.delete('/v1/connections/mock').set('Authorization', bob).expect(204);
      expect(await connections.list(aliceId)).toHaveLength(1);
      expect(await connections.list(bobId)).toEqual([]);
    });

    it("GDPR export contains only the caller's data, whatever the query says", async () => {
      await saveFavorite(alice);
      await http
        .post('/v1/consent')
        .set('Authorization', alice)
        .send({ consentType: 'ANALYTICS', granted: true })
        .expect(201);
      const res = await http
        .get(`/v1/me/export?userId=${aliceId}`)
        .set('Authorization', bob)
        .expect(200);
      const data = DataExport.parse(res.body);
      expect(data.profile.id).toBe(bobId);
      expect(data.favorites).toEqual([]);
      expect(data.consentEvents).toEqual([]);
      expect(JSON.stringify(res.body)).not.toContain(EMAIL_A);
      expect(JSON.stringify(res.body)).not.toContain(ADDRESS);
    });

    it("user B deleting their account leaves user A's data intact", async () => {
      await saveFavorite(alice);
      await http.delete(`/v1/me?userId=${aliceId}`).set('Authorization', bob).expect(204);
      const data = DataExport.parse(
        (await http.get('/v1/me/export').set('Authorization', alice).expect(200)).body,
      );
      expect(data.profile.id).toBe(aliceId);
      expect(data.favorites).toHaveLength(1);
    });

    it('consent recorded by A is invisible to B, and a body userId cannot write to A', async () => {
      await http
        .post('/v1/consent')
        .set('Authorization', bob)
        .send({ consentType: 'ANALYTICS', granted: true, userId: aliceId })
        .expect(201);
      const mine = await http.get('/v1/consent').set('Authorization', alice).expect(200);
      expect(JSON.stringify(mine.body)).not.toContain('ANALYTICS');
    });
  });

  describe('rate limiting', () => {
    const badLogin = (
      provider: 'apple' | 'google' = 'google',
      headers: Record<string, string> = {},
    ) =>
      http
        .post(`/v1/auth/${provider}`)
        .set(headers)
        .send({ idToken: 'forged-token-forged-token-1234', nonce: NONCE });

    it('allows 20 attempts per minute by default and answers 429 on the 21st', async () => {
      for (let i = 0; i < 20; i++) expect((await badLogin()).status).toBe(401);
      const blocked = await badLogin();
      expect(blocked.status).toBe(429);
      expect(errorCode(blocked)).toBe('RATE_LIMITED');
    });

    it('shares one budget between the Apple and Google endpoints', async () => {
      for (let i = 0; i < 10; i++) await badLogin('apple');
      for (let i = 0; i < 10; i++) await badLogin('google');
      expect((await badLogin('apple')).status).toBe(429);
      expect((await badLogin('google')).status).toBe(429);
    });

    it('blocks before the social token is verified once the limit is hit', async () => {
      await app.close();
      await boot({ limiter: new FixedWindowRateLimiter({ maxRequests: 1, windowMs: 60_000 }) });
      const spy = vi.spyOn(verifier, 'verify');
      await badLogin();
      await badLogin();
      await badLogin();
      expect(spy).toHaveBeenCalledTimes(1);
    });

    it('counts malformed bodies against the limit too (the guard runs before validation)', async () => {
      await app.close();
      await boot({ limiter: new FixedWindowRateLimiter({ maxRequests: 2, windowMs: 60_000 }) });
      expect((await http.post('/v1/auth/google').send({})).status).toBe(400);
      expect((await http.post('/v1/auth/google').send({})).status).toBe(400);
      expect((await http.post('/v1/auth/google').send({})).status).toBe(429);
    });

    it('resets after the configured window', async () => {
      let now = 1_000_000;
      await app.close();
      await boot({
        limiter: new FixedWindowRateLimiter({ maxRequests: 2, windowMs: 60_000, now: () => now }),
      });
      await badLogin();
      await badLogin();
      expect((await badLogin()).status).toBe(429);
      now += 59_999;
      expect((await badLogin()).status).toBe(429);
      now += 1;
      expect((await badLogin()).status).toBe(401);
    });

    it('cannot be bypassed by spoofing X-Forwarded-For, X-Real-IP or Forwarded', async () => {
      await app.close();
      await boot({ limiter: new FixedWindowRateLimiter({ maxRequests: 2, windowMs: 60_000 }) });
      await badLogin('google', { 'X-Forwarded-For': '10.0.0.1' });
      await badLogin('google', { 'X-Forwarded-For': '10.0.0.2' });
      const spoofed = await badLogin('google', {
        'X-Forwarded-For': '10.0.0.3',
        'X-Real-IP': '10.0.0.4',
        Forwarded: 'for=10.0.0.5',
      });
      expect(spoofed.status).toBe(429);
    });

    it('a successful login still consumes budget (no free probing of valid tokens)', async () => {
      await app.close();
      await boot({ limiter: new FixedWindowRateLimiter({ maxRequests: 1, windowMs: 60_000 }) });
      await http
        .post('/v1/auth/google')
        .send({ idToken: 'valid-google-token-aaaaaaaa', nonce: NONCE });
      expect(
        (
          await http
            .post('/v1/auth/google')
            .send({ idToken: 'valid-google-token-aaaaaaaa', nonce: NONCE })
        ).status,
      ).toBe(429);
    });
  });

  describe('PKCE', () => {
    it("derives the challenge with S256 and never sends the verifier to the provider's authorize step", async () => {
      const { state, code } = await startFlow(alice);
      await callback(alice, { code, state }).expect(200);
      const [verifierUsed] = provider.verifiers;
      const [challenge] = provider.challenges;
      expect(verifierUsed).toBeDefined();
      expect(challenge).toBe(s256Challenge(verifierUsed ?? ''));
      expect(challenge).not.toBe(verifierUsed);
      expect(verifierUsed).toMatch(/^[A-Za-z0-9_-]{43,128}$/);
    });

    it('a fresh verifier and state per flow', async () => {
      const a = await startFlow(alice);
      const b = await startFlow(alice);
      expect(a.state).not.toBe(b.state);
      expect(provider.challenges[0]).not.toBe(provider.challenges[1]);
    });

    it('rejects a forged code and connects nothing', async () => {
      const { state } = await startFlow(alice);
      const res = await callback(alice, { code: 'forged-code-forged-code', state }).expect(400);
      expect(errorCode(res)).toBe('INVALID_GRANT');
      expect(await connections.list(aliceId)).toEqual([]);
    });

    it("rejects a real code paired with another flow's state (verifier mismatch)", async () => {
      const first = await startFlow(alice);
      const second = await startFlow(alice);
      expect(
        errorCode(await callback(alice, { code: second.code, state: first.state }).expect(400)),
      ).toBe('INVALID_GRANT');
      expect(await connections.list(aliceId)).toEqual([]);
    });

    it('the authorization code is single use', async () => {
      const first = await startFlow(alice);
      await callback(alice, first).expect(200);
      const second = await startFlow(alice);
      expect(
        errorCode(await callback(alice, { code: first.code, state: second.state }).expect(400)),
      ).toBe('INVALID_GRANT');
    });

    it('a failed attempt burns the state, so a code cannot be brute-forced against it', async () => {
      const { state, code } = await startFlow(alice);
      await callback(alice, { code: 'guess-1', state }).expect(400);
      expect(errorCode(await callback(alice, { code, state }).expect(400))).toBe('INVALID_STATE');
      expect(await connections.list(aliceId)).toEqual([]);
    });

    describe('provider exchange', () => {
      const challengeOf = (verifier: string) => s256Challenge(verifier);
      const issue = (p: MockOAuthProvider, verifier: string, redirect = REDIRECT) => {
        const url = new URL(
          p.authorize({ state: 's', codeChallenge: challengeOf(verifier), redirectUri: redirect })
            .authorizeUrl,
        );
        return url.searchParams.get('code') ?? '';
      };

      it('accepts the right verifier', async () => {
        const p = new MockOAuthProvider();
        const verifier = 'v'.repeat(43);
        await expect(
          p.exchange({ code: issue(p, verifier), codeVerifier: verifier }),
        ).resolves.toBe(true);
      });

      it('rejects a wrong verifier', async () => {
        const p = new MockOAuthProvider();
        await expect(
          p.exchange({ code: issue(p, 'v'.repeat(43)), codeVerifier: 'w'.repeat(43) }),
        ).resolves.toBe(false);
      });

      it('rejects the plain method: presenting the challenge itself as the verifier fails', async () => {
        const p = new MockOAuthProvider();
        const verifier = 'v'.repeat(43);
        await expect(
          p.exchange({ code: issue(p, verifier), codeVerifier: challengeOf(verifier) }),
        ).resolves.toBe(false);
      });

      it('rejects an empty verifier', async () => {
        const p = new MockOAuthProvider();
        await expect(
          p.exchange({ code: issue(p, 'v'.repeat(43)), codeVerifier: '' }),
        ).resolves.toBe(false);
      });

      it('burns the code even after a failed exchange', async () => {
        const p = new MockOAuthProvider();
        const verifier = 'v'.repeat(43);
        const code = issue(p, verifier);
        await p.exchange({ code, codeVerifier: 'w'.repeat(43) });
        await expect(p.exchange({ code, codeVerifier: verifier })).resolves.toBe(false);
      });
    });
  });

  describe('state (CSRF)', () => {
    it.each([
      {},
      { code: 'c' },
      { state: 's' },
      { code: '', state: '' },
      { code: 1, state: 2 },
      { code: 'c', state: 's'.repeat(513) },
    ])('rejects an invalid callback body %j with 400', async (body) => {
      await callback(alice, body).expect(400);
    });

    it('rejects an unknown state', async () => {
      const { code } = await startFlow(alice);
      expect(
        errorCode(await callback(alice, { code, state: 'attacker-chosen-state' }).expect(400)),
      ).toBe('INVALID_STATE');
    });

    it('a state is single use', async () => {
      const flow = await startFlow(alice);
      await callback(alice, flow).expect(200);
      expect(errorCode(await callback(alice, flow).expect(400))).toBe('INVALID_STATE');
    });

    it('rejects an expired state (10 minute TTL)', async () => {
      vi.useFakeTimers({ toFake: ['Date'] });
      const longLived =
        'Bearer ' + (await new AccessTokenService(SECRET, 86_400).issue(aliceId)).accessToken;
      const flow = await startFlow(longLived);
      vi.setSystemTime(Date.now() + 10 * 60 * 1000 + 1000);
      expect(errorCode(await callback(longLived, flow).expect(400))).toBe('INVALID_STATE');
    });

    it('rejects a state started by another user (login CSRF)', async () => {
      const flow = await startFlow(alice);
      expect(errorCode(await callback(bob, flow).expect(400))).toBe('INVALID_STATE');
      expect(await connections.list(bobId)).toEqual([]);
    });

    it('rejects a state replayed against a different provider', async () => {
      const flow = await startFlow(alice);
      expect((await callback(alice, flow, 'uber')).status).toBe(409);
      expect(await connections.list(aliceId)).toEqual([]);
    });

    it('requires authentication: an unauthenticated callback with a valid state is 401', async () => {
      const flow = await startFlow(alice);
      await http.post('/v1/connections/mock/callback').send(flow).expect(401);
    });
  });

  describe('real ride providers stay disabled', () => {
    it.each(['uber', 'bolt', 'freenow'])(
      '%s: authorize and callback are 409 PROVIDER_NOT_AVAILABLE and nothing connects',
      async (name) => {
        const auth = await http
          .post(`/v1/connections/${name}/authorize`)
          .set('Authorization', alice)
          .send({ redirectUri: REDIRECT });
        expect([auth.status, errorCode(auth)]).toEqual([409, 'PROVIDER_NOT_AVAILABLE']);
        const cb = await callback(alice, { code: 'c', state: 's' }, name);
        expect([cb.status, errorCode(cb)]).toEqual([409, 'PROVIDER_NOT_AVAILABLE']);
        expect(await connections.list(aliceId)).toEqual([]);
      },
    );

    it('does not match providers case-insensitively or by lookalike name', async () => {
      for (const name of ['UBER', 'Uber', 'uber%20', 'uber.com', 'lyft']) {
        const res = await http
          .post(`/v1/connections/${name}/authorize`)
          .set('Authorization', alice)
          .send({ redirectUri: REDIRECT });
        expect([name, res.status]).toEqual([name, 404]);
      }
    });

    it('the mock provider is unavailable in production even with the flag set', async () => {
      await app.close();
      favorites = new InMemoryFavoritesRepository();
      const builder = Test.createTestingModule({
        imports: [AppModule.register({ ...ENV, NODE_ENV: 'production' })],
      })
        .overrideProvider(CONNECTIONS_REPOSITORY)
        .useValue(connections)
        .overrideProvider(USER_REPOSITORY)
        .useValue(new GdprBackedUsers(gdpr));
      app = configureApp((await builder.compile()).createNestApplication());
      await app.init();
      const res = await request(app.getHttpServer())
        .post('/v1/connections/mock/authorize')
        .set('Authorization', alice)
        .send({ redirectUri: REDIRECT });
      expect(res.status).toBe(409);
    });
  });

  describe('log and error leakage', () => {
    let captured = '';
    const secrets = (): string[] => [
      SECRET,
      alice,
      bob,
      alice.replace('Bearer ', ''),
      EMAIL_A,
      EMAIL_B,
      ADDRESS,
      '52.5219',
      '13.4132',
      ...provider.verifiers,
    ];

    beforeEach(async () => {
      captured = '';
      const sink = (chunk: unknown): boolean => {
        captured += String(chunk);
        return true;
      };
      vi.spyOn(process.stdout, 'write').mockImplementation(sink as never);
      vi.spyOn(process.stderr, 'write').mockImplementation(sink as never);
      await app.close();
      await boot();
    });

    it('proves the capture works: the redactor masks a deliberately unsafe message', () => {
      new Logger('Canary').log(`email ${EMAIL_A} Bearer abc.def.ghi lat: 52.5219 token=hunter2`);
      expect(captured).toContain('[REDACTED]');
      for (const leak of [EMAIL_A, 'abc.def.ghi', '52.5219', 'hunter2'])
        expect(captured).not.toContain(leak);
    });

    it('a full connection flow, favorites, consent, export and delete log no secrets, ids, PII or PKCE material', async () => {
      const flow = await startFlow(alice);
      await callback(alice, flow).expect(200);
      await callback(alice, { code: 'forged-code-forged-code', state: flow.state });
      await saveFavorite(alice);
      await http
        .post('/v1/consent')
        .set('Authorization', alice)
        .send({ consentType: 'ANALYTICS', granted: true });
      await http.get('/v1/me/export').set('Authorization', alice);
      await http.delete('/v1/me').set('Authorization', alice);
      await http.get('/v1/favorites').set('Authorization', alice);
      for (const leak of [...secrets(), flow.state, flow.code])
        expect(captured).not.toContain(leak);
    });

    it('failed and rate-limited logins log neither the id token nor the email', async () => {
      await http
        .post('/v1/auth/google')
        .send({ idToken: 'valid-google-token-aaaaaaaa', nonce: NONCE });
      await http
        .post('/v1/auth/google')
        .send({ idToken: 'forged-token-forged-token-1234', nonce: NONCE });
      for (const leak of [
        'valid-google-token-aaaaaaaa',
        'forged-token-forged-token-1234',
        EMAIL_A,
        'g-1',
      ])
        expect(captured).not.toContain(leak);
    });

    it('an unexpected 500 returns a generic envelope and logs only the error name, not its message', async () => {
      vi.spyOn(favorites, 'listByOwner').mockRejectedValue(
        new Error(`db exploded for ${EMAIL_A} at ${ADDRESS} 52.5219, 13.4132 token=hunter2`),
      );
      const res = await http.get('/v1/favorites').set('Authorization', alice).expect(500);
      expect(ErrorEnvelope.parse(res.body).error).toEqual({
        code: 'INTERNAL_ERROR',
        message: 'Internal server error',
      });
      expect(captured).toContain('Unhandled error');
      for (const leak of [EMAIL_A, ADDRESS, '52.5219', 'hunter2', 'db exploded']) {
        expect(captured).not.toContain(leak);
        expect(JSON.stringify(res.body)).not.toContain(leak);
      }
    });

    it('error envelopes for rejected requests never echo the offered credentials', async () => {
      const flow = await startFlow(alice);
      const res = await callback(bob, flow).expect(400);
      for (const leak of [flow.state, flow.code, bob, ...provider.verifiers])
        expect(JSON.stringify(res.body)).not.toContain(leak);
    });
  });
});
