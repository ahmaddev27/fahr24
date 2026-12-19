import { DataExport } from '@fahr24/contracts';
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

export type GdprErrorKind = ApiErrorKind | 'unauthorized';

export type ExportResult =
  { status: 'success'; data: DataExport } | { status: 'error'; kind: GdprErrorKind };

export interface GdprClient {
  exportData(): Promise<ExportResult>;
}

const failure = (kind: GdprErrorKind): ExportResult => ({ status: 'error', kind });

async function interpret(response: Response): Promise<ExportResult> {
  if (!response.ok) return failure(kindForStatus(response.status, UNAUTHORIZED_KINDS));
  const parsed = DataExport.safeParse(await readJson(response));
  return parsed.success ? { status: 'success', data: parsed.data } : failure('invalidResponse');
}

/** Never rejects. The export body (profile, favorites, audit) is never logged or retained here. */
export function createGdprClient(options: ApiClientOptions): GdprClient {
  const { baseUrl, timeoutMs = DEFAULT_TIMEOUT_MS, fetchImpl = fetch, getAccessToken } = options;
  const resolveBase = () => (typeof baseUrl === 'function' ? baseUrl() : baseUrl);
  return {
    async exportData() {
      try {
        return await withTimeout(timeoutMs, async (signal) => {
          const response = await fetchImpl(`${resolveBase()}/v1/me/export`, {
            method: 'GET',
            headers: withAuthorization({ accept: 'application/json' }, getAccessToken?.()),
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

export function getGdprClient(getAccessToken: () => string | null): GdprClient {
  return createGdprClient({ baseUrl: getApiBaseUrl, getAccessToken });
}
