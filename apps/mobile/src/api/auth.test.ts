import { describe, expect, it, vi } from 'vitest';
import { createAuthClient } from './auth';
import { createApiClient } from './client';

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const tokenBody = {
  accessToken: 'access-token-value',
  tokenType: 'Bearer',
  expiresInSeconds: 3600,
  expiresAt: '2026-12-16T12:00:00.000Z',
};

function setup(response: Response, token: string | null = null) {
  const fetchImpl = vi.fn().mockResolvedValue(response);
  const client = createAuthClient({
    baseUrl: 'https://api.test',
    fetchImpl: fetchImpl as unknown as typeof fetch,
    getAccessToken: () => token,
  });
  return { fetchImpl, client };
}

const headersOf = (fetchImpl: ReturnType<typeof vi.fn>): Record<string, string> =>
  (fetchImpl.mock.calls[0]?.[1] as RequestInit).headers as Record<string, string>;

describe('auth client', () => {
  it('posts the idToken to the provider endpoint and parses the token', async () => {
    const { client, fetchImpl } = setup(jsonResponse(tokenBody));
    const idToken = 'x'.repeat(30);
    const nonce = 'n'.repeat(64);
    const result = await client.login('apple', { idToken, nonce });
    expect(result).toEqual({ status: 'success', token: tokenBody });
    expect(fetchImpl.mock.calls[0]?.[0]).toBe('https://api.test/v1/auth/apple');
    expect((fetchImpl.mock.calls[0]?.[1] as RequestInit).body).toBe(
      JSON.stringify({ idToken, nonce }),
    );
    expect(headersOf(fetchImpl).authorization).toBeUndefined();
  });

  it('maps a rejected login and a malformed body to error kinds', async () => {
    expect(
      (
        await setup(jsonResponse({}, 401)).client.login('google', {
          idToken: 'y'.repeat(30),
          nonce: 'n'.repeat(64),
        })
      ).status,
    ).toBe('error');
    const bad = await setup(jsonResponse({ nope: true })).client.login('google', {
      idToken: 'y'.repeat(30),
      nonce: 'n'.repeat(64),
    });
    expect(bad).toEqual({ status: 'error', kind: 'invalidResponse' });
  });

  it.each([
    [401, 'unauthorized'],
    [403, 'unauthorized'],
    [400, 'validation'],
    [429, 'rateLimited'],
    [500, 'server'],
  ])('maps HTTP %i on login to %s', async (status, kind) => {
    const result = await setup(jsonResponse({}, status)).client.login('google', {
      idToken: 'y'.repeat(30),
      nonce: 'n'.repeat(64),
    });
    expect(result).toEqual({ status: 'error', kind });
  });

  it('attaches the Bearer token to /v1/me when signed in', async () => {
    const { client, fetchImpl } = setup(
      jsonResponse({ kind: 'authenticated', userId: 'u1' }),
      'tok',
    );
    expect(await client.me()).toEqual({
      status: 'success',
      me: { kind: 'authenticated', userId: 'u1' },
    });
    expect(headersOf(fetchImpl).authorization).toBe('Bearer tok');
  });

  it('reports unauthorized for a 401 on /v1/me', async () => {
    expect(await setup(jsonResponse({}, 401), 'tok').client.me()).toEqual({
      status: 'error',
      kind: 'unauthorized',
    });
  });

  it('sends DELETE /v1/me with the token and treats 204 as success', async () => {
    const { client, fetchImpl } = setup(new Response(null, { status: 204 }), 'tok');
    expect(await client.deleteAccount()).toEqual({ status: 'success' });
    expect(fetchImpl.mock.calls[0]?.[0]).toBe('https://api.test/v1/me');
    expect((fetchImpl.mock.calls[0]?.[1] as RequestInit).method).toBe('DELETE');
    expect(headersOf(fetchImpl).authorization).toBe('Bearer tok');
  });

  it('returns a network error when fetch rejects', async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new Error('boom'));
    const client = createAuthClient({
      baseUrl: 'https://api.test',
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(await client.me()).toEqual({ status: 'error', kind: 'network' });
  });
});

describe('compare client authorization', () => {
  const request = { pickup: { lat: 52.5, lng: 13.4 }, destination: { lat: 52.51, lng: 13.39 } };
  const call = async (token: string | null) => {
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse({}, 500));
    const client = createApiClient({
      baseUrl: 'https://api.test',
      fetchImpl: fetchImpl as unknown as typeof fetch,
      getAccessToken: () => token,
    });
    await client.compare(request);
    return headersOf(fetchImpl);
  };

  it('attaches Bearer when a token is present', async () => {
    expect((await call('tok')).authorization).toBe('Bearer tok');
  });

  it('omits Authorization when signed out', async () => {
    expect((await call(null)).authorization).toBeUndefined();
  });
});
