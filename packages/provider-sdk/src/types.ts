import type { Coordinates, Quote } from '@fahr24/contracts';

export type ProviderId = 'uber' | 'bolt' | 'freenow' | 'taxi' | 'demo';

export interface ProviderCapabilities {
  liveQuotes: boolean;
  pickupEta: boolean;
  fareEstimate: boolean;
  deepLink: boolean;
}

export interface QuoteInput {
  pickup: Coordinates;
  destination: Coordinates;
}

export interface QuoteProvider {
  readonly id: ProviderId;
  capabilities(): ProviderCapabilities;
  quote(input: QuoteInput): Promise<Quote[]>;
}
