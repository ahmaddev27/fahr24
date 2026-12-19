import type { Quote } from '@fahr24/contracts';
import { describe, expect, it, vi } from 'vitest';
import { launchPlan, openFirstAvailable } from './providerLaunch';

const base: Quote = {
  quoteId: 'q',
  providerId: 'bolt',
  productId: 'p',
  productName: 'Bolt',
  availability: 'UNKNOWN',
  fare: null,
  pickupEtaMinutes: null,
  tripDurationSeconds: null,
  source: 'APP_LAUNCH',
  retrievedAt: '2026-12-19T10:00:00Z',
  expiresAt: null,
  disclaimer: null,
  bookingUrl: 'https://bolt.eu/en/',
  appStoreUrls: {
    ios: 'https://apps.apple.com/de/app/id675033630',
    android: 'https://play.google.com/store/apps/details?id=ee.mtakso.client',
  },
};

// A fake DEEP_LINK quote: what UberDeepLinkProvider will emit once it is enabled.
const uber: Quote = {
  ...base,
  providerId: 'uber',
  productName: 'Uber',
  source: 'DEEP_LINK',
  bookingUrl: 'https://m.uber.com/ul/?action=setPickup&pickup[latitude]=1&dropoff[latitude]=2',
  appStoreUrls: {
    ios: 'https://apps.apple.com/de/app/id368677368',
    android: 'https://play.google.com/store/apps/details?id=com.ubercab',
  },
};

describe('launchPlan', () => {
  it('tries the booking link, then the platform store page', () => {
    expect(launchPlan(base, 'ios')).toEqual([base.bookingUrl, base.appStoreUrls?.ios]);
    expect(launchPlan(base, 'android')).toEqual([base.bookingUrl, base.appStoreUrls?.android]);
  });

  it('treats a DEEP_LINK quote like any other: route link first', () => {
    expect(launchPlan(uber, 'android')).toEqual([uber.bookingUrl, uber.appStoreUrls?.android]);
  });

  it('drops unsafe and missing urls and duplicates', () => {
    const unsafe = {
      ...base,
      bookingUrl: 'javascript:alert(1)',
      appStoreUrls: { ios: 'http://insecure.example/', android: base.appStoreUrls!.android },
    };
    expect(launchPlan(unsafe, 'ios')).toEqual([]);
    expect(launchPlan(unsafe, 'android')).toEqual([base.appStoreUrls?.android]);
    const dup = { ...base, bookingUrl: base.appStoreUrls!.ios };
    expect(launchPlan(dup, 'ios')).toEqual([base.appStoreUrls?.ios]);
    expect(launchPlan({ ...base, bookingUrl: null, appStoreUrls: undefined }, 'ios')).toEqual([]);
  });

  it('uses the web url alone on other platforms', () => {
    expect(launchPlan(base, 'web')).toEqual([base.bookingUrl]);
  });
});

describe('openFirstAvailable', () => {
  it('stops at the first url that opens', async () => {
    const open = vi.fn().mockResolvedValue(undefined);
    expect(await openFirstAvailable(['a', 'b'], open)).toBe('a');
    expect(open).toHaveBeenCalledTimes(1);
  });

  it('falls back to the next url when opening fails', async () => {
    const open = vi.fn().mockRejectedValueOnce(new Error('no app')).mockResolvedValue(undefined);
    expect(await openFirstAvailable(['a', 'b'], open)).toBe('b');
  });

  it('returns null when nothing opens or the plan is empty', async () => {
    const open = vi.fn().mockRejectedValue(new Error('x'));
    expect(await openFirstAvailable(['a', 'b'], open)).toBeNull();
    expect(await openFirstAvailable([], open)).toBeNull();
  });
});
