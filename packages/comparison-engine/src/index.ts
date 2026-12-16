import type { Fare, Quote } from '@fahr24/contracts';

// The engine only orders what providers returned. It never fabricates
// prices or ETAs: missing values stay null and sort last.

export type SortBy = 'price' | 'pickupEta';

function fareAmountCents(fare: Fare): number {
  if (fare.kind === 'FIXED') return fare.minAmountCents;
  return (fare.minAmountCents + fare.maxAmountCents) / 2;
}

export function comparisonAmountCents(quote: Quote): number | null {
  return quote.fare === null ? null : fareAmountCents(quote.fare);
}

function sortByNullableKey(
  quotes: readonly Quote[],
  key: (quote: Quote) => number | null,
): Quote[] {
  return quotes
    .map((quote, index) => ({ quote, index, value: key(quote) }))
    .sort((a, b) => {
      if (a.value === null && b.value === null) return a.index - b.index;
      if (a.value === null) return 1;
      if (b.value === null) return -1;
      return a.value - b.value || a.index - b.index;
    })
    .map((entry) => entry.quote);
}

export function sortByPrice(quotes: readonly Quote[]): Quote[] {
  return sortByNullableKey(quotes, comparisonAmountCents);
}

export function sortByPickupEta(quotes: readonly Quote[]): Quote[] {
  return sortByNullableKey(quotes, (quote) => quote.pickupEtaMinutes);
}

export function sortQuotes(quotes: readonly Quote[], sortBy: SortBy): Quote[] {
  return sortBy === 'price' ? sortByPrice(quotes) : sortByPickupEta(quotes);
}
