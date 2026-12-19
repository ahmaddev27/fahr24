import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import {
  CompareResponse,
  ErrorEnvelope,
  type Quote,
  type TaxiTariffVersion,
} from '@fahr24/contracts';
import { createProviderRegistry, type QuoteProvider } from '@fahr24/provider-sdk';
import request from 'supertest';
import { afterEach, describe, expect, it } from 'vitest';
import { configureApp } from '../src/app.factory';
import { AppModule } from '../src/app.module';
import type { MapsGateway } from '../src/maps/maps.types';
import { InMemoryTariffGateway } from '../src/taxi/tariff.gateway';
import { TaxiTariffProvider } from '../src/taxi/taxi-tariff.provider';
import { RouteEstimateService } from '../src/routes/route-estimate.service';
import { PROVIDER_REGISTRY, PROVIDER_TIMEOUT_MS } from '../src/quotes/quotes.tokens';

const body = { pickup: { lat: 52.52, lng: 13.405 }, destination: { lat: 52.5, lng: 13.3 } };
// SYNTHETIC, NON-OFFICIAL data. Not a real tariff.
const syntheticTariff: TaxiTariffVersion = {
  id: 'testville-synthetic-v1',
  city: 'testville',
  currency: 'EUR',
  sourceUrl: 'https://example.invalid/synthetic-tariff',
  retrievedAt: '2026-01-01T00:00:00Z',
  validFrom: '2026-01-01',
  validUntil: null,
  baseFareCents: 100,
  distanceTiers: [{ uptoMeters: null, centsPerKm: 200 }],
  waitingCentsPerHour: 3000,
  minimumFareCents: 300,
  surcharges: [],
  rangeAssumptions: { maxWaitingShareBps: 1500, distanceUncertaintyBps: 500 },
};
const devEnv = { NODE_ENV: 'development', FAHR24_ENABLE_DEMO_PROVIDER: 'true' };

function fakeQuote(productId: string, cents: number, eta: number): Quote {
  return {
    quoteId: 'fake:' + productId,
    providerId: 'taxi',
    productId,
    productName: productId,
    availability: 'AVAILABLE',
    fare: { currency: 'EUR', kind: 'FIXED', minAmountCents: cents, maxAmountCents: cents },
    pickupEtaMinutes: eta,
    tripDurationSeconds: 600,
    source: 'TAXI_TARIFF',
    retrievedAt: new Date().toISOString(),
    expiresAt: null,
    disclaimer: null,
    bookingUrl: null,
  };
}

const fakeProvider = (
  impl: QuoteProvider['quote'],
  id: QuoteProvider['id'] = 'taxi',
): QuoteProvider => ({
  id,
  capabilities: () => ({ liveQuotes: false, pickupEta: true, fareEstimate: true, deepLink: false }),
  quote: impl,
});

describe('POST /v1/quotes/compare', () => {
  let app: INestApplication;

  async function boot(
    env: Record<string, string>,
    providers?: QuoteProvider[],
    timeoutMs?: number,
    failRoute = false,
  ) {
    let builder = Test.createTestingModule({ imports: [AppModule.register(env)] });
    if (providers) {
      const registry = createProviderRegistry(
        providers,
        providers.map((p) => p.id),
      );
      builder = builder.overrideProvider(PROVIDER_REGISTRY).useValue(registry);
    }
    if (failRoute) {
      builder = builder.overrideProvider(RouteEstimateService).useValue({
        estimate: async () => {
          throw new Error('route down');
        },
      });
    }
    if (timeoutMs) builder = builder.overrideProvider(PROVIDER_TIMEOUT_MS).useValue(timeoutMs);
    app = configureApp((await builder.compile()).createNestApplication());
    await app.init();
    return request(app.getHttpServer());
  }

  afterEach(() => app.close());

  it('returns sorted demo quotes that keep source and retrievedAt', async () => {
    const http = await boot(devEnv);
    const res = await http
      .post('/v1/quotes/compare')
      .send({ ...body, sortBy: 'pickupEta' })
      .expect(200);
    const parsed = CompareResponse.parse(res.body);
    expect(parsed.options.length).toBeGreaterThan(0);
    for (const q of parsed.options) {
      expect(['DEMO', 'APP_LAUNCH']).toContain(q.source);
      expect(q.retrievedAt).toBeTruthy();
    }
    const etas = parsed.options.filter((q) => q.source === 'DEMO').map((q) => q.pickupEtaMinutes);
    expect(etas).toEqual([4, 7, null]);
  });

  it('returns the route once, from the cached estimate, and hands it to providers', async () => {
    const seen: unknown[] = [];
    const spy = fakeProvider(async (input) => {
      seen.push(input.route);
      return [fakeQuote('a', 900, 3)];
    });
    const http = await boot({ NODE_ENV: 'test' }, [spy]);
    const res = await http.post('/v1/quotes/compare').send(body).expect(200);
    const parsed = CompareResponse.parse(res.body);
    expect(parsed.route).toEqual(seen[0]);
    expect(parsed.route).toEqual({
      distanceMeters: expect.any(Number),
      durationSeconds: expect.any(Number),
    });
  });

  it('still answers with options when the route is unavailable', async () => {
    const seen: unknown[] = [];
    const spy = fakeProvider(async (input) => {
      seen.push(input.route);
      return [fakeQuote('a', 900, 3)];
    });
    const http = await boot({ NODE_ENV: 'test' }, [spy], undefined, true);
    const res = await http.post('/v1/quotes/compare').send(body).expect(200);
    const parsed = CompareResponse.parse(res.body);
    expect(parsed.route).toBeNull();
    expect(seen).toEqual([null]);
    expect(parsed.options).toHaveLength(1);
  });

  it('does not make a second maps call for taxi when the route estimate failed', async () => {
    let calls = 0;
    const maps = {
      estimateRoute: async () => {
        calls += 1;
        throw new Error('maps down');
      },
    } as unknown as MapsGateway;
    const taxi = new TaxiTariffProvider(
      new InMemoryTariffGateway([syntheticTariff]),
      maps,
      () => 'testville',
      () => new Date('2026-06-01T10:00:00Z'),
    );
    const http = await boot({ NODE_ENV: 'test' }, [taxi], undefined, true);
    const res = await http.post('/v1/quotes/compare').send(body).expect(200);
    expect(CompareResponse.parse(res.body).options).toEqual([]);
    expect(calls).toBe(0);
  });

  it('defaults to price sorting', async () => {
    const http = await boot(devEnv);
    const res = await http.post('/v1/quotes/compare').send(body).expect(200);
    const ids = CompareResponse.parse(res.body).options.map((q) => q.productId);
    expect(ids.filter((id) => id.startsWith('demo-'))).toEqual([
      'demo-standard',
      'demo-comfort',
      'demo-unknown',
    ]);
  });

  it('rejects invalid bodies with the error envelope', async () => {
    const http = await boot(devEnv);
    const res = await http
      .post('/v1/quotes/compare')
      .send({ pickup: { lat: 999, lng: 0 } })
      .expect(400);
    const parsed = ErrorEnvelope.parse(res.body);
    expect(parsed.error.code).toBe('VALIDATION_FAILED');
    await http.post('/v1/quotes/compare').expect(400);
  });

  it('returns only no-price app-launch options when the demo provider is off', async () => {
    const http = await boot({ NODE_ENV: 'development' });
    const res = await http.post('/v1/quotes/compare').send(body).expect(200);
    const parsed = CompareResponse.parse(res.body);
    expect(parsed.options.map((q) => q.providerId).sort()).toEqual(['bolt', 'freenow']);
    for (const q of parsed.options) {
      expect(q).toMatchObject({ source: 'APP_LAUNCH', availability: 'UNKNOWN', fare: null });
    }
    expect(parsed.warnings).toEqual([]);
  });

  it('has no demo provider in production', async () => {
    const http = await boot({ NODE_ENV: 'production' });
    const res = await http.post('/v1/quotes/compare').send(body).expect(200);
    const sources = CompareResponse.parse(res.body).options.map((q) => q.source);
    expect(sources).not.toContain('DEMO');
  });

  it('tolerates a throwing provider and reports a warning without detail', async () => {
    const good = fakeProvider(async () => [fakeQuote('a', 900, 3)], 'taxi');
    const bad = fakeProvider(async () => {
      throw new Error('secret 52.52,13.405');
    }, 'bolt');
    const http = await boot({ NODE_ENV: 'test' }, [good, bad]);
    const res = await http.post('/v1/quotes/compare').send(body).expect(200);
    const parsed = CompareResponse.parse(res.body);
    expect(parsed.options.map((q) => q.productId)).toEqual(['a']);
    expect(parsed.warnings).toEqual(['Provider bolt unavailable']);
    expect(JSON.stringify(res.body)).not.toContain('secret');
  });

  it('tolerates a slow provider via timeout', async () => {
    const good = fakeProvider(async () => [fakeQuote('a', 900, 3)], 'taxi');
    const slow = fakeProvider(() => new Promise<Quote[]>(() => undefined), 'uber');
    const http = await boot({ NODE_ENV: 'test' }, [good, slow], 50);
    const res = await http.post('/v1/quotes/compare').send(body).expect(200);
    const parsed = CompareResponse.parse(res.body);
    expect(parsed.options).toHaveLength(1);
    expect(parsed.warnings).toEqual(['Provider uber timed out']);
  });

  describe('sorting across providers', () => {
    const taxi = fakeProvider(
      async () => [fakeQuote('taxi-a', 1500, 9), fakeQuote('taxi-b', 700, 2)],
      'taxi',
    );
    const bolt = fakeProvider(
      async () => [fakeQuote('bolt-a', 1000, 4), fakeQuote('bolt-b', 2000, 1)],
      'bolt',
    );
    const noFare = {
      ...fakeQuote('no-fare', 0, 0),
      fare: null,
      availability: 'UNKNOWN' as const,
      pickupEtaMinutes: null,
    };
    const unknown = fakeProvider(async () => [noFare], 'uber');

    it('interleaves quotes from several providers by price', async () => {
      const http = await boot({ NODE_ENV: 'test' }, [taxi, bolt, unknown]);
      const res = await http
        .post('/v1/quotes/compare')
        .send({ ...body, sortBy: 'price' })
        .expect(200);
      const ids = CompareResponse.parse(res.body).options.map((q) => q.productId);
      expect(ids).toEqual(['taxi-b', 'bolt-a', 'taxi-a', 'bolt-b', 'no-fare']);
    });

    it('interleaves quotes from several providers by pickup ETA', async () => {
      const http = await boot({ NODE_ENV: 'test' }, [taxi, bolt, unknown]);
      const res = await http
        .post('/v1/quotes/compare')
        .send({ ...body, sortBy: 'pickupEta' })
        .expect(200);
      const ids = CompareResponse.parse(res.body).options.map((q) => q.productId);
      expect(ids).toEqual(['bolt-b', 'taxi-b', 'bolt-a', 'taxi-a', 'no-fare']);
    });

    it('keeps UNKNOWN availability with null fare and ETA, never inventing values', async () => {
      const http = await boot({ NODE_ENV: 'test' }, [unknown]);
      const res = await http.post('/v1/quotes/compare').send(body).expect(200);
      const [only] = CompareResponse.parse(res.body).options;
      expect(only?.availability).toBe('UNKNOWN');
      expect(only?.fare).toBeNull();
      expect(only?.pickupEtaMinutes).toBeNull();
    });
  });

  describe('error envelope', () => {
    it('carries requestId matching the x-request-id header on a compare validation error', async () => {
      const http = await boot(devEnv);
      const res = await http
        .post('/v1/quotes/compare')
        .send({ ...body, sortBy: 'cheapest' })
        .expect(400);
      const parsed = ErrorEnvelope.parse(res.body);
      expect(parsed.error.code).toBe('VALIDATION_FAILED');
      expect(parsed.requestId).toMatch(/^[0-9a-f-]{36}$/);
      expect(res.headers['x-request-id']).toBe(parsed.requestId);
    });

    it('does not echo submitted coordinates in a validation error', async () => {
      const http = await boot(devEnv);
      const bad = { pickup: { lat: 91.234567, lng: 0 }, destination: body.destination };
      const res = await http.post('/v1/quotes/compare').send(bad).expect(400);
      expect(JSON.stringify(res.body)).not.toContain('91.234567');
    });

    it('returns the NOT_FOUND envelope for an unknown route under /v1', async () => {
      const http = await boot(devEnv);
      const res = await http.get('/v1/quotes/unknown').expect(404);
      expect(ErrorEnvelope.parse(res.body).error.code).toBe('NOT_FOUND');
    });
  });
});

describe('compare with the taxi provider', () => {
  it('succeeds and omits the taxi option while no tariff exists', async () => {
    const app = configureApp(
      (
        await Test.createTestingModule({
          imports: [AppModule.register({ NODE_ENV: 'development' })],
        }).compile()
      ).createNestApplication(),
    );
    await app.init();
    const res = await request(app.getHttpServer())
      .post('/v1/quotes/compare')
      .send(body)
      .expect(200);
    const parsed = CompareResponse.parse(res.body);
    expect(parsed.options.some((q) => q.source === 'TAXI_TARIFF')).toBe(false);
    expect(parsed.warnings).toEqual([]);
    await app.close();
  });
});
