import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import { ErrorEnvelope, PlaceDetailsResponse, PlacesAutocompleteResponse } from '@fahr24/contracts';
import request from 'supertest';
import { afterEach, describe, expect, it } from 'vitest';
import { configureApp } from '../src/app.factory';
import { AppModule } from '../src/app.module';
import { InMemoryMapsGateway } from '../src/maps/in-memory-maps.gateway';
import { MAPS_GATEWAY } from '../src/maps/maps.tokens';
import { FixedWindowRateLimiter } from '../src/places/rate-limiter';

const token = 'session-token-1234';

describe('places proxy', () => {
  let app: INestApplication;

  async function boot(extraEnv: Record<string, string> = {}) {
    const mod = await Test.createTestingModule({
      imports: [AppModule.register({ NODE_ENV: 'test', ...extraEnv })],
    })
      .overrideProvider(MAPS_GATEWAY)
      .useValue(new InMemoryMapsGateway())
      .compile();
    app = configureApp(mod.createNestApplication());
    await app.init();
    return request(app.getHttpServer());
  }

  afterEach(() => app.close());

  it('autocomplete returns predictions with source and retrievedAt', async () => {
    const http = await boot();
    const res = await http
      .post('/v1/places/autocomplete')
      .send({ query: 'alexander', sessionToken: token })
      .expect(200);
    const body = PlacesAutocompleteResponse.parse(res.body);
    expect(body.predictions).toEqual([
      { placeId: 'fake-alexanderplatz', description: 'Alexanderplatz, Berlin' },
    ]);
  });

  it('details returns coordinates', async () => {
    const http = await boot();
    const res = await http
      .post('/v1/places/details')
      .send({ placeId: 'fake-hauptbahnhof', sessionToken: token })
      .expect(200);
    expect(PlaceDetailsResponse.parse(res.body).location).toEqual({ lat: 52.5251, lng: 13.3694 });
  });

  it('unknown place maps to 404 envelope', async () => {
    const http = await boot();
    const res = await http
      .post('/v1/places/details')
      .send({ placeId: 'nope', sessionToken: token })
      .expect(404);
    expect(ErrorEnvelope.parse(res.body).error.code).toBe('PLACE_NOT_FOUND');
  });

  it.each([
    ['/v1/places/autocomplete', { query: '', sessionToken: token }],
    ['/v1/places/autocomplete', { query: 'x', sessionToken: 'bad token!' }],
    ['/v1/places/autocomplete', { query: 'x' }],
    ['/v1/places/details', { placeId: '', sessionToken: token }],
  ])('rejects invalid input on %s with 400', async (path, payload) => {
    const http = await boot();
    const res = await http.post(path).send(payload).expect(400);
    expect(ErrorEnvelope.parse(res.body).error.code).toBe('VALIDATION_FAILED');
  });

  it('returns 429 in the error envelope once the limit is exceeded', async () => {
    const http = await boot({ PLACES_RATE_LIMIT_MAX: '2', PLACES_RATE_LIMIT_WINDOW_SECONDS: '60' });
    const send = () =>
      http.post('/v1/places/autocomplete').send({ query: 'a', sessionToken: token });
    await send().expect(200);
    await send().expect(200);
    const res = await send().expect(429);
    expect(ErrorEnvelope.parse(res.body).error.code).toBe('RATE_LIMITED');
  });
});

describe('FixedWindowRateLimiter', () => {
  it('resets after the window and tracks keys independently', () => {
    let now = 0;
    const limiter = new FixedWindowRateLimiter({ maxRequests: 1, windowMs: 1000, now: () => now });
    expect(limiter.tryConsume('a')).toBe(true);
    expect(limiter.tryConsume('a')).toBe(false);
    expect(limiter.tryConsume('b')).toBe(true);
    now = 1000;
    expect(limiter.tryConsume('a')).toBe(true);
  });
});
