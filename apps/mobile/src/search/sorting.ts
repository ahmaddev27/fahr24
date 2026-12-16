import type { Quote } from '@fahr24/contracts';
import { sortQuotes, type SortBy } from '@fahr24/comparison-engine';

export type { SortBy };

const DEFAULT_SORT: SortBy = 'price';

export function initialSort(value: string): SortBy {
  return value === 'pickupEta' ? 'pickupEta' : DEFAULT_SORT;
}

export function toggleSort(current: SortBy): SortBy {
  return current === 'price' ? 'pickupEta' : 'price';
}

/** Unpriced options (or unknown ETAs) sort last; ordering rules live in the comparison engine. */
export function sortOptions(options: readonly Quote[], sortBy: SortBy): Quote[] {
  return sortQuotes(options, sortBy);
}

/** Null when the quote has no fare: the card shows 'no price' and no kind label. */
export function kindLabelKey(quote: Pick<Quote, 'fare'>): string | null {
  return quote.fare ? `results.kind.${quote.fare.kind}` : null;
}
