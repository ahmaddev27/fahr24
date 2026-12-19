import {
  AuthorizeResponse,
  Connection,
  ConnectionsListResponse,
  type CallbackRequest,
  type ConnectionProviderId,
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
import { kindForStatus, UNAUTHORIZED_KINDS } from './httpStatus';

export type ConnectionsErrorKind = ApiErrorKind | 'unauthorized' | 'providerUnavailable';

export type ConnectionsFailure = { status: 'error'; kind: ConnectionsErrorKind };
export type ListResult = { status: 'success'; connections: Connection[] } | ConnectionsFailure;
export type AuthorizeResult =
  { status: 'success'; authorization: AuthorizeResponse } | ConnectionsFailure;
export type ConnectResult = { status: 'success'; connection: Connection } | ConnectionsFailure;
export type DisconnectResult = { status: 'success' } | ConnectionsFailure;

export interface ConnectionsClient {
  list(): Promise<ListResult>;
  authorize(provider: ConnectionProviderId, redirectUri: string): Promise<AuthorizeResult>;
  callback(provider: ConnectionProviderId, request: CallbackRequest): Promise<ConnectResult>;
  disconnect(provider: ConnectionProviderId): Promise<DisconnectResult>;
}

const failure = (kind: ConnectionsErrorKind): ConnectionsFailure => ({ status: 'error', kind });

const STATUS_KINDS = { ...UNAUTHORIZED_KINDS, 409: 'providerUnavailable' } as const;

/** Maps an HTTP failure to a category without reading or retaining the body. */
function httpFailure(status: number): ConnectionsFailure {
  return failure(kindForStatus(status, STATUS_KINDS));
}

async function parseWith<T>(
  response: Response,
  schema: { safeParse(value: unknown): { success: true; data: T } | { success: false } },
): Promise<{ status: 'success'; data: T } | ConnectionsFailure> {
  if (!response.ok) return httpFailure(response.status);
  const parsed = schema.safeParse(await readJson(response));
  return parsed.success ? { status: 'success', data: parsed.data } : failure('invalidResponse');
}

/** Never rejects. Codes, states, authorize URLs and tokens are never logged or retained here. */
export function createConnectionsClient(options: ApiClientOptions): ConnectionsClient {
  const { baseUrl, timeoutMs = DEFAULT_TIMEOUT_MS, fetchImpl = fetch, getAccessToken } = options;
  const resolveBase = () => (typeof baseUrl === 'function' ? baseUrl() : baseUrl);

  async function send<T>(
    method: string,
    path: string,
    body: unknown,
    interpret: (response: Response) => Promise<T>,
  ): Promise<T | ConnectionsFailure> {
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
      send('GET', '/v1/connections', undefined, async (response): Promise<ListResult> => {
        const result = await parseWith(response, ConnectionsListResponse);
        return result.status === 'success'
          ? { status: 'success', connections: result.data.connections }
          : result;
      }),
    authorize: (provider, redirectUri) =>
      send(
        'POST',
        `/v1/connections/${provider}/authorize`,
        { redirectUri },
        async (response): Promise<AuthorizeResult> => {
          const result = await parseWith(response, AuthorizeResponse);
          return result.status === 'success'
            ? { status: 'success', authorization: result.data }
            : result;
        },
      ),
    callback: (provider, request) =>
      send(
        'POST',
        `/v1/connections/${provider}/callback`,
        request,
        async (response): Promise<ConnectResult> => {
          const result = await parseWith(response, Connection);
          return result.status === 'success'
            ? { status: 'success', connection: result.data }
            : result;
        },
      ),
    disconnect: (provider) =>
      send(
        'DELETE',
        `/v1/connections/${provider}`,
        undefined,
        async (response): Promise<DisconnectResult> =>
          response.ok ? { status: 'success' } : httpFailure(response.status),
      ),
  };
}

export function getConnectionsClient(getAccessToken: () => string | null): ConnectionsClient {
  return createConnectionsClient({ baseUrl: getApiBaseUrl, getAccessToken });
}
