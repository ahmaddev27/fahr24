import { describe, it, expect } from 'vitest';
import { Quote } from '@fahr24/contracts';
import {
  UberDeepLinkProvider,
  buildUberDeepLink,
  createUberDeepLinkProviderIfEnabled,
} from './uber-deep-link-provider';

const input = { pickup: { lat: 52.52, lng: 13.405 }, destination: { lat: 52.5, lng: 13.45 } };
const now = () => new Date('2026-12-19T10:00:00.000Z');

describe('buildUberDeepLink', () => {
  it('matches the documented format without client_id (snapshot)', () => {
    expect(buildUberDeepLink(input)).toMatchInlineSnapshot(
      `"https://m.uber.com/looking?pickup=%7B%22latitude%22%3A52.520000%2C%22longitude%22%3A13.405000%7D&drop%5B0%5D=%7B%22latitude%22%3A52.500000%2C%22longitude%22%3A13.450000%7D"`,
    );
  });

  it('puts client_id first when set (snapshot)', () => {
    expect(buildUberDeepLink(input, 'abc123')).toMatchInlineSnapshot(
      `"https://m.uber.com/looking?client_id=abc123&pickup=%7B%22latitude%22%3A52.520000%2C%22longitude%22%3A13.405000%7D&drop%5B0%5D=%7B%22latitude%22%3A52.500000%2C%22longitude%22%3A13.450000%7D"`,
    );
  });

  it('omits client_id when empty or blank', () => {
    expect(buildUberDeepLink(input, '')).not.toContain('client_id');
    expect(buildUberDeepLink(input, '  ')).not.toContain('client_id');
  });

  it('url-encodes client_id', () => {
    expect(buildUberDeepLink(input, 'a b&c')).toContain('client_id=a%20b%26c');
  });

  it('formats coordinates with fixed decimals, negative values and no exponent', () => {
    const url = new URL(
      buildUberDeepLink({
        pickup: { lat: -33.8688, lng: -0.00001 },
        destination: { lat: 1e-7, lng: 151.2093 },
      }),
    );
    expect(JSON.parse(url.searchParams.get('pickup')!)).toEqual({
      latitude: -33.8688,
      longitude: -0.00001,
    });
    expect(url.searchParams.get('pickup')).toBe('{"latitude":-33.868800,"longitude":-0.000010}');
    expect(url.searchParams.get('drop[0]')).toBe('{"latitude":0.000000,"longitude":151.209300}');
  });

  it('contains only the documented keys: no addresses, nicknames or user data', () => {
    const url = new URL(buildUberDeepLink(input, 'id'));
    expect([...url.searchParams.keys()]).toEqual(['client_id', 'pickup', 'drop[0]']);
    expect(url.protocol).toBe('https:');
    expect(url.host).toBe('m.uber.com');
    expect(url.pathname).toBe('/looking');
  });
});

describe('UberDeepLinkProvider', () => {
  const provider = new UberDeepLinkProvider({ clientId: 'abc123', now });

  it('declares deepLink only', () => {
    expect(provider.id).toBe('uber');
    expect(provider.capabilities()).toEqual({
      liveQuotes: false,
      pickupEta: false,
      fareEstimate: false,
      deepLink: true,
    });
  });

  it('returns one UNKNOWN DEEP_LINK option with no fare, ETA or duration', async () => {
    const [q, ...rest] = await provider.quote(input);
    expect(rest).toHaveLength(0);
    expect(q).toMatchObject({
      providerId: 'uber',
      availability: 'UNKNOWN',
      fare: null,
      pickupEtaMinutes: null,
      tripDurationSeconds: null,
      source: 'DEEP_LINK',
      retrievedAt: '2026-12-19T10:00:00.000Z',
      bookingUrl: buildUberDeepLink(input, 'abc123'),
    });
    expect(q!.disclaimer).toBeTruthy();
    expect(Quote.safeParse(q).success).toBe(true);
  });

  it('offers official store links', async () => {
    const [q] = await provider.quote(input);
    expect(q!.appStoreUrls).toEqual({
      ios: 'https://apps.apple.com/de/app/id368677368',
      android: 'https://play.google.com/store/apps/details?id=com.ubercab',
    });
  });

  it('works without client_id', async () => {
    const [q] = await new UberDeepLinkProvider({ now }).quote(input);
    expect(q!.bookingUrl).not.toContain('client_id');
  });
});

describe('createUberDeepLinkProviderIfEnabled', () => {
  it('is off by default and for any value other than "true"', () => {
    expect(createUberDeepLinkProviderIfEnabled({})).toBeUndefined();
    expect(
      createUberDeepLinkProviderIfEnabled({ FAHR24_ENABLE_UBER_DEEPLINK: 'false' }),
    ).toBeUndefined();
  });

  it('creates the provider with the optional client_id from env', async () => {
    const p = createUberDeepLinkProviderIfEnabled({
      FAHR24_ENABLE_UBER_DEEPLINK: 'true',
      UBER_CLIENT_ID: 'cid',
    });
    const [q] = await p!.quote(input);
    expect(q!.bookingUrl).toContain('client_id=cid');
  });
});
