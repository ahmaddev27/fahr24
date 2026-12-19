/** Reads the quote id from route params; only a single non-empty string counts. */
export function quoteIdParam(value: string | string[] | undefined): string | null {
  if (typeof value !== 'string' || value === '') return null;
  return value;
}
