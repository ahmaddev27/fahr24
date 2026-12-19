/** Variants of the shared error screen; each maps to `states.<variant>` i18n copy. */
export type ErrorVariant =
  | 'offline'
  | 'timeout'
  | 'server'
  | 'validation'
  | 'invalidResponse'
  | 'unauthorized'
  | 'labelTaken'
  | 'limitReached'
  | 'rateLimited'
  | 'disabled'
  | 'notFound'
  | 'providerUnavailable'
  | 'providerFailed'
  | 'browserFailed'
  | 'cancelled'
  | 'generic';

export interface ErrorStateView {
  variant: ErrorVariant;
  retryable: boolean;
}

const BY_KIND: Readonly<Record<string, ErrorStateView>> = {
  // Offline is derived from the client's 'network' kind; no connectivity library is used.
  network: { variant: 'offline', retryable: true },
  timeout: { variant: 'timeout', retryable: true },
  server: { variant: 'server', retryable: true },
  invalidResponse: { variant: 'invalidResponse', retryable: true },
  validation: { variant: 'validation', retryable: false },
  unauthorized: { variant: 'unauthorized', retryable: false },
  labelTaken: { variant: 'labelTaken', retryable: false },
  limitReached: { variant: 'limitReached', retryable: false },
  rateLimited: { variant: 'rateLimited', retryable: false },
  disabled: { variant: 'disabled', retryable: false },
  notFound: { variant: 'notFound', retryable: false },
  providerUnavailable: { variant: 'providerUnavailable', retryable: false },
  providerFailed: { variant: 'providerFailed', retryable: true },
  browserFailed: { variant: 'browserFailed', retryable: true },
  cancelled: { variant: 'cancelled', retryable: false },
};

const FALLBACK: ErrorStateView = { variant: 'generic', retryable: true };

// Transport kinds share one variant each; actionable kinds keep their own recovery copy.
/** Maps any failure kind to a view; unknown kinds never leak their text to the user. */
export function describeErrorState(kind: string): ErrorStateView {
  return Object.hasOwn(BY_KIND, kind) ? BY_KIND[kind]! : FALLBACK;
}

/** Returns the handler to call on retry, or null when retrying makes no sense. */
export function retryAction(kind: string, onRetry: (() => void) | undefined): (() => void) | null {
  return onRetry && describeErrorState(kind).retryable ? onRetry : null;
}
