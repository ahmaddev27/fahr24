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
