import type { CompareResponse, Quote } from '@fahr24/contracts';

/** Upper bound so a misbehaving server cannot grow the store without limit. */
export const MAX_STORED_QUOTES = 50;

interface Snapshot {
  requestId: string;
  quotes: ReadonlyMap<string, Quote>;
}

let snapshot: Snapshot | null = null;

/**
 * Keeps only the quotes of the most recent compare response. The offer screen
 * looks quotes up by id here, so a deep link can never carry quote data (F-03).
 */
export function rememberCompare(response: CompareResponse): void {
  const quotes = new Map<string, Quote>();
  for (const quote of response.options.slice(0, MAX_STORED_QUOTES)) {
    quotes.set(quote.quoteId, quote);
  }
  snapshot = { requestId: response.requestId, quotes };
}

/** Null for anything not in the latest response: forged, stale or after an app restart. */
export function findQuote(quoteId: unknown): Quote | null {
  if (typeof quoteId !== 'string' || quoteId === '') return null;
  return snapshot?.quotes.get(quoteId) ?? null;
}

export function currentRequestId(): string | null {
  return snapshot?.requestId ?? null;
}

export function clearOfferStore(): void {
  snapshot = null;
}
