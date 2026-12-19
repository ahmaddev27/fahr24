import type { AuthProviderId } from '@fahr24/contracts';
import {
  InvalidSocialTokenError,
  type SocialTokenVerifier,
  type VerifiedIdentity,
} from './social-token-verifier';

/** In-memory verifier for tests: only pre-registered token and nonce pairs are valid (single use is covered by the JWKS verifier tests). Never touches the network. */
export class FakeSocialTokenVerifier implements SocialTokenVerifier {
  private readonly accepted = new Map<string, VerifiedIdentity>();

  accept(
    provider: AuthProviderId,
    idToken: string,
    nonce: string,
    identity: Omit<VerifiedIdentity, 'provider'>,
  ): this {
    this.accepted.set(provider + ':' + idToken + ':' + nonce, { provider, ...identity });
    return this;
  }

  async verify(
    provider: AuthProviderId,
    idToken: string,
    nonce: string,
  ): Promise<VerifiedIdentity> {
    const identity = this.accepted.get(provider + ':' + idToken + ':' + nonce);
    if (!identity) throw new InvalidSocialTokenError();
    return identity;
  }
}
