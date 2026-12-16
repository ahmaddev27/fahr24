import type { AuthProviderId } from '@fahr24/contracts';
import {
  InvalidSocialTokenError,
  type SocialTokenVerifier,
  type VerifiedIdentity,
} from './social-token-verifier';

/** In-memory verifier for tests: only pre-registered tokens are valid. Never touches the network. */
export class FakeSocialTokenVerifier implements SocialTokenVerifier {
  private readonly accepted = new Map<string, VerifiedIdentity>();

  accept(
    provider: AuthProviderId,
    idToken: string,
    identity: Omit<VerifiedIdentity, 'provider'>,
  ): this {
    this.accepted.set(provider + ':' + idToken, { provider, ...identity });
    return this;
  }

  async verify(provider: AuthProviderId, idToken: string): Promise<VerifiedIdentity> {
    const identity = this.accepted.get(provider + ':' + idToken);
    if (!identity) throw new InvalidSocialTokenError();
    return identity;
  }
}
