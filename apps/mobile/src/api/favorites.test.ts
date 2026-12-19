import { describe, expect, it, vi } from 'vitest';
import { createFavoritesClient } from './favorites';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const favorite = {
  id: 'f1',
  label: 'HOME',
  displayName: 'Home',
  coordinates: { lat: 52.5, lng: 13.4 },
  createdAt: '2026-12-16T10:00:00.000Z',
  updatedAt: '2026-12-16T10:00:00.000Z',
};
const input = {
  label: 'HOME' as const,
  displayName: 'Home',
  coordinates: { lat: 52.5, lng: 13.4 },
};

function setup(response: Response | Error, token: string | null = 'tok') {
  const fetchImpl = vi.fn();
  if (response instanceof Error) fetchImpl.mockRejectedValue(response);
  else fetchImpl.mockResolvedValue(response);
  const client = createFavoritesClient({
    baseUrl: 'https://api.test',
    fetchImpl: fetchImpl as unknown as typeof fetch,
    getAccessToken: () => token,
  });
  return { fetchImpl, client };
}
const initOf = (f: ReturnType<typeof vi.fn>) => f.mock.calls[0]?.[1] as RequestInit;

describe('favorites client', () => {
  it('lists favorites with the Bearer token', async () => {
    const { client, fetchImpl } = setup(json({ favorites: [favorite] }));
    expect(await client.list()).toEqual({ status: 'success', favorites: [favorite] });
    expect(fetchImpl.mock.calls[0]?.[0]).toBe('https://api.test/v1/favorites');
    expect((initOf(fetchImpl).headers as Record<string, string>).authorization).toBe('Bearer tok');
  });

  it('creates, updates and removes through the right verbs and paths', async () => {
    const created = setup(json(favorite, 201));
    expect(await created.client.create(input)).toEqual({ status: 'success', favorite });
    expect(initOf(created.fetchImpl).method).toBe('POST');
    expect(initOf(created.fetchImpl).body).toBe(JSON.stringify(input));
    const updated = setup(json(favorite));
    await updated.client.update('f 1', input);
    expect(updated.fetchImpl.mock.calls[0]?.[0]).toBe('https://api.test/v1/favorites/f%201');
    expect(initOf(updated.fetchImpl).method).toBe('PUT');
    const removed = setup(new Response(null, { status: 204 }));
    expect(await removed.client.remove('f1')).toEqual({ status: 'success' });
    expect(initOf(removed.fetchImpl).method).toBe('DELETE');
  });

  it.each([
    [401, 'unauthorized'],
    [403, 'unauthorized'],
    [409, 'labelTaken'],
    [422, 'limitReached'],
    [429, 'rateLimited'],
    [503, 'disabled'],
    [404, 'notFound'],
    [400, 'validation'],
    [500, 'server'],
  ])('maps HTTP %i to %s', async (status, kind) => {
    const { client } = setup(json({}, status));
    expect(await client.create(input)).toEqual({ status: 'error', kind });
  });

  it('flags a malformed success body', async () => {
    const { client } = setup(json({ favorites: 'nope' }));
    expect(await client.list()).toEqual({ status: 'error', kind: 'invalidResponse' });
  });

  it('never rejects on network failure or timeout', async () => {
    expect(await setup(new Error('down')).client.list()).toEqual({
      status: 'error',
      kind: 'network',
    });
    const hang = vi.fn(() => new Promise<Response>(() => undefined));
    const client = createFavoritesClient({
      baseUrl: 'https://api.test',
      timeoutMs: 5,
      fetchImpl: hang as unknown as typeof fetch,
    });
    expect(await client.remove('f1')).toEqual({ status: 'error', kind: 'timeout' });
  });
});
