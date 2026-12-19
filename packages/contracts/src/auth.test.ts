import { describe, expect, it } from 'vitest';
import { AuthProviderId, AuthTokenResponse, MeResponse, SocialLoginRequest } from './auth';

describe('auth contracts', () => {
  it('accepts only apple and google providers', () => {
    expect(AuthProviderId.safeParse('apple').success).toBe(true);
    expect(AuthProviderId.safeParse('google').success).toBe(true);
    expect(AuthProviderId.safeParse('password').success).toBe(false);
  });

  it('rejects an empty or oversized id token', () => {
    const nonce = 'a'.repeat(64);
    expect(SocialLoginRequest.safeParse({ idToken: '', nonce }).success).toBe(false);
    expect(SocialLoginRequest.safeParse({ idToken: 'a'.repeat(9000), nonce }).success).toBe(false);
    expect(SocialLoginRequest.safeParse({ idToken: 'a'.repeat(40), nonce }).success).toBe(true);
  });

  it('requires a well-formed nonce (F-05)', () => {
    const idToken = 'a'.repeat(40);
    expect(SocialLoginRequest.safeParse({ idToken }).success).toBe(false);
    for (const nonce of ['', 'a'.repeat(31), 'a'.repeat(129), 'a'.repeat(31) + '!', 5]) {
      expect(SocialLoginRequest.safeParse({ idToken, nonce }).success).toBe(false);
    }
    expect(SocialLoginRequest.safeParse({ idToken, nonce: 'Ab0_-'.repeat(7) }).success).toBe(true);
  });

  it('MeResponse is guest or authenticated with a user id', () => {
    expect(MeResponse.parse({ kind: 'guest' })).toEqual({ kind: 'guest' });
    expect(MeResponse.parse({ kind: 'authenticated', userId: 'u1' })).toEqual({
      kind: 'authenticated',
      userId: 'u1',
    });
    expect(MeResponse.safeParse({ kind: 'authenticated' }).success).toBe(false);
  });

  it('AuthTokenResponse requires a Bearer type and ISO expiry', () => {
    const ok = {
      accessToken: 't',
      tokenType: 'Bearer',
      expiresInSeconds: 60,
      expiresAt: '2026-12-16T10:00:00.000Z',
    };
    expect(AuthTokenResponse.safeParse(ok).success).toBe(true);
    expect(AuthTokenResponse.safeParse({ ...ok, tokenType: 'Basic' }).success).toBe(false);
    expect(AuthTokenResponse.safeParse({ ...ok, expiresAt: 'tomorrow' }).success).toBe(false);
  });
});
