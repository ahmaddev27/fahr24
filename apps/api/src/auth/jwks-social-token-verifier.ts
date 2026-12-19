import { timingSafeEqual } from 'node:crypto';
import { createRemoteJWKSet, jwtVerify, type JWTPayload, type JWTVerifyGetKey } from 'jose';
import type { AuthProviderId } from '@fahr24/contracts';
import { hashNonce, NONCE_MAX_TTL_MS, type SocialNonceStore } from './social-nonce.store';
import {
  InvalidSocialTokenError,
  type SocialTokenVerifier,
  type VerifiedIdentity,
} from './social-token-verifier';

/** Public, documented key sets of the identity providers. */
const JWKS_URLS: Record<AuthProviderId, string> = {
  apple: 'https://appleid.apple.com/auth/keys',
  google: 'https://www.googleapis.com/oauth2/v3/certs',
};

const ISSUERS: Record<AuthProviderId, string[]> = {
  apple: ['https://appleid.apple.com'],
  google: ['https://accounts.google.com', 'accounts.google.com'],
};

export type ClientIds = Record<AuthProviderId, readonly string[]>;
export type KeyResolvers = Record<AuthProviderId, JWTVerifyGetKey>;

function remoteKeyResolvers(): KeyResolvers {
  const remote = (url: string) => createRemoteJWKSet(new URL(url), { timeoutDuration: 5000 });
  return { apple: remote(JWKS_URLS.apple), google: remote(JWKS_URLS.google) };
}

function verifiedEmail(payload: JWTPayload): string | undefined {
  const verified = payload.email_verified === true || payload.email_verified === 'true';
  return verified && typeof payload.email === 'string' && payload.email ? payload.email : undefined;
}

function sameText(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

/**
 * Validates signature (provider JWKS), iss, aud, exp and the nonce (F-05). The app gives both providers
 * SHA-256(rawNonce) as hex and sends rawNonce to the API, so a captured token alone cannot be replayed:
 * its nonce claim is only the hash. Each nonce is accepted once, after every other check has passed.
 * Key resolvers are injectable so tests stay offline.
 */
export class JwksSocialTokenVerifier implements SocialTokenVerifier {
  constructor(
    private readonly clientIds: ClientIds,
    private readonly nonces: SocialNonceStore,
    private readonly keys: KeyResolvers = remoteKeyResolvers(),
  ) {}

  async verify(
    provider: AuthProviderId,
    idToken: string,
    nonce: string,
  ): Promise<VerifiedIdentity> {
    const audience = [...this.clientIds[provider]];
    if (audience.length === 0) throw new InvalidSocialTokenError();
    const payload = await this.verifyToken(provider, idToken, audience);
    const identity = this.toIdentity(provider, payload);
    // Outside the token try/catch: a store outage must surface as a 5xx, not as a bad token.
    await this.consumeNonce(payload, nonce);
    return identity;
  }

  private async verifyToken(
    provider: AuthProviderId,
    idToken: string,
    audience: string[],
  ): Promise<JWTPayload> {
    try {
      const { payload } = await jwtVerify(idToken, this.keys[provider], {
        issuer: ISSUERS[provider],
        audience,
        algorithms: ['RS256'],
      });
      return payload;
    } catch {
      throw new InvalidSocialTokenError();
    }
  }

  private async consumeNonce(payload: JWTPayload, nonce: string): Promise<void> {
    const expected = hashNonce(nonce);
    if (typeof payload.nonce !== 'string' || !sameText(payload.nonce, expected)) {
      throw new InvalidSocialTokenError();
    }
    const tokenExpiry = (payload.exp ?? 0) * 1000;
    const expiresAt = new Date(Math.min(tokenExpiry, Date.now() + NONCE_MAX_TTL_MS));
    if (!(await this.nonces.consume(expected, expiresAt))) throw new InvalidSocialTokenError();
  }

  private toIdentity(provider: AuthProviderId, payload: JWTPayload): VerifiedIdentity {
    if (typeof payload.sub !== 'string' || payload.sub === '') throw new InvalidSocialTokenError();
    const email = verifiedEmail(payload);
    return { provider, subject: payload.sub, ...(email ? { email } : {}) };
  }
}
