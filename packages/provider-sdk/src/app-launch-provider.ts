import type { Quote } from '@fahr24/contracts';
import { APP_LAUNCH_LINKS, type AppLaunchProviderId } from './app-launch-links';
import type { ProviderCapabilities, QuoteInput, QuoteProvider } from './types';

const DISCLAIMER = 'No live price or availability. Opens the app; enter your trip there.';

/** Surfaces "open the provider's app (or its store page)" with no pre-fill and no invented data. */
export class AppLaunchProvider implements QuoteProvider {
  constructor(
    readonly id: AppLaunchProviderId,
    private readonly now: () => Date = () => new Date(),
  ) {}

  capabilities(): ProviderCapabilities {
    return { liveQuotes: false, pickupEta: false, fareEstimate: false, deepLink: false };
  }

  // The trip is intentionally ignored: nothing is pre-filled or sent to the provider.
  async quote(_input: QuoteInput): Promise<Quote[]> {
    const links = APP_LAUNCH_LINKS[this.id];
    return [
      {
        quoteId: `${this.id}:app-launch`,
        providerId: this.id,
        productId: 'app-launch',
        productName: links.productName,
        availability: 'UNKNOWN',
        fare: null,
        pickupEtaMinutes: null,
        tripDurationSeconds: null,
        source: 'APP_LAUNCH',
        retrievedAt: this.now().toISOString(),
        expiresAt: null,
        disclaimer: DISCLAIMER,
        bookingUrl: links.openUrl,
        appStoreUrls: links.storeUrls,
      },
    ];
  }
}

export function createAppLaunchProviders(now?: () => Date): AppLaunchProvider[] {
  return (['bolt', 'freenow'] as const).map((id) => new AppLaunchProvider(id, now));
}
