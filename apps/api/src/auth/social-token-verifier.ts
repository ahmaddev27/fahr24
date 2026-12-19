import type { AuthProviderId } from '@fahr24/contracts';

/** What a verified provider token proves. `email` is set only when the provider marks it verified. */
export interface VerifiedIdentity {
  readonly provider: AuthProviderId;
  readonly subject: string;
  readonly email?: string;
}

/** Thrown for any token that fails signature, issuer, audience, expiry or nonce checks (missing, wrong or reused). Carries no token data. */
export class InvalidSocialTokenError extends Error {
  constructor() {
    super('Invalid social identity token');
    this.name = 'InvalidSocialTokenError';
  }
}

/**
 * Port: verifies a provider identity token bound to the app's raw single-use nonce.
 * Real adapter uses public JWKS; tests use an in-memory fake.
 */
export interface SocialTokenVerifier {
  verify(provider: AuthProviderId, idToken: string, nonce: string): Promise<VerifiedIdentity>;
}
