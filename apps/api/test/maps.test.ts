import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import { describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module';
import { GoogleMapsGateway } from '../src/maps/google-maps.gateway';
import { InMemoryMapsGateway } from '../src/maps/in-memory-maps.gateway';
import { buildMapsGateway } from '../src/maps/maps.module';
import { MAPS_GATEWAY } from '../src/maps/maps.tokens';
import { MapsGatewayError, type MapsGateway } from '../src/maps/maps.types';

const session = { sessionToken: 's1' };

describe('InMemoryMapsGateway', () => {
  const gw = new InMemoryMapsGateway();

  it('returns deterministic predictions', async () => {
    const a = await gw.autocomplete({ query: 'alex', ...session });
    expect(a).toEqual([{ placeId: 'fake-alexanderplatz', description: 'Alexanderplatz, Berlin' }]);
    expect(await gw.autocomplete({ query: 'alex', ...session })).toEqual(a);
  });

  it('returns no predictions for blank or unmatched queries', async () => {
    expect(await gw.autocomplete({ query: '  ', ...session })).toEqual([]);
    expect(await gw.autocomplete({ query: 'zzzz', ...session })).toEqual([]);
  });

  it('round-trips a prediction to coordinates', async () => {
    const p = (await gw.autocomplete({ query: 'hauptbahnhof', ...session }))[0]!;
    expect(await gw.placeDetails({ placeId: p.placeId, ...session })).toEqual({
      lat: 52.5251,
      lng: 13.3694,
    });
  });

  it('rejects unknown places', async () => {
    await expect(gw.placeDetails({ placeId: 'nope', ...session })).rejects.toBeInstanceOf(
      MapsGatewayError,
    );
  });

  it('estimates sane distance and duration', async () => {
    const a = { lat: 52.5219, lng: 13.4132 };
    const b = { lat: 52.5251, lng: 13.3694 };
    const r = await gw.estimateRoute(a, b);
    expect(r.distanceMeters).toBeGreaterThan(3000);
    expect(r.distanceMeters).toBeLessThan(6000);
    expect(r.durationSeconds).toBeGreaterThan(300);
    expect(await gw.estimateRoute(a, b)).toEqual(r);
    expect(await gw.estimateRoute(a, a)).toEqual({ distanceMeters: 0, durationSeconds: 0 });
  });
});

describe('gateway selection', () => {
  const base = {
    NODE_ENV: 'test' as const,
    PORT: 3000,
    FAHR24_ENABLED_PROVIDERS: [],
    FAHR24_CITY_PROVIDERS: {},
    AUTH_JWT_TTL_SECONDS: 3600,
    APPLE_CLIENT_IDS: [],
    GOOGLE_CLIENT_IDS: [],
    FAVORITES_MAX_PER_USER: 50,
    WRITE_RATE_LIMIT_MAX: 60,
    WRITE_RATE_LIMIT_WINDOW_SECONDS: 60,
  };

  it('uses Google when a key is configured', () => {
    expect(buildMapsGateway({ ...base, GOOGLE_MAPS_API_KEY: 'k' })).toBeInstanceOf(
      GoogleMapsGateway,
    );
  });

  it('uses in-memory when the key is absent or blank', () => {
    expect(buildMapsGateway(base)).toBeInstanceOf(InMemoryMapsGateway);
    expect(buildMapsGateway({ ...base, GOOGLE_MAPS_API_KEY: '  ' })).toBeInstanceOf(
      InMemoryMapsGateway,
    );
  });

  it('provides the MAPS_GATEWAY token through AppModule', async () => {
    const mod = await Test.createTestingModule({
      imports: [AppModule.register({ NODE_ENV: 'test' })],
    }).compile();
    const gw: MapsGateway = mod.get(MAPS_GATEWAY);
    expect(gw).toBeInstanceOf(InMemoryMapsGateway);
  });
});

describe('GoogleMapsGateway timeout', () => {
  it('passes an abort signal to fetch', async () => {
    let signal: AbortSignal | null | undefined;
    const fetchFn = (async (_url: unknown, init?: RequestInit) => {
      signal = init?.signal;
      return new Response(JSON.stringify({ suggestions: [] }), { status: 200 });
    }) as typeof fetch;
    await new GoogleMapsGateway('key', fetchFn).autocomplete({ query: 'x', sessionToken: 's' });
    expect(signal).toBeInstanceOf(AbortSignal);
  });

  it('maps a stalled upstream to MapsGatewayError without leaking request data', async () => {
    const fetchFn = ((_url: unknown, init?: RequestInit) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
      })) as typeof fetch;
    const gw = new GoogleMapsGateway('secret-key', fetchFn, 20);
    const err = await gw
      .autocomplete({ query: 'Alexanderplatz 1', sessionToken: 's' })
      .catch((e: unknown) => e);
    expect(err).toBeInstanceOf(MapsGatewayError);
    expect(JSON.stringify(err) + (err as Error).message).not.toMatch(/Alexanderplatz|secret-key/);
  });
});
