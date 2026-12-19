import { describe, expect, it, vi } from 'vitest';
import { createPlacesClient } from './places';

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const retrievedAt = '2026-12-16T10:00:00.000Z';
const token = 'token-abcdefgh';
const clientWith = (fetchImpl: typeof fetch, timeoutMs = 50) =>
  createPlacesClient({ baseUrl: 'http://api.test', fetchImpl, timeoutMs });

describe('places client', () => {
  it('posts autocomplete to our API and returns predictions', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      json(200, {
        predictions: [{ placeId: 'p1', description: 'Alexanderplatz' }],
        source: 'MAPS_GATEWAY',
        retrievedAt,
      }),
    );
    const result = await clientWith(fetchImpl).autocomplete({ query: 'Alex', sessionToken: token });
    expect(result).toEqual({
      status: 'success',
      predictions: [{ placeId: 'p1', description: 'Alexanderplatz' }],
    });
    const [url, init] = fetchImpl.mock.calls[0]!;
    expect(url).toBe('http://api.test/v1/places/autocomplete');
    expect(JSON.parse(init.body)).toEqual({ query: 'Alex', sessionToken: token });
  });

  it('returns empty for zero predictions', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(json(200, { predictions: [], source: 'MAPS_GATEWAY', retrievedAt }));
    expect(await clientWith(fetchImpl).autocomplete({ query: 'zz', sessionToken: token })).toEqual({
      status: 'empty',
    });
  });

  it('returns coordinates from details', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(
        json(200, { location: { lat: 52.52, lng: 13.4 }, source: 'MAPS_GATEWAY', retrievedAt }),
      );
    const result = await clientWith(fetchImpl).placeDetails({ placeId: 'p1', sessionToken: token });
    expect(result).toEqual({ status: 'success', location: { lat: 52.52, lng: 13.4 } });
    expect(fetchImpl.mock.calls[0]![0]).toBe('http://api.test/v1/places/details');
  });

  it.each([
    [400, 'validation'],
    [429, 'rateLimited'],
    [502, 'server'],
  ])('maps HTTP %i to %s', async (status, kind) => {
    const fetchImpl = vi.fn().mockResolvedValue(json(status, { error: 'x' }));
    expect(await clientWith(fetchImpl).autocomplete({ query: 'a', sessionToken: token })).toEqual({
      status: 'error',
      kind,
    });
  });

  it('maps a malformed body to invalidResponse', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(json(200, { nope: true }));
    expect(await clientWith(fetchImpl).placeDetails({ placeId: 'p', sessionToken: token })).toEqual(
      {
        status: 'error',
        kind: 'invalidResponse',
      },
    );
  });

  it('never rejects on network failure', async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new TypeError('boom'));
    expect(await clientWith(fetchImpl).autocomplete({ query: 'a', sessionToken: token })).toEqual({
      status: 'error',
      kind: 'network',
    });
  });

  it('times out when fetch hangs', async () => {
    const fetchImpl = vi.fn().mockReturnValue(new Promise(() => undefined));
    expect(
      await clientWith(fetchImpl, 20).autocomplete({ query: 'a', sessionToken: token }),
    ).toEqual({
      status: 'error',
      kind: 'timeout',
    });
  });
});
