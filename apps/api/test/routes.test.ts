import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import { ErrorEnvelope, RouteEstimateResponse } from '@fahr24/contracts';
import request from 'supertest';
import { afterEach, describe, expect, it } from 'vitest';
import { configureApp } from '../src/app.factory';
import { AppModule } from '../src/app.module';
import { InMemoryMapsGateway } from '../src/maps/in-memory-maps.gateway';
import { MAPS_GATEWAY } from '../src/maps/maps.tokens';
import { MapsGatewayError, type MapsGateway } from '../src/maps/maps.types';
import { TtlCache } from '../src/routes/ttl-cache';

const body = {
  origin: { lat: 52.5219, lng: 13.4132 },
  destination: { lat: 52.5251, lng: 13.3694 },
};

class SpyGateway extends InMemoryMapsGateway {
  calls = 0;
  override async estimateRoute(...args: Parameters<MapsGateway['estimateRoute']>) {
    this.calls += 1;
    return super.estimateRoute(...args);
  }
}

describe('POST /v1/routes/estimate', () => {
  let app: INestApplication;

  async function boot(gateway: MapsGateway, env: Record<string, string> = {}) {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule.register({ NODE_ENV: 'test', ...env })],
    })
      .overrideProvider(MAPS_GATEWAY)
      .useValue(gateway)
      .compile();
    app = configureApp(moduleRef.createNestApplication());
    await app.init();
    return request(app.getHttpServer());
  }

  afterEach(async () => {
    await app?.close();
  });

  it('returns distance, duration, source and retrievedAt', async () => {
    const res = await (await boot(new SpyGateway())).post('/v1/routes/estimate').send(body);
    expect(res.status).toBe(200);
    const parsed = RouteEstimateResponse.parse(res.body);
    expect(parsed.distanceMeters).toBeGreaterThan(0);
    expect(parsed.source).toBe('IN_MEMORY');
  });

  it('serves a repeat within the TTL without calling the gateway again', async () => {
    const spy = new SpyGateway();
    const http = await boot(spy);
    const first = await http.post('/v1/routes/estimate').send(body);
    const second = await http.post('/v1/routes/estimate').send(body);
    expect(spy.calls).toBe(1);
    expect(second.body).toEqual(first.body);
  });

  it('does not cache when the TTL is 0', async () => {
    const spy = new SpyGateway();
    const http = await boot(spy, { ROUTE_ESTIMATE_CACHE_TTL_SECONDS: '0' });
    await http.post('/v1/routes/estimate').send(body);
    await http.post('/v1/routes/estimate').send(body);
    expect(spy.calls).toBe(2);
  });

  it('rejects invalid coordinates with 400 and the error envelope', async () => {
    const http = await boot(new SpyGateway());
    const res = await http
      .post('/v1/routes/estimate')
      .send({ origin: { lat: 99, lng: 0 }, destination: body.destination });
    expect(res.status).toBe(400);
    expect(ErrorEnvelope.safeParse(res.body).success).toBe(true);
    expect((await http.post('/v1/routes/estimate').send({})).status).toBe(400);
  });

  it('returns a 502 envelope when the gateway fails and never caches the failure', async () => {
    let calls = 0;
    const failing: MapsGateway = {
      autocomplete: async () => [],
      placeDetails: async () => ({ lat: 0, lng: 0 }),
      estimateRoute: async () => {
        calls += 1;
        throw new MapsGatewayError('estimateRoute', 500);
      },
    };
    const http = await boot(failing);
    const res = await http.post('/v1/routes/estimate').send(body);
    expect(res.status).toBe(502);
    expect(ErrorEnvelope.parse(res.body).error.code).toBe('ROUTE_UNAVAILABLE');
    await http.post('/v1/routes/estimate').send(body);
    expect(calls).toBe(2);
  });
});

describe('TtlCache', () => {
  it('expires entries after the TTL', () => {
    let t = 0;
    const cache = new TtlCache<number>(1000, 10, () => t);
    cache.set('a', 1);
    t = 999;
    expect(cache.get('a')).toBe(1);
    t = 1000;
    expect(cache.get('a')).toBeUndefined();
  });

  it('evicts the oldest entry at capacity', () => {
    const cache = new TtlCache<number>(1000, 2, () => 0);
    cache.set('a', 1);
    cache.set('b', 2);
    cache.set('c', 3);
    expect(cache.get('a')).toBeUndefined();
    expect(cache.get('c')).toBe(3);
  });
});
