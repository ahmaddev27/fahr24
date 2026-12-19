import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import { AuthTokenResponse, ErrorEnvelope, MeResponse } from '@fahr24/contracts';
import { generateKeyPair, SignJWT } from 'jose';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { configureApp } from '../src/app.factory';
import { AppModule } from '../src/app.module';
import { AccessTokenService } from '../src/auth/access-token.service';
import {
  AUTH_GATEWAY,
  AUTH_RATE_LIMITER,
  SOCIAL_TOKEN_VERIFIER,
  USER_REPOSITORY,
} from '../src/auth/auth.tokens';
import { FakeSocialTokenVerifier } from '../src/auth/fake-social-token-verifier';
import { GuestAuthGateway } from '../src/auth/guest-auth.gateway';
import { InMemoryUserRepository } from '../src/auth/in-memory-user.repository';
import { JwksSocialTokenVerifier } from '../src/auth/jwks-social-token-verifier';
import { JwtAuthGateway } from '../src/auth/jwt-auth.gateway';
import { InMemorySocialNonceStore } from '../src/auth/in-memory-social-nonce.store';
import { hashNonce } from '../src/auth/social-nonce.store';
import { InvalidSocialTokenError } from '../src/auth/social-token-verifier';
import { validateEnv } from '../src/config/env';
import { FixedWindowRateLimiter } from '../src/places/rate-limiter';

type SigningKey = Awaited<ReturnType<typeof generateKeyPair>>['privateKey'];
const SECRET = 'test-secret-test-secret-test-secret-0123456789';
const NONCE = 'n'.repeat(40);
const APPLE_TOKEN = 'apple-identity-token-aaaaaaaa';
const GOOGLE_TOKEN = 'google-identity-token-bbbbbbb';
const EMAIL = 'rider.private@example.com';
const authEnv = {
  NODE_ENV: 'test',
  AUTH_JWT_SECRET: SECRET,
  APPLE_CLIENT_IDS: 'com.fahr24.app',
  GOOGLE_CLIENT_IDS: 'g-client-1, g-client-2',
};

describe('own auth endpoints', () => {
  let app: INestApplication;
  const users = new InMemoryUserRepository();
  const verifier = new FakeSocialTokenVerifier()
    .accept('apple', APPLE_TOKEN, NONCE, { subject: 'apple-sub-1' })
    .accept('google', GOOGLE_TOKEN, NONCE, { subject: 'google-sub-1', email: EMAIL });

  async function boot(env: Record<string, string> = authEnv, limiter?: FixedWindowRateLimiter) {
    const builder = Test.createTestingModule({ imports: [AppModule.register(env)] })
      .overrideProvider(SOCIAL_TOKEN_VERIFIER)
      .useValue(verifier)
      .overrideProvider(USER_REPOSITORY)
      .useValue(users);
    if (limiter) builder.overrideProvider(AUTH_RATE_LIMITER).useValue(limiter);
    app = configureApp((await builder.compile()).createNestApplication());
    await app.init();
    return request(app.getHttpServer());
  }

  afterEach(() => app.close());

  it('apple: valid token upserts a user and returns our JWT usable on /v1/me', async () => {
    const http = await boot();
    const res = await http
      .post('/v1/auth/apple')
      .send({ idToken: APPLE_TOKEN, nonce: NONCE })
      .expect(200);
    const body = AuthTokenResponse.parse(res.body);
    const me = await http
      .get('/v1/me')
      .set('Authorization', 'Bearer ' + body.accessToken)
      .expect(200);
    const principal = MeResponse.parse(me.body);
    expect(principal.kind).toBe('authenticated');
    expect(principal.kind === 'authenticated' && principal.userId).toBeTruthy();
  });

  it('google: second login with same subject reuses the user', async () => {
    const http = await boot();
    const before = users.size;
    const first = await http
      .post('/v1/auth/google')
      .send({ idToken: GOOGLE_TOKEN, nonce: NONCE })
      .expect(200);
    const second = await http
      .post('/v1/auth/google')
      .send({ idToken: GOOGLE_TOKEN, nonce: NONCE })
      .expect(200);
    expect(users.size).toBe(before + 1);
    const ids = await Promise.all(
      [first, second].map(async (r) => {
        const me = await http
          .get('/v1/me')
          .set('Authorization', 'Bearer ' + AuthTokenResponse.parse(r.body).accessToken);
        return MeResponse.parse(me.body);
      }),
    );
    expect(ids[0]).toEqual(ids[1]);
  });

  it('invalid social token: 401 and no user created', async () => {
    const http = await boot();
    const before = users.size;
    const res = await http
      .post('/v1/auth/google')
      .send({ idToken: 'forged-token-forged-token-1234', nonce: NONCE })
      .expect(401);
    expect(ErrorEnvelope.parse(res.body).error.code).toBe('INVALID_TOKEN');
    expect(users.size).toBe(before);
  });

  it('a wrong nonce is 401 INVALID_TOKEN and a missing nonce is a 400 validation error', async () => {
    const http = await boot();
    const wrong = await http
      .post('/v1/auth/apple')
      .send({ idToken: APPLE_TOKEN, nonce: 'w'.repeat(40) })
      .expect(401);
    expect(ErrorEnvelope.parse(wrong.body).error.code).toBe('INVALID_TOKEN');
    await http.post('/v1/auth/apple').send({ idToken: APPLE_TOKEN }).expect(400);
  });

  it('a token valid for one provider is rejected for the other', async () => {
    const http = await boot();
    await http.post('/v1/auth/google').send({ idToken: APPLE_TOKEN, nonce: NONCE }).expect(401);
  });

  it('rejects a malformed body with 400', async () => {
    const http = await boot();
    await http.post('/v1/auth/apple').send({}).expect(400);
  });

  it('GET /v1/me without a token is guest', async () => {
    const http = await boot();
    const res = await http.get('/v1/me').expect(200);
    expect(MeResponse.parse(res.body)).toEqual({ kind: 'guest' });
  });

  it('GET /v1/me with a token signed by another secret is guest', async () => {
    const http = await boot();
    const forged = await new AccessTokenService(
      'another-secret-another-secret-another-0',
      600,
    ).issue('victim');
    const res = await http
      .get('/v1/me')
      .set('Authorization', 'Bearer ' + forged.accessToken)
      .expect(200);
    expect(MeResponse.parse(res.body)).toEqual({ kind: 'guest' });
  });

  it('GET /v1/me with an expired Fahr24 token is guest', async () => {
    const http = await boot();
    const past = new AccessTokenService(SECRET, 60, () => new Date(Date.now() - 3600_000));
    const expired = await past.issue('u-1');
    const res = await http
      .get('/v1/me')
      .set('Authorization', 'Bearer ' + expired.accessToken)
      .expect(200);
    expect(MeResponse.parse(res.body)).toEqual({ kind: 'guest' });
  });

  it('GET /v1/me with garbage in the header is guest', async () => {
    const http = await boot();
    const res = await http.get('/v1/me').set('Authorization', 'Bearer not.a.jwt').expect(200);
    expect(MeResponse.parse(res.body)).toEqual({ kind: 'guest' });
  });

  it('is disabled (503) when no client ids are configured for the provider', async () => {
    const http = await boot({ NODE_ENV: 'test', AUTH_JWT_SECRET: SECRET, GOOGLE_CLIENT_IDS: 'g1' });
    const res = await http
      .post('/v1/auth/apple')
      .send({ idToken: APPLE_TOKEN, nonce: NONCE })
      .expect(503);
    expect(ErrorEnvelope.parse(res.body).error.code).toBe('AUTH_DISABLED');
  });

  it('is disabled (503) without AUTH_JWT_SECRET and /v1/me stays guest', async () => {
    const http = await boot({ NODE_ENV: 'test', APPLE_CLIENT_IDS: 'com.fahr24.app' });
    await http.post('/v1/auth/apple').send({ idToken: APPLE_TOKEN, nonce: NONCE }).expect(503);
    expect(MeResponse.parse((await http.get('/v1/me').expect(200)).body)).toEqual({
      kind: 'guest',
    });
  });

  it('rate limits the auth endpoints', async () => {
    const http = await boot(
      authEnv,
      new FixedWindowRateLimiter({ maxRequests: 2, windowMs: 60_000 }),
    );
    await http.post('/v1/auth/apple').send({ idToken: APPLE_TOKEN, nonce: NONCE }).expect(200);
    await http.post('/v1/auth/apple').send({ idToken: APPLE_TOKEN, nonce: NONCE }).expect(200);
    const res = await http
      .post('/v1/auth/apple')
      .send({ idToken: APPLE_TOKEN, nonce: NONCE })
      .expect(429);
    expect(ErrorEnvelope.parse(res.body).error.code).toBe('RATE_LIMITED');
  });

  it('a verifier infrastructure failure is a generic 500, not 401 INVALID_TOKEN', async () => {
    vi.spyOn(verifier, 'verify').mockRejectedValueOnce(new Error('db down'));
    const http = await boot();
    const res = await http
      .post('/v1/auth/apple')
      .send({ idToken: APPLE_TOKEN, nonce: NONCE })
      .expect(500);
    expect(ErrorEnvelope.parse(res.body).error.code).not.toBe('INVALID_TOKEN');
  });

  it('never logs tokens, the secret or the email', async () => {
    const out: string[] = [];
    const spies = [process.stdout, process.stderr].map((s) =>
      vi.spyOn(s, 'write').mockImplementation((chunk: unknown) => (out.push(String(chunk)), true)),
    );
    const http = await boot();
    const ok = await http
      .post('/v1/auth/google')
      .send({ idToken: GOOGLE_TOKEN, nonce: NONCE })
      .expect(200);
    await http
      .post('/v1/auth/apple')
      .send({ idToken: 'forged-token-forged-token-1234', nonce: NONCE })
      .expect(401);
    spies.forEach((s) => s.mockRestore());
    const logged = out.join('\n');
    expect(logged).toContain('login_succeeded');
    for (const secret of [
      SECRET,
      GOOGLE_TOKEN,
      APPLE_TOKEN,
      EMAIL,
      'google-sub-1',
      AuthTokenResponse.parse(ok.body).accessToken,
    ]) {
      expect(logged).not.toContain(secret);
    }
  });
});

describe('AUTH_GATEWAY binding', () => {
  async function gatewayFor(env: Record<string, string>) {
    const mod = await Test.createTestingModule({ imports: [AppModule.register(env)] }).compile();
    return mod.get(AUTH_GATEWAY);
  }

  it('is JwtAuthGateway when AUTH_JWT_SECRET is set', async () => {
    expect(await gatewayFor(authEnv)).toBeInstanceOf(JwtAuthGateway);
  });

  it('stays GuestAuthGateway when AUTH_JWT_SECRET is unset or empty', async () => {
    expect(await gatewayFor({ NODE_ENV: 'test' })).toBeInstanceOf(GuestAuthGateway);
    expect(await gatewayFor({ NODE_ENV: 'test', AUTH_JWT_SECRET: '' })).toBeInstanceOf(
      GuestAuthGateway,
    );
  });
});

describe('auth env', () => {
  it('rejects a short secret without echoing its value', () => {
    expect(() => validateEnv({ NODE_ENV: 'test', AUTH_JWT_SECRET: 'short-secret' })).toThrow(
      /AUTH_JWT_SECRET/,
    );
    try {
      validateEnv({ NODE_ENV: 'test', AUTH_JWT_SECRET: 'short-secret' });
    } catch (e) {
      expect(String(e)).not.toContain('short-secret');
    }
  });

  it('defaults the TTL, parses csv client ids and bounds the TTL', () => {
    const env = validateEnv({
      NODE_ENV: 'test',
      GOOGLE_CLIENT_IDS: ' a , b ,',
      AUTH_JWT_TTL_SECONDS: '',
    });
    expect(env.AUTH_JWT_TTL_SECONDS).toBe(3600);
    expect(env.GOOGLE_CLIENT_IDS).toEqual(['a', 'b']);
    expect(env.APPLE_CLIENT_IDS).toEqual([]);
    expect(() => validateEnv({ NODE_ENV: 'test', AUTH_JWT_TTL_SECONDS: '5' })).toThrow();
  });
});

describe('JwksSocialTokenVerifier (offline, injected keys)', () => {
  const APPLE = { iss: 'https://appleid.apple.com', aud: 'com.fahr24.app' };
  const GOOGLE = { iss: 'https://accounts.google.com', aud: 'g1' };

  async function setup() {
    const { publicKey, privateKey } = await generateKeyPair('RS256');
    const keys = { apple: async () => publicKey, google: async () => publicKey };
    const nonces = new InMemorySocialNonceStore();
    const verifier = new JwksSocialTokenVerifier(
      { apple: ['com.fahr24.app'], google: ['g1'] },
      nonces,
      keys,
    );
    const sign = (
      claims: Record<string, unknown>,
      o: { iss: string; aud: string; exp?: string; key?: SigningKey },
    ) =>
      new SignJWT(claims)
        .setProtectedHeader({ alg: 'RS256' })
        .setIssuer(o.iss)
        .setAudience(o.aud)
        .setSubject('sub-1')
        .setIssuedAt()
        .setExpirationTime(o.exp ?? '5m')
        .sign(o.key ?? privateKey);
    /** Token as a provider returns it: the nonce claim is what the app passed, SHA-256(raw) hex. */
    const bound = (claims: Record<string, unknown>, o: Parameters<typeof sign>[1], raw = NONCE) =>
      sign({ nonce: hashNonce(raw), ...claims }, o);
    return { verifier, sign, bound, nonces };
  }

  it('accepts a valid Apple token and a verified email only', async () => {
    const { verifier, bound } = await setup();
    const token = await bound({ email: EMAIL, email_verified: 'true' }, APPLE);
    expect(await verifier.verify('apple', token, NONCE)).toEqual({
      provider: 'apple',
      subject: 'sub-1',
      email: EMAIL,
    });
    const unverified = await bound({ email: EMAIL }, APPLE, 'o'.repeat(40));
    expect((await verifier.verify('apple', unverified, 'o'.repeat(40))).email).toBeUndefined();
  });

  it('accepts both Google issuer spellings', async () => {
    const { verifier, bound } = await setup();
    for (const [i, iss] of ['https://accounts.google.com', 'accounts.google.com'].entries()) {
      const raw = String(i).repeat(40);
      const token = await bound({}, { iss, aud: 'g1' }, raw);
      expect((await verifier.verify('google', token, raw)).subject).toBe('sub-1');
    }
  });

  it.each([
    ['wrong audience', { iss: 'https://appleid.apple.com', aud: 'other-app' }],
    ['wrong issuer', { iss: 'https://evil.example', aud: 'com.fahr24.app' }],
    ['expired', { iss: 'https://appleid.apple.com', aud: 'com.fahr24.app', exp: '-1m' }],
  ])('rejects %s', async (_name, opts) => {
    const { verifier, bound } = await setup();
    await expect(verifier.verify('apple', await bound({}, opts), NONCE)).rejects.toBeInstanceOf(
      InvalidSocialTokenError,
    );
  });

  it('rejects a token signed by a different key and a google token presented as apple', async () => {
    const { verifier, bound } = await setup();
    const other = await generateKeyPair('RS256');
    const forged = await bound({}, { ...APPLE, key: other.privateKey });
    await expect(verifier.verify('apple', forged, NONCE)).rejects.toBeInstanceOf(
      InvalidSocialTokenError,
    );
    const google = await bound({}, GOOGLE);
    await expect(verifier.verify('apple', google, NONCE)).rejects.toBeInstanceOf(
      InvalidSocialTokenError,
    );
  });

  it('rejects garbage and any provider with no client ids', async () => {
    const { verifier } = await setup();
    await expect(verifier.verify('apple', 'not-a-jwt', NONCE)).rejects.toBeInstanceOf(
      InvalidSocialTokenError,
    );
    const empty = new JwksSocialTokenVerifier(
      { apple: [], google: [] },
      new InMemorySocialNonceStore(),
      {
        apple: async () => (await generateKeyPair('RS256')).publicKey,
        google: async () => (await generateKeyPair('RS256')).publicKey,
      },
    );
    await expect(empty.verify('apple', 'x', NONCE)).rejects.toBeInstanceOf(InvalidSocialTokenError);
  });

  describe.each([
    ['apple', APPLE],
    ['google', GOOGLE],
  ] as const)('nonce binding (%s, F-05)', (provider, issuer) => {
    it('rejects a token without a nonce claim', async () => {
      const { verifier, sign } = await setup();
      const token = await sign({}, issuer);
      await expect(verifier.verify(provider, token, NONCE)).rejects.toBeInstanceOf(
        InvalidSocialTokenError,
      );
    });

    it('rejects a wrong nonce and a raw (unhashed) nonce claim', async () => {
      const { verifier, bound, sign } = await setup();
      const token = await bound({}, issuer);
      await expect(verifier.verify(provider, token, 'x'.repeat(40))).rejects.toBeInstanceOf(
        InvalidSocialTokenError,
      );
      const unhashed = await sign({ nonce: NONCE }, issuer);
      await expect(verifier.verify(provider, unhashed, NONCE)).rejects.toBeInstanceOf(
        InvalidSocialTokenError,
      );
    });

    it('rejects a second use of the same token and nonce', async () => {
      const { verifier, bound } = await setup();
      const token = await bound({}, issuer);
      await verifier.verify(provider, token, NONCE);
      await expect(verifier.verify(provider, token, NONCE)).rejects.toBeInstanceOf(
        InvalidSocialTokenError,
      );
    });

    it('does not burn the nonce when another check fails', async () => {
      const { verifier, bound } = await setup();
      const bad = await bound({}, { ...issuer, aud: 'other-app' });
      await expect(verifier.verify(provider, bad, NONCE)).rejects.toBeInstanceOf(
        InvalidSocialTokenError,
      );
      await expect(
        verifier.verify(provider, await bound({}, issuer), NONCE),
      ).resolves.toMatchObject({ provider });
    });
  });

  it('lets a nonce store outage propagate instead of mapping it to an invalid token', async () => {
    const { publicKey, privateKey } = await generateKeyPair('RS256');
    const outage = new Error('connection refused');
    const failingStore = {
      consume: async (): Promise<boolean> => {
        throw outage;
      },
    };
    const verifier = new JwksSocialTokenVerifier(
      { apple: ['com.fahr24.app'], google: ['g1'] },
      failingStore,
      { apple: async () => publicKey, google: async () => publicKey },
    );
    const token = await new SignJWT({ nonce: hashNonce(NONCE) })
      .setProtectedHeader({ alg: 'RS256' })
      .setIssuer(APPLE.iss)
      .setAudience(APPLE.aud)
      .setSubject('sub-1')
      .setExpirationTime('5m')
      .sign(privateKey);
    await expect(verifier.verify('apple', token, NONCE)).rejects.toBe(outage);
  });

  it('keeps a consumed nonce no longer than the token lives', async () => {
    const { verifier, bound, nonces } = await setup();
    await verifier.verify('apple', await bound({}, APPLE), NONCE);
    expect(nonces.size).toBe(1);
  });
});
