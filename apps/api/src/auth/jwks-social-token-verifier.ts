import { createRemoteJWKSet, jwtVerify, type JWTPayload, type JWTVerifyGetKey } from 'jose';
import type { AuthProviderId } from '@fahr24/contracts';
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

/** Validates signature (provider JWKS), iss, aud and exp. Key resolvers are injectable so tests stay offline. */
export class JwksSocialTokenVerifier implements SocialTokenVerifier {
  constructor(
    private readonly clientIds: ClientIds,
    private readonly keys: KeyResolvers = remoteKeyResolvers(),
  ) {}

  async verify(provider: AuthProviderId, idToken: string): Promise<VerifiedIdentity> {
    const audience = [...this.clientIds[provider]];
    if (audience.length === 0) throw new InvalidSocialTokenError();
    try {
      const { payload } = await jwtVerify(idToken, this.keys[provider], {
        issuer: ISSUERS[provider],
        audience,
        algorithms: ['RS256'],
      });
      return this.toIdentity(provider, payload);
    } catch {
      throw new InvalidSocialTokenError();
    }
  }

  private toIdentity(provider: AuthProviderId, payload: JWTPayload): VerifiedIdentity {
    if (typeof payload.sub !== 'string' || payload.sub === '') throw new InvalidSocialTokenError();
    const email = verifiedEmail(payload);
    return { provider, subject: payload.sub, ...(email ? { email } : {}) };
  }
}
