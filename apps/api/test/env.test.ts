import { describe, expect, it } from 'vitest';
import { validateEnv } from '../src/config/env';

describe('validateEnv HOST', () => {
  const base = { NODE_ENV: 'development' };

  it('leaves HOST undefined when unset, keeping the default bind', () => {
    expect(validateEnv(base).HOST).toBeUndefined();
  });

  it('treats an empty HOST as unset (copied .env.example)', () => {
    expect(validateEnv({ ...base, HOST: '' }).HOST).toBeUndefined();
  });

  it('accepts a bind address', () => {
    expect(validateEnv({ ...base, HOST: '127.0.0.1' }).HOST).toBe('127.0.0.1');
  });
});

describe('validateEnv per-user limits (F-14)', () => {
  const base = { NODE_ENV: 'development' };

  it('defaults to 50 favorites and 60 writes per 60 seconds', () => {
    const env = validateEnv(base);
    expect(env.FAVORITES_MAX_PER_USER).toBe(50);
    expect(env.WRITE_RATE_LIMIT_MAX).toBe(60);
    expect(env.WRITE_RATE_LIMIT_WINDOW_SECONDS).toBe(60);
  });

  it('treats empty values as unset (copied .env.example)', () => {
    expect(validateEnv({ ...base, FAVORITES_MAX_PER_USER: '' }).FAVORITES_MAX_PER_USER).toBe(50);
  });

  it('accepts overrides', () => {
    const env = validateEnv({ ...base, FAVORITES_MAX_PER_USER: '5', WRITE_RATE_LIMIT_MAX: '9' });
    expect([env.FAVORITES_MAX_PER_USER, env.WRITE_RATE_LIMIT_MAX]).toEqual([5, 9]);
  });

  it.each([
    ['FAVORITES_MAX_PER_USER', '0'],
    ['FAVORITES_MAX_PER_USER', '1001'],
    ['FAVORITES_MAX_PER_USER', 'many'],
    ['WRITE_RATE_LIMIT_MAX', '0'],
    ['WRITE_RATE_LIMIT_WINDOW_SECONDS', '-1'],
  ])('rejects %s=%s', (name, value) => {
    expect(() => validateEnv({ ...base, [name]: value })).toThrow(name);
  });
});
