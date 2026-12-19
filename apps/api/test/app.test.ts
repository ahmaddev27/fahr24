import 'reflect-metadata';
import { Body, Controller, Module, Post } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ErrorEnvelope } from '@fahr24/contracts';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { configureApp } from '../src/app.factory';
import { AppModule } from '../src/app.module';
import { InvalidEnvError } from '../src/config/env';
import type { INestApplication } from '@nestjs/common';

class EchoDto {
  static schema = z.object({ name: z.string().min(1) });
  name!: string;
}

@Controller('echo')
class EchoController {
  @Post()
  echo(@Body() body: EchoDto) {
    return body;
  }
  @Post('boom')
  boom(): never {
    throw new Error('secret detail');
  }
}

@Module({ controllers: [EchoController] })
class EchoModule {}

const goodEnv = { NODE_ENV: 'test', PORT: '3000' };

describe('api skeleton', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const ref = await Test.createTestingModule({
      imports: [AppModule.register(goodEnv), EchoModule],
    }).compile();
    app = configureApp(ref.createNestApplication());
    await app.init();
  });
  afterAll(() => app.close());

  it('does not send the X-Powered-By header', async () => {
    const res = await request(app.getHttpServer()).get('/health').expect(200);
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('sets security headers on success and error responses', async () => {
    const expected = {
      'x-content-type-options': 'nosniff',
      'x-frame-options': 'DENY',
      'content-security-policy': "default-src 'none'; frame-ancestors 'none'",
      'referrer-policy': 'no-referrer',
      'cache-control': 'no-store',
    };
    const ok = await request(app.getHttpServer()).get('/health').expect(200);
    const bad = await request(app.getHttpServer()).post('/echo').send({}).expect(400);
    const missing = await request(app.getHttpServer()).get('/nope').expect(404);
    for (const res of [ok, bad, missing]) expect(res.headers).toMatchObject(expected);
  });

  it('does not send HSTS (depends on where TLS terminates, F-04)', async () => {
    const res = await request(app.getHttpServer()).get('/health');
    expect(res.headers['strict-transport-security']).toBeUndefined();
  });

  it('GET /health returns 200 JSON', async () => {
    const res = await request(app.getHttpServer()).get('/health').expect(200);
    expect(res.headers['content-type']).toMatch(/json/);
    expect(res.body.status).toBe('ok');
  });

  it('renders validation failures as the unified envelope with requestId', async () => {
    const res = await request(app.getHttpServer()).post('/echo').send({}).expect(400);
    const parsed = ErrorEnvelope.parse(res.body);
    expect(parsed.error.code).toBe('VALIDATION_FAILED');
    expect(parsed.requestId).toMatch(/^[0-9a-f-]{36}$/);
    expect(res.headers['x-request-id']).toBe(parsed.requestId);
  });

  it('renders 404 and hides internal error detail', async () => {
    const nf = await request(app.getHttpServer()).get('/nope').expect(404);
    expect(ErrorEnvelope.parse(nf.body).error.code).toBe('NOT_FOUND');
    const boom = await request(app.getHttpServer()).post('/echo/boom').expect(500);
    expect(JSON.stringify(boom.body)).not.toContain('secret detail');
    expect(ErrorEnvelope.parse(boom.body).error.code).toBe('INTERNAL_ERROR');
  });

  it('fails to boot on missing or invalid env', () => {
    expect(() => AppModule.register({})).toThrow(InvalidEnvError);
    expect(() => AppModule.register({ NODE_ENV: 'test', PORT: 'abc' })).toThrow(InvalidEnvError);
    expect(() => AppModule.register({ NODE_ENV: 'staging' })).toThrow(InvalidEnvError);
  });
});
