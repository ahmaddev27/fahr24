import { CompareResponse, ErrorEnvelope, type CompareRequest } from '@fahr24/contracts';
import { getApiBaseUrl } from '../config/env';

export const DEFAULT_TIMEOUT_MS = 15_000;

/** User-facing failure categories; each maps to an i18n message. Carries no request or response content. */
export type ApiErrorKind =
  'network' | 'timeout' | 'validation' | 'rateLimited' | 'server' | 'invalidResponse';

export type CompareResult =
  | { status: 'success'; response: CompareResponse }
  | { status: 'empty'; response: CompareResponse }
  | { status: 'error'; kind: ApiErrorKind };

export type CompareState = { status: 'loading' } | CompareResult;

export interface ApiClientOptions {
  baseUrl: string | (() => string);
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
  /** Returns the current Fahr24 access token, or null when signed out. */
  getAccessToken?: () => string | null;
}

export interface ApiClient {
  compare(request: CompareRequest): Promise<CompareResult>;
}

/** Adds the Bearer header only while a token exists; signed-out calls stay anonymous. */
export function withAuthorization(
  headers: Record<string, string>,
  accessToken: string | null | undefined,
): Record<string, string> {
  return accessToken ? { ...headers, authorization: `Bearer ${accessToken}` } : headers;
}

export class TimeoutSignal extends Error {}

function failure(kind: ApiErrorKind): CompareResult {
  return { status: 'error', kind };
}

export async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

async function interpret(response: Response): Promise<CompareResult> {
  const body = await readJson(response);
  if (response.status === 400) {
    return ErrorEnvelope.safeParse(body).success
      ? failure('validation')
      : failure('invalidResponse');
  }
  if (response.status === 429) return failure('rateLimited');
  if (!response.ok) return failure('server');
  const parsed = CompareResponse.safeParse(body);
  if (!parsed.success) return failure('invalidResponse');
  const status = parsed.data.options.length === 0 ? 'empty' : 'success';
  return { status, response: parsed.data };
}

/** Rejects with TimeoutSignal and aborts the request, even if fetch ignores the abort signal. */
export async function withTimeout<T>(
  timeoutMs: number,
  run: (signal: AbortSignal) => Promise<T>,
): Promise<T> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new TimeoutSignal());
    }, timeoutMs);
  });
  try {
    return await Promise.race([run(controller.signal), timeout]);
  } finally {
    clearTimeout(timer);
  }
}

/** Never rejects: every failure resolves to an error result with a friendly category. */
export function createApiClient(options: ApiClientOptions): ApiClient {
  const { baseUrl, timeoutMs = DEFAULT_TIMEOUT_MS, fetchImpl = fetch, getAccessToken } = options;
  // Resolved per call so a misconfigured URL becomes an error state, not a crash.
  const resolveBase = () => (typeof baseUrl === 'function' ? baseUrl() : baseUrl);
  return {
    async compare(request) {
      try {
        return await withTimeout(timeoutMs, async (signal) => {
          const response = await fetchImpl(`${resolveBase()}/v1/quotes/compare`, {
            method: 'POST',
            headers: withAuthorization(
              { 'content-type': 'application/json', accept: 'application/json' },
              getAccessToken?.(),
            ),
            body: JSON.stringify(request),
            // The DOM and React Native AbortSignal types differ; the runtime object is the same.
            signal: signal as unknown as RequestInit['signal'],
          });
          return interpret(response);
        });
      } catch (error) {
        return failure(error instanceof TimeoutSignal ? 'timeout' : 'network');
      }
    },
  };
}

export function getApiClient(): ApiClient {
  return createApiClient({ baseUrl: getApiBaseUrl });
}
