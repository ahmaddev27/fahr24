import type { Coordinates, Quote } from '@fahr24/contracts';
import type { ProviderCapabilities, QuoteInput, QuoteProvider } from './types';

/**
 * Uber universal link, built from the official documentation (retrieved 2026-12-19):
 * https://developer.uber.com/docs/riders/ride-requests/tutorials/deep-links/introduction
 * Format: https://m.uber.com/looking?client_id=<id>&pickup=<url-encoded Location JSON>&drop[0]=<same>
 * with Location = {"latitude": float, "longitude": float}. The docs' examples use the /looking
 * path (not /ul/). The https link is used, never uber://, because the mobile app opens https only.
 * Only coordinates (and client_id when configured) are sent: addressLine1/2 are not needed to
 * pre-fill and would put addresses into the URL. The URL contains coordinates: never log it.
 * No Uber API is called; no price or ETA is shown.
 */
const UBER_LINK_BASE = 'https://m.uber.com/looking';
const COORDINATE_DECIMALS = 6;
const UBER_STORE_URLS = {
  ios: 'https://apps.apple.com/de/app/id368677368',
  android: 'https://play.google.com/store/apps/details?id=com.ubercab',
};
const DISCLAIMER = 'No live price or availability. Opens Uber with your route pre-filled.';

export interface UberDeepLinkEnv {
  FAHR24_ENABLE_UBER_DEEPLINK?: string | undefined;
  UBER_CLIENT_ID?: string | undefined;
}

export interface UberDeepLinkOptions {
  clientId?: string | undefined;
  now?: () => Date;
}

// Fixed decimals: toFixed never yields exponent notation for realistic coordinates.
function encodeLocation({ lat, lng }: Coordinates): string {
  const fixed = (n: number) => n.toFixed(COORDINATE_DECIMALS);
  return encodeURIComponent(`{"latitude":${fixed(lat)},"longitude":${fixed(lng)}}`);
}

export function buildUberDeepLink(input: QuoteInput, clientId?: string): string {
  const id = clientId?.trim();
  const params = [
    ...(id ? [`client_id=${encodeURIComponent(id)}`] : []),
    `pickup=${encodeLocation(input.pickup)}`,
    `drop%5B0%5D=${encodeLocation(input.destination)}`,
  ];
  return `${UBER_LINK_BASE}?${params.join('&')}`;
}

/** Pre-fills the Uber app/web with the route. No fare, ETA or availability: those are unknown to us. */
export class UberDeepLinkProvider implements QuoteProvider {
  readonly id = 'uber' as const;
  private readonly clientId: string | undefined;
  private readonly now: () => Date;

  constructor(options: UberDeepLinkOptions = {}) {
    this.clientId = options.clientId;
    this.now = options.now ?? (() => new Date());
  }

  capabilities(): ProviderCapabilities {
    return { liveQuotes: false, pickupEta: false, fareEstimate: false, deepLink: true };
  }

  async quote(input: QuoteInput): Promise<Quote[]> {
    return [
      {
        quoteId: 'uber:deep-link',
        providerId: 'uber',
        productId: 'deep-link',
        productName: 'Uber',
        availability: 'UNKNOWN',
        fare: null,
        pickupEtaMinutes: null,
        tripDurationSeconds: null,
        source: 'DEEP_LINK',
        retrievedAt: this.now().toISOString(),
        expiresAt: null,
        disclaimer: DISCLAIMER,
        bookingUrl: buildUberDeepLink(input, this.clientId),
        appStoreUrls: UBER_STORE_URLS,
      },
    ];
  }
}

/** Off unless FAHR24_ENABLE_UBER_DEEPLINK is exactly "true". UBER_CLIENT_ID is optional. */
export function createUberDeepLinkProviderIfEnabled(
  env: UberDeepLinkEnv,
  now?: () => Date,
): UberDeepLinkProvider | undefined {
  if (env.FAHR24_ENABLE_UBER_DEEPLINK !== 'true') return undefined;
  return new UberDeepLinkProvider({ clientId: env.UBER_CLIENT_ID, ...(now ? { now } : {}) });
}
