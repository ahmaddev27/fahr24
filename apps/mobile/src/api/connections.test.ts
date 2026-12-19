import { describe, expect, it, vi } from 'vitest';
import { createConnectionsClient } from './connections';

const connection = {
  id: 'c1',
  provider: 'mock',
  status: 'CONNECTED',
  createdAt: '2026-12-16T10:00:00.000Z',
};
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const clientWith = (fetchImpl: typeof fetch, token: string | null = 'tok-1') =>
  createConnectionsClient({
    baseUrl: 'http://api.test',
    fetchImpl,
    timeoutMs: 50,
    getAccessToken: () => token,
  });

describe('connections client', () => {
  it('lists connections with a Bearer token', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(json(200, { connections: [connection] }));
    const result = await clientWith(fetchImpl).list();
    expect(result).toEqual({ status: 'success', connections: [connection] });
    const [url, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://api.test/v1/connections');
    expect(init.method).toBe('GET');
    expect((init.headers as Record<string, string>).authorization).toBe('Bearer tok-1');
  });

  it('authorizes and sends the redirect uri', async () => {
    const authorization = {
      authorizeUrl: 'fahr24://oauth/callback?code=c&state=s',
      state: 's',
      expiresAt: '2026-12-16T10:10:00.000Z',
    };
    const fetchImpl = vi.fn().mockResolvedValue(json(200, authorization));
    const result = await clientWith(fetchImpl).authorize('mock', 'fahr24://oauth/callback');
    expect(result).toEqual({ status: 'success', authorization });
    const [url, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://api.test/v1/connections/mock/authorize');
    expect(JSON.parse(init.body as string)).toEqual({ redirectUri: 'fahr24://oauth/callback' });
  });

  it('completes the callback', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(json(201, connection));
    const result = await clientWith(fetchImpl).callback('mock', { code: 'c', state: 's' });
    expect(result).toEqual({ status: 'success', connection });
  });

  it('disconnects on 204', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    expect(await clientWith(fetchImpl).disconnect('mock')).toEqual({ status: 'success' });
    expect((fetchImpl.mock.calls[0] as [string, RequestInit])[1].method).toBe('DELETE');
  });

  it.each([
    [401, 'unauthorized'],
    [403, 'unauthorized'],
    [409, 'providerUnavailable'],
    [400, 'validation'],
    [429, 'rateLimited'],
    [500, 'server'],
  ])('maps HTTP %i to %s', async (status, kind) => {
    const fetchImpl = vi.fn().mockResolvedValue(json(status, { code: 'X' }));
    expect(await clientWith(fetchImpl).authorize('uber', 'fahr24://oauth/callback')).toEqual({
      status: 'error',
      kind,
    });
  });

  it('maps a 409 on disconnect too', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(json(409, {}));
    expect(await clientWith(fetchImpl).disconnect('uber')).toEqual({
      status: 'error',
      kind: 'providerUnavailable',
    });
  });

  it('flags malformed bodies as invalidResponse', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(json(200, { nope: true }));
    expect(await clientWith(fetchImpl).list()).toEqual({
      status: 'error',
      kind: 'invalidResponse',
    });
  });

  it('never rejects on network failure or timeout', async () => {
    const down = vi.fn().mockRejectedValue(new Error('down'));
    expect(await clientWith(down).list()).toEqual({ status: 'error', kind: 'network' });
    const hang = vi.fn().mockReturnValue(new Promise(() => {}));
    expect(await clientWith(hang).list()).toEqual({ status: 'error', kind: 'timeout' });
  });

  it('stays anonymous without a token', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(json(401, {}));
    await clientWith(fetchImpl, null).list();
    expect((fetchImpl.mock.calls[0] as [string, RequestInit])[1].headers).not.toHaveProperty(
      'authorization',
    );
  });
});
