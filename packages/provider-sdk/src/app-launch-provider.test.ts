import { describe, it, expect } from 'vitest';
import { Quote } from '@fahr24/contracts';
import { AppLaunchProvider, createAppLaunchProviders } from './app-launch-provider';
import { APP_LAUNCH_LINKS } from './app-launch-links';

const input = { pickup: { lat: 52.52, lng: 13.405 }, destination: { lat: 52.5, lng: 13.45 } };
const now = () => new Date('2026-12-16T10:00:00.000Z');

describe.each(['bolt', 'freenow'] as const)('AppLaunchProvider %s', (id) => {
  const provider = new AppLaunchProvider(id, now);

  it('declares no capabilities', () => {
    expect(provider.capabilities()).toEqual({
      liveQuotes: false,
      pickupEta: false,
      fareEstimate: false,
      deepLink: false,
    });
  });

  it('returns one UNKNOWN option with no fare, ETA or duration', async () => {
    const [q, ...rest] = await provider.quote(input);
    expect(rest).toHaveLength(0);
    expect(q).toMatchObject({
      providerId: id,
      availability: 'UNKNOWN',
      fare: null,
      pickupEtaMinutes: null,
      tripDurationSeconds: null,
      source: 'APP_LAUNCH',
      retrievedAt: '2026-12-16T10:00:00.000Z',
    });
  });

  it('validates against the contract', async () => {
    const quotes = await provider.quote(input);
    for (const q of quotes) expect(Quote.safeParse(q).success).toBe(true);
  });

  it('has https open link and store fallbacks without pre-fill params', async () => {
    const [q] = await provider.quote(input);
    const urls = [q!.bookingUrl!, q!.appStoreUrls!.ios, q!.appStoreUrls!.android];
    for (const u of urls) {
      expect(new URL(u).protocol).toBe('https:');
    }
    for (const u of [q!.bookingUrl!, q!.appStoreUrls!.ios]) {
      expect(new URL(u).search).toBe('');
      expect(u).not.toMatch(/52\.5|13\.4/);
    }
    expect(new URL(q!.appStoreUrls!.android).searchParams.get('id')).toBeTruthy();
  });
});

describe('createAppLaunchProviders', () => {
  it('creates bolt and freenow', () => {
    expect(createAppLaunchProviders().map((p) => p.id)).toEqual(['bolt', 'freenow']);
  });
});

describe('Bolt/FREENOW link contract', () => {
  it.each(['bolt', 'freenow'] as const)('%s links are the exact official URLs (snapshot)', (id) => {
    expect(APP_LAUNCH_LINKS[id]).toMatchSnapshot();
  });

  it.each(['bolt', 'freenow'] as const)('%s open link has no query or fragment', (id) => {
    const u = new URL(APP_LAUNCH_LINKS[id].openUrl);
    expect([u.protocol, u.search, u.hash]).toEqual(['https:', '', '']);
  });

  it.each(['bolt', 'freenow'] as const)('%s links ignore the trip entirely', async (id) => {
    const other = { pickup: { lat: 48.1, lng: 11.5 }, destination: { lat: 50.1, lng: 8.6 } };
    const a = await new AppLaunchProvider(id, now).quote(input);
    const b = await new AppLaunchProvider(id, now).quote(other);
    expect(a).toEqual(b);
  });
});
