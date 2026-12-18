import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import { ErrorEnvelope } from '@fahr24/contracts';
import request from 'supertest';
import { afterEach, describe, expect, it } from 'vitest';
import { configureApp } from '../src/app.factory';
import { AppModule } from '../src/app.module';
import { InMemoryMapsGateway } from '../src/maps/in-memory-maps.gateway';
import { MAPS_GATEWAY } from '../src/maps/maps.tokens';
import type { MapsGateway } from '../src/maps/maps.types';

const trip = {
  origin: { lat: 52.5219, lng: 13.4132 },
  destination: { lat: 52.5251, lng: 13.3694 },
};
const compare = { pickup: trip.origin, destination: trip.destination };

/** Counts the paid upstream calls (Google Routes in production). */
class CountingGateway extends InMemoryMapsGateway {
  routeCalls = 0;
  override async estimateRoute(...args: Parameters<MapsGateway['estimateRoute']>) {
    this.routeCalls += 1;
    return super.estimateRoute(...args);
  }
}

describe('F24-404: unauthenticated routes that spend the Google Routes budget are rate limited', () => {
  let app: INestApplication;
  let gateway: CountingGateway;

  async function boot(env: Record<string, string> = {}) {
    gateway = new CountingGateway();
    const mod = await Test.createTestingModule({
      imports: [
        AppModule.register({
          NODE_ENV: 'test',
          ROUTES_RATE_LIMIT_MAX: '3',
          ROUTES_RATE_LIMIT_WINDOW_SECONDS: '60',
          ...env,
        }),
      ],
    })
      .overrideProvider(MAPS_GATEWAY)
      .useValue(gateway)
      .compile();
    app = configureApp(mod.createNestApplication());
    await app.init();
    return request(app.getHttpServer());
  }

  afterEach(() => app?.close());

  it('answers 429 RATE_LIMITED on /v1/routes/estimate after the limit and stops paid calls', async () => {
    const http = await boot();
    for (let i = 0; i < 3; i++) {
      // Distinct coordinates defeat the response cache, as an attacker would.
      const origin = { lat: 52.5 + i * 0.01, lng: 13.4 };
      await http
        .post('/v1/routes/estimate')
        .send({ ...trip, origin })
        .expect(200);
    }
    const blocked = await http.post('/v1/routes/estimate').send(trip).expect(429);
    expect(ErrorEnvelope.parse(blocked.body).error.code).toBe('RATE_LIMITED');
    expect(gateway.routeCalls).toBe(3);
  });

  it('answers 429 on /v1/quotes/compare after the limit', async () => {
    const http = await boot();
    for (let i = 0; i < 3; i++) await http.post('/v1/quotes/compare').send(compare).expect(200);
    const blocked = await http.post('/v1/quotes/compare').send(compare).expect(429);
    expect(ErrorEnvelope.parse(blocked.body).error.code).toBe('RATE_LIMITED');
  });

  it('shares one budget between both routes (both cost the same upstream)', async () => {
    const http = await boot();
    await http.post('/v1/routes/estimate').send(trip).expect(200);
    await http.post('/v1/quotes/compare').send(compare).expect(200);
    await http.post('/v1/routes/estimate').send(trip).expect(200);
    await http.post('/v1/quotes/compare').send(compare).expect(429);
  });

  it('has a sane default budget when the env vars are unset', async () => {
    const http = await boot({ ROUTES_RATE_LIMIT_MAX: '', ROUTES_RATE_LIMIT_WINDOW_SECONDS: '' });
    for (let i = 0; i < 30; i++) await http.post('/v1/routes/estimate').send(trip).expect(200);
  });
});
