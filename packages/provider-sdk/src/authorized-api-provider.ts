import type { Quote } from '@fahr24/contracts';
import type { ProviderCapabilities, ProviderId, QuoteInput, QuoteProvider } from './types';

/**
 * What a signed partnership / authorized API could allow. Specification only:
 * no implementation exists and none may call undocumented or internal endpoints.
 */
export interface AuthorizedApiCapabilities {
  /** Partner agreement explicitly permits live fare/ETA quotes. Without it, fares stay null. */
  liveQuotes: boolean;
  /** Partner agreement permits booking hand-off via documented deep links or partner flows. */
  deepLinkBooking: boolean;
  /** Partner API documents a cancellation call. Never inferred from a booking flow. */
  cancellation: boolean;
}

/**
 * A QuoteProvider backed by a documented, contractually authorized partner API.
 * Implementations must return quotes carrying `source` and `retrievedAt`, must
 * never invent fares or ETAs, and must never map UNKNOWN availability to AVAILABLE.
 */
export interface AuthorizedApiProvider extends QuoteProvider {
  readonly authorizedCapabilities: AuthorizedApiCapabilities;
}

export class AuthorizedApiDisabledError extends Error {
  constructor(providerId: ProviderId) {
    super(
      `AuthorizedApiProvider "${providerId}" is disabled: no partnership authorizes API access`,
    );
    this.name = 'AuthorizedApiDisabledError';
  }
}

const NO_AUTHORIZED_CAPABILITIES: AuthorizedApiCapabilities = Object.freeze({
  liveQuotes: false,
  deepLinkBooking: false,
  cancellation: false,
});

const NO_QUOTE_CAPABILITIES: ProviderCapabilities = Object.freeze({
  liveQuotes: false,
  pickupEta: false,
  fareEstimate: false,
  deepLink: false,
});

/** Default adapter: refuses every call. Replace only once a partnership is signed and an ADR accepts it. */
export class DisabledAuthorizedApiProvider implements AuthorizedApiProvider {
  readonly authorizedCapabilities = NO_AUTHORIZED_CAPABILITIES;

  constructor(readonly id: ProviderId) {}

  capabilities(): ProviderCapabilities {
    return NO_QUOTE_CAPABILITIES;
  }

  quote(_input: QuoteInput): Promise<Quote[]> {
    return Promise.reject(new AuthorizedApiDisabledError(this.id));
  }
}
