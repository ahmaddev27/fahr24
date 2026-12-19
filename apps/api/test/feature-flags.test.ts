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

describe('buildRegistry with the Uber deep link flag', () => {
  const quoteInput = {
    pickup: { lat: 52.52, lng: 13.405 },
    destination: { lat: 52.5, lng: 13.45 },
  };

  it('is off by default: the registry is unchanged', () => {
    expect(ids({})).toEqual(['bolt', 'freenow']);
    expect(ids({ FAHR24_ENABLE_UBER_DEEPLINK: 'false', UBER_CLIENT_ID: 'x' })).toEqual([
      'bolt',
      'freenow',
    ]);
  });

  it('registers uber when on, independent of FAHR24_ENABLED_PROVIDERS', () => {
    expect(ids({ FAHR24_ENABLE_UBER_DEEPLINK: 'true' })).toEqual(['bolt', 'freenow', 'uber']);
    expect(ids({ FAHR24_ENABLE_UBER_DEEPLINK: 'true', FAHR24_ENABLED_PROVIDERS: '' })).toEqual([
      'uber',
    ]);
  });

  it('treats an empty UBER_CLIENT_ID as unset and omits client_id', async () => {
    const env = validateEnv({ ...base, FAHR24_ENABLE_UBER_DEEPLINK: 'true', UBER_CLIENT_ID: '' });
    const [q] = await buildRegistry(env).get('uber')!.quote(quoteInput);
    expect(q!.source).toBe('DEEP_LINK');
    expect(q!.bookingUrl).not.toContain('client_id');
  });

  it('passes UBER_CLIENT_ID into the link', async () => {
    const env = validateEnv({
      ...base,
      FAHR24_ENABLE_UBER_DEEPLINK: 'true',
      UBER_CLIENT_ID: 'cid',
    });
    const [q] = await buildRegistry(env).get('uber')!.quote(quoteInput);
    expect(q!.bookingUrl).toContain('client_id=cid');
  });
});
