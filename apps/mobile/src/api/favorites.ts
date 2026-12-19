import { Favorite, FavoritesListResponse, type FavoriteInput } from '@fahr24/contracts';
import { getApiBaseUrl } from '../config/env';
import {
  DEFAULT_TIMEOUT_MS,
  TimeoutSignal,
  readJson,
  withAuthorization,
  withTimeout,
  type ApiClientOptions,
  type ApiErrorKind,
} from './client';

export type FavoritesErrorKind =
  | ApiErrorKind
  | 'unauthorized'
  | 'labelTaken'
  | 'limitReached'
  | 'rateLimited'
  | 'disabled'
  | 'notFound';

export type FavoritesFailure = { status: 'error'; kind: FavoritesErrorKind };
export type ListFavoritesResult = { status: 'success'; favorites: Favorite[] } | FavoritesFailure;
export type FavoriteResult = { status: 'success'; favorite: Favorite } | FavoritesFailure;
export type RemoveFavoriteResult = { status: 'success' } | FavoritesFailure;

export interface FavoritesClient {
  list(): Promise<ListFavoritesResult>;
  create(input: FavoriteInput): Promise<FavoriteResult>;
  update(id: string, input: FavoriteInput): Promise<FavoriteResult>;
  remove(id: string): Promise<RemoveFavoriteResult>;
}

const failure = (kind: FavoritesErrorKind): FavoritesFailure => ({ status: 'error', kind });

const STATUS_KINDS: Record<number, FavoritesErrorKind> = {
  400: 'validation',
  401: 'unauthorized',
  403: 'unauthorized',
  404: 'notFound',
  409: 'labelTaken',
  422: 'limitReached',
  429: 'rateLimited',
  503: 'disabled',
};

/** Maps an HTTP failure to a category without reading or retaining the body. */
function httpFailure(status: number): FavoritesFailure {
  return failure(STATUS_KINDS[status] ?? 'server');
}

async function parseWith<T>(
  response: Response,
  schema: { safeParse(value: unknown): { success: true; data: T } | { success: false } },
): Promise<{ status: 'success'; data: T } | FavoritesFailure> {
  if (!response.ok) return httpFailure(response.status);
  const parsed = schema.safeParse(await readJson(response));
  return parsed.success ? { status: 'success', data: parsed.data } : failure('invalidResponse');
}

async function toFavorite(response: Response): Promise<FavoriteResult> {
  const result = await parseWith(response, Favorite);
  return result.status === 'success' ? { status: 'success', favorite: result.data } : result;
}

/** Never rejects. Request and response bodies (names, coordinates, tokens) are never logged or retained. */
export function createFavoritesClient(options: ApiClientOptions): FavoritesClient {
  const { baseUrl, timeoutMs = DEFAULT_TIMEOUT_MS, fetchImpl = fetch, getAccessToken } = options;
  const resolveBase = () => (typeof baseUrl === 'function' ? baseUrl() : baseUrl);

  async function send<T>(
    method: string,
    path: string,
    body: unknown,
    interpret: (response: Response) => Promise<T>,
  ): Promise<T | FavoritesFailure> {
    try {
      return await withTimeout(timeoutMs, async (signal) => {
        const base = { accept: 'application/json' };
        const headers = body === undefined ? base : { ...base, 'content-type': 'application/json' };
        const response = await fetchImpl(`${resolveBase()}${path}`, {
          method,
          headers: withAuthorization(headers, getAccessToken?.()),
          body: body === undefined ? undefined : JSON.stringify(body),
          signal: signal as unknown as RequestInit['signal'],
        });
        return interpret(response);
      });
    } catch (error) {
      return failure(error instanceof TimeoutSignal ? 'timeout' : 'network');
    }
  }

  return {
    list: () =>
      send('GET', '/v1/favorites', undefined, async (response): Promise<ListFavoritesResult> => {
        const result = await parseWith(response, FavoritesListResponse);
        return result.status === 'success'
          ? { status: 'success', favorites: result.data.favorites }
          : result;
      }),
    create: (input) => send('POST', '/v1/favorites', input, toFavorite),
    update: (id, input) =>
      send('PUT', `/v1/favorites/${encodeURIComponent(id)}`, input, toFavorite),
    remove: (id) =>
      send(
        'DELETE',
        `/v1/favorites/${encodeURIComponent(id)}`,
        undefined,
        async (response): Promise<RemoveFavoriteResult> =>
          response.ok ? { status: 'success' } : httpFailure(response.status),
      ),
  };
}

export function getFavoritesClient(getAccessToken: () => string | null): FavoritesClient {
  return createFavoritesClient({ baseUrl: getApiBaseUrl, getAccessToken });
}
