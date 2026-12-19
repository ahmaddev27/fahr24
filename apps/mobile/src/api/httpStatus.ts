import type { ApiErrorKind } from './client';

const BASE_KINDS: Readonly<Record<number, ApiErrorKind>> = {
  400: 'validation',
  429: 'rateLimited',
};

/** Statuses every authenticated client treats as "sign in again". */
export const UNAUTHORIZED_KINDS = { 401: 'unauthorized', 403: 'unauthorized' } as const;

/**
 * Single status-to-failure mapping shared by all API clients. Client-specific
 * codes come in as `extra` and win over the base map; anything unknown is `server`.
 * Never reads the response body.
 */
export function kindForStatus<K extends string = never>(
  status: number,
  extra: Readonly<Record<number, K>> = {},
): K | ApiErrorKind {
  return extra[status] ?? BASE_KINDS[status] ?? 'server';
}
