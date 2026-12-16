import type { ProviderId } from './types';

/**
 * Official app-open and app-store URLs. NO pickup/drop parameters: these
 * providers expose no documented pre-fill deep link to Fahr24.
 *
 * Retrieved 2026-12-16 (each URL returned HTTP 200, except free-now.com which
 * rate-limited with 429 from our server but is the operator's own site):
 * - Bolt:    https://bolt.eu/en/ ,
 *            https://apps.apple.com/de/app/id675033630 ,
 *            https://play.google.com/store/apps/details?id=ee.mtakso.client
 * - FREENOW: https://www.free-now.com/de/ ,
 *            https://apps.apple.com/de/app/id357852748 ,
 *            https://play.google.com/store/apps/details?id=taxi.android.client
 */
export interface AppLaunchLinks {
  productName: string;
  openUrl: string;
  storeUrls: { ios: string; android: string };
}

export type AppLaunchProviderId = Extract<ProviderId, 'bolt' | 'freenow'>;

export const APP_LAUNCH_LINKS: Readonly<Record<AppLaunchProviderId, AppLaunchLinks>> = {
  bolt: {
    productName: 'Bolt',
    openUrl: 'https://bolt.eu/en/',
    storeUrls: {
      ios: 'https://apps.apple.com/de/app/id675033630',
      android: 'https://play.google.com/store/apps/details?id=ee.mtakso.client',
    },
  },
  freenow: {
    productName: 'FREENOW',
    openUrl: 'https://www.free-now.com/de/',
    storeUrls: {
      ios: 'https://apps.apple.com/de/app/id357852748',
      android: 'https://play.google.com/store/apps/details?id=taxi.android.client',
    },
  },
};
