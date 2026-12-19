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
  /**
   * Route the orchestrator already estimated, so providers never ask the maps gateway again.
   * `null` means the estimate was attempted and is unavailable (do not retry, do not invent one);
   * absent means the caller did not provide one.
   */
  route?: RouteSummary | null;
}

export interface QuoteProvider {
  readonly id: ProviderId;
  capabilities(): ProviderCapabilities;
  quote(input: QuoteInput): Promise<Quote[]>;
}
