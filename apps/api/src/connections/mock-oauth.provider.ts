import { randomToken, verifyS256 } from './pkce';
import type { AuthorizeParams, OAuthProviderGateway } from './connections.types';

/**
 * Stand-in authorization server for tests and development. It auto-approves: the authorize URL is the
 * redirect target carrying a one-time code and the state. No network, no tokens, no real platform.
 */
export class MockOAuthProvider implements OAuthProviderGateway {
  private readonly challengeByCode = new Map<string, string>();

  authorize({ state, codeChallenge, redirectUri }: AuthorizeParams): { authorizeUrl: string } {
    const code = randomToken();
    this.challengeByCode.set(code, codeChallenge);
    const url = new URL(redirectUri);
    url.searchParams.set('code', code);
    url.searchParams.set('state', state);
    return { authorizeUrl: url.toString() };
  }

  async exchange({ code, codeVerifier }: { code: string; codeVerifier: string }): Promise<boolean> {
    const challenge = this.challengeByCode.get(code);
    this.challengeByCode.delete(code);
    return challenge !== undefined && verifyS256(codeVerifier, challenge);
  }

  async revoke(): Promise<void> {
    // Nothing to revoke: the mock issues no tokens.
  }
}
