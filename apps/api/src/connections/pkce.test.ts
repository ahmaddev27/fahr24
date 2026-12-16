import { describe, expect, it } from 'vitest';
import { MockOAuthProvider } from './mock-oauth.provider';
import { randomToken, s256Challenge, verifyS256 } from './pkce';

describe('PKCE S256', () => {
  it('matches the RFC 7636 appendix B vector', () => {
    expect(s256Challenge('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk')).toBe(
      'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM',
    );
  });

  it('accepts the right verifier and rejects a wrong one', () => {
    const verifier = randomToken();
    const challenge = s256Challenge(verifier);
    expect(verifyS256(verifier, challenge)).toBe(true);
    expect(verifyS256(randomToken(), challenge)).toBe(false);
    expect(verifyS256(verifier, 'short')).toBe(false);
  });

  it('generates unique tokens of valid verifier length', () => {
    const [a, b] = [randomToken(), randomToken()];
    expect(a).not.toBe(b);
    expect(a.length).toBeGreaterThanOrEqual(43);
  });
});

describe('MockOAuthProvider', () => {
  const redirectUri = 'fahr24://oauth/callback';
  const issue = (provider: MockOAuthProvider, verifier: string) => {
    const { authorizeUrl } = provider.authorize({
      state: 's',
      codeChallenge: s256Challenge(verifier),
      redirectUri,
    });
    return new URL(authorizeUrl).searchParams.get('code') ?? '';
  };

  it('exchanges a code only with the matching verifier', async () => {
    const provider = new MockOAuthProvider();
    const verifier = randomToken();
    expect(
      await provider.exchange({ code: issue(provider, verifier), codeVerifier: verifier }),
    ).toBe(true);
  });

  it('rejects a wrong verifier, and the code is burned afterwards', async () => {
    const provider = new MockOAuthProvider();
    const verifier = randomToken();
    const code = issue(provider, verifier);
    expect(await provider.exchange({ code, codeVerifier: randomToken() })).toBe(false);
    expect(await provider.exchange({ code, codeVerifier: verifier })).toBe(false);
  });

  it('rejects an unknown code', async () => {
    expect(
      await new MockOAuthProvider().exchange({ code: 'nope', codeVerifier: randomToken() }),
    ).toBe(false);
  });
});
