import type { CompareRequest, CompareResponse, Quote } from '@fahr24/contracts';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApiClient } from './client';

const request: CompareRequest = {
  pickup: { lat: 52.52, lng: 13.405 },
  destination: { lat: 52.51, lng: 13.39 },
};

const quote: Quote = {
  quoteId: 'q1',
  providerId: 'demo-taxi',
  productId: 'p1',
  productName: 'Taxi',
  availability: 'AVAILABLE',
  fare: { currency: 'EUR', kind: 'ESTIMATE', minAmountCents: 1800, maxAmountCents: 1800 },
  pickupEtaMinutes: 4,
  tripDurationSeconds: 900,
  source: 'DEMO',
  retrievedAt: '2026-12-15T10:00:00.000Z',
  expiresAt: null,
  disclaimer: null,
  bookingUrl: null,
};

const ok = (options: Quote[]): CompareResponse => ({
  requestId: 'r1',
  retrievedAt: '2026-12-15T10:00:00.000Z',
  options,
  warnings: [],
});

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const clientWith = (fetchImpl: typeof fetch, timeoutMs = 50) =>
  createApiClient({ baseUrl: 'http://api.test', fetchImpl, timeoutMs });

afterEach(() => vi.useRealTimers());

describe('api client compare', () => {
  it('returns success with options and posts to the compare endpoint', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(json(200, ok([quote])));
    const result = await clientWith(fetchImpl as never).compare(request);
    expect(result.status).toBe('success');
    expect(fetchImpl.mock.calls[0]?.[0]).toBe('http://api.test/v1/quotes/compare');
  });

  it('treats an empty options array as the explicit empty state', async () => {
    const result = await clientWith((async () => json(200, ok([]))) as never).compare(request);
    expect(result.status).toBe('empty');
  });

  it('maps 400 with an ErrorEnvelope to validation', async () => {
    const envelope = { error: { code: 'VALIDATION_FAILED', message: 'bad' }, requestId: 'r' };
    const result = await clientWith((async () => json(400, envelope)) as never).compare(request);
    expect(result).toEqual({ status: 'error', kind: 'validation' });
  });

  it('maps 400 without a valid envelope to invalidResponse', async () => {
    const result = await clientWith((async () => json(400, { nope: 1 })) as never).compare(request);
    expect(result).toEqual({ status: 'error', kind: 'invalidResponse' });
  });

  it('maps network failure to network without leaking the cause', async () => {
    const result = await clientWith((async () => {
      throw new TypeError('Network request failed http://secret');
    }) as never).compare(request);
    expect(result).toEqual({ status: 'error', kind: 'network' });
  });

  it.each([500, 502, 404])('maps HTTP %i to server', async (status) => {
    const result = await clientWith((async () => json(status, {})) as never).compare(request);
    expect(result).toEqual({ status: 'error', kind: 'server' });
  });

  it('maps HTTP 429 to rateLimited', async () => {
    const result = await clientWith((async () => json(429, {})) as never).compare(request);
    expect(result).toEqual({ status: 'error', kind: 'rateLimited' });
  });

  it('maps a malformed 200 body to invalidResponse', async () => {
    const result = await clientWith((async () => json(200, { options: 'x' })) as never).compare(
      request,
    );
    expect(result).toEqual({ status: 'error', kind: 'invalidResponse' });
  });

  it('maps a non-JSON 200 body to invalidResponse', async () => {
    const result = await clientWith(
      (async () => new Response('<html>', { status: 200 })) as never,
    ).compare(request);
    expect(result).toEqual({ status: 'error', kind: 'invalidResponse' });
  });

  it('resolves to timeout (no rejection) when fetch never settles and ignores the signal', async () => {
    vi.useFakeTimers();
    const pending = clientWith((() => new Promise(() => undefined)) as never, 1000).compare(
      request,
    );
    await vi.advanceTimersByTimeAsync(1000);
    await expect(pending).resolves.toEqual({ status: 'error', kind: 'timeout' });
  });

  it('aborts the underlying request on timeout', async () => {
    vi.useFakeTimers();
    let signal: AbortSignal | undefined;
    const fetchImpl = (_url: string, init: RequestInit) => {
      signal = init.signal as AbortSignal;
      return new Promise<Response>((_, reject) =>
        signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError'))),
      );
    };
    const pending = clientWith(fetchImpl as never, 500).compare(request);
    await vi.advanceTimersByTimeAsync(500);
    await expect(pending).resolves.toEqual({ status: 'error', kind: 'timeout' });
    expect(signal?.aborted).toBe(true);
  });
});
