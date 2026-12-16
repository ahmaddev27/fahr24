import {
  AuthTokenResponse,
  MeResponse,
  type AuthProviderId,
  type SocialLoginRequest,
} from '@fahr24/contracts';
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

export type AuthErrorKind = ApiErrorKind | 'unauthorized';

export type AuthFailure = { status: 'error'; kind: AuthErrorKind };
export type LoginResult = { status: 'success'; token: AuthTokenResponse } | AuthFailure;
export type MeResult = { status: 'success'; me: MeResponse } | AuthFailure;
export type DeleteResult = { status: 'success' } | AuthFailure;

export interface AuthClient {
  login(provider: AuthProviderId, request: SocialLoginRequest): Promise<LoginResult>;
  me(): Promise<MeResult>;
  deleteAccount(): Promise<DeleteResult>;
}

const failure = (kind: AuthErrorKind): AuthFailure => ({ status: 'error', kind });

/** Maps an HTTP failure to a category without reading or retaining the body. */
function httpFailure(status: number): AuthFailure {
  if (status === 401 || status === 403) return failure('unauthorized');
  return failure(status === 400 ? 'validation' : 'server');
}

async function parseWith<T>(
  response: Response,
  schema: { safeParse(value: unknown): { success: true; data: T } | { success: false } },
): Promise<{ status: 'success'; data: T } | AuthFailure> {
  if (!response.ok) return httpFailure(response.status);
  const parsed = schema.safeParse(await readJson(response));
  return parsed.success ? { status: 'success', data: parsed.data } : failure('invalidResponse');
}

/** Never rejects. Request and response bodies (tokens, ids) are never logged or retained. */
export function createAuthClient(options: ApiClientOptions): AuthClient {
  const { baseUrl, timeoutMs = DEFAULT_TIMEOUT_MS, fetchImpl = fetch, getAccessToken } = options;
  const resolveBase = () => (typeof baseUrl === 'function' ? baseUrl() : baseUrl);

  async function send<T>(
    method: string,
    path: string,
    body: unknown,
    interpret: (response: Response) => Promise<T>,
  ): Promise<T | AuthFailure> {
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
    login: (provider, request) =>
      send('POST', `/v1/auth/${provider}`, request, async (response) => {
        const result = await parseWith(response, AuthTokenResponse);
        return result.status === 'success'
          ? { status: 'success' as const, token: result.data }
          : result;
      }),
    me: () =>
      send('GET', '/v1/me', undefined, async (response) => {
        const result = await parseWith(response, MeResponse);
        return result.status === 'success'
          ? { status: 'success' as const, me: result.data }
          : result;
      }),
    deleteAccount: () =>
      send('DELETE', '/v1/me', undefined, async (response): Promise<DeleteResult> =>
        response.ok ? { status: 'success' } : httpFailure(response.status),
      ),
  };
}

export function getAuthClient(getAccessToken: () => string | null): AuthClient {
  return createAuthClient({ baseUrl: getApiBaseUrl, getAccessToken });
}
