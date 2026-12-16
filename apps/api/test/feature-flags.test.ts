import { describe, expect, it } from 'vitest';
import { validateEnv, InvalidEnvError } from '../src/config/env';
import { FeatureFlagsService } from '../src/config/feature-flags.service';
import { buildRegistry } from '../src/quotes/quotes.module';

const base = { NODE_ENV: 'test' };
const flags = (extra: Record<string, string> = {}) =>
  new FeatureFlagsService(validateEnv({ ...base, ...extra }));
const ids = (extra: Record<string, string>) =>
  buildRegistry(validateEnv({ ...base, ...extra }))
    .list()
    .map((p) => p.id);

describe('feature flag env parsing', () => {
  it('defaults preserve current behavior', () => {
    const env = validateEnv(base);
    expect(env.FAHR24_ENABLED_PROVIDERS).toEqual(['bolt', 'freenow']);
    expect(env.FAHR24_CITY_PROVIDERS).toEqual({});
  });
  it('parses CSV and JSON city map', () => {
    const env = validateEnv({
      ...base,
      FAHR24_ENABLED_PROVIDERS: ' Bolt ',
      FAHR24_CITY_PROVIDERS: '{"Berlin":["bolt"]}',
    });
    expect(env.FAHR24_ENABLED_PROVIDERS).toEqual(['bolt']);
    expect(env.FAHR24_CITY_PROVIDERS).toEqual({ berlin: ['bolt'] });
  });
  it('allows an empty provider list', () => {
    expect(validateEnv({ ...base, FAHR24_ENABLED_PROVIDERS: '' }).FAHR24_ENABLED_PROVIDERS).toEqual(
      [],
    );
  });
  it.each([
    { FAHR24_ENABLED_PROVIDERS: 'uber' },
    { FAHR24_ENABLED_PROVIDERS: 'demo' },
    { FAHR24_CITY_PROVIDERS: 'not-json' },
    { FAHR24_CITY_PROVIDERS: '{"berlin":["uber"]}' },
    { FAHR24_CITY_PROVIDERS: '["bolt"]' },
  ])('rejects invalid %o', (extra) => {
    expect(() => validateEnv({ ...base, ...extra })).toThrow(InvalidEnvError);
  });
});

describe('FeatureFlagsService', () => {
  it('answers global and per-city', () => {
    const s = flags({ FAHR24_CITY_PROVIDERS: '{"berlin":["freenow"],"hamburg":["bolt"]}' });
    expect(s.isProviderEnabled('bolt')).toBe(true);
    expect(s.isProviderEnabledForCity('bolt', 'Berlin')).toBe(false);
    expect(s.isProviderEnabledForCity('freenow', 'berlin')).toBe(true);
    expect(s.isProviderEnabledForCity('bolt', 'munich')).toBe(true);
    expect(s.enabledProviders('hamburg')).toEqual(['bolt']);
    expect(s.enabledProviders()).toEqual(['bolt', 'freenow']);
  });
  it('city override cannot enable a globally disabled provider', () => {
    const s = flags({
      FAHR24_ENABLED_PROVIDERS: 'bolt',
      FAHR24_CITY_PROVIDERS: '{"berlin":["bolt","freenow"]}',
    });
    expect(s.isProviderEnabledForCity('freenow', 'berlin')).toBe(false);
  });
});

describe('buildRegistry with flags', () => {
  it('registers bolt and freenow by default', () => {
    expect(ids({})).toEqual(['bolt', 'freenow']);
  });
  it('registers only enabled providers', () => {
    expect(ids({ FAHR24_ENABLED_PROVIDERS: 'freenow' })).toEqual(['freenow']);
    expect(ids({ FAHR24_ENABLED_PROVIDERS: '' })).toEqual([]);
  });
  it('flags never enable the demo provider in production', () => {
    const prod = {
      NODE_ENV: 'production',
      FAHR24_ENABLE_DEMO_PROVIDER: 'true',
      FAHR24_ENABLED_PROVIDERS: 'bolt',
    };
    expect(() => ids(prod)).toThrow();
    expect(ids({ NODE_ENV: 'production', FAHR24_ENABLED_PROVIDERS: 'bolt' })).not.toContain('demo');
  });
  it('demo still follows its own gate when flags disable real providers', () => {
    expect(
      ids({
        NODE_ENV: 'development',
        FAHR24_ENABLE_DEMO_PROVIDER: 'true',
        FAHR24_ENABLED_PROVIDERS: '',
      }),
    ).toEqual(['demo']);
  });
});
