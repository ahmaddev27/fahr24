import type { Coordinates, Quote, RouteSummary } from '@fahr24/contracts';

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
  /** Route the orchestrator already estimated, so providers never ask the maps gateway again. */
  route?: RouteSummary;
}

export interface QuoteProvider {
  readonly id: ProviderId;
  capabilities(): ProviderCapabilities;
  quote(input: QuoteInput): Promise<Quote[]>;
}
