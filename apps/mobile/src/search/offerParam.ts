import type { Quote } from '@fahr24/contracts';
import { currentRequestId, findQuote } from './offerStore';

/** Reads the quote id from route params; only a single non-empty string counts. */
export function quoteIdParam(value: string | string[] | undefined): string | null {
  if (typeof value !== 'string' || value === '') return null;
  return value;
}

/** Same strictness for the id of the search that produced the quote. */
export function requestIdParam(value: string | string[] | undefined): string | null {
  return quoteIdParam(value);
}

/**
 * Quote ids repeat across searches, so an id alone is ambiguous: the quote is shown
 * only when it belongs to the search the stored snapshot came from.
 */
export function resolveOffer(
  id: string | string[] | undefined,
  requestId: string | string[] | undefined,
): Quote | null {
  const wanted = requestIdParam(requestId);
  if (wanted === null || wanted !== currentRequestId()) return null;
  return findQuote(quoteIdParam(id));
}
