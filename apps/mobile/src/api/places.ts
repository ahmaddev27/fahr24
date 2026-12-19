import {
  PlaceDetailsResponse,
  PlacesAutocompleteResponse,
  type Coordinates,
  type PlaceDetailsRequest,
  type PlacePredictionDto,
  type PlacesAutocompleteRequest,
} from '@fahr24/contracts';
import { getApiBaseUrl } from '../config/env';
import {
  DEFAULT_TIMEOUT_MS,
  TimeoutSignal,
  readJson,
  withTimeout,
  type ApiClientOptions,
  type ApiErrorKind,
} from './client';
import { kindForStatus } from './httpStatus';

export type AutocompleteResult =
  | { status: 'success'; predictions: PlacePredictionDto[] }
  | { status: 'empty' }
  | { status: 'error'; kind: ApiErrorKind };

export type PlaceDetailsResult =
  { status: 'success'; location: Coordinates } | { status: 'error'; kind: ApiErrorKind };

export interface PlacesClient {
  autocomplete(request: PlacesAutocompleteRequest): Promise<AutocompleteResult>;
  placeDetails(request: PlaceDetailsRequest): Promise<PlaceDetailsResult>;
}

type Failure = { status: 'error'; kind: ApiErrorKind };

const failure = (kind: ApiErrorKind): Failure => ({ status: 'error', kind });

/** Maps an HTTP failure to a category without reading or retaining the body. */
function httpFailure(status: number): Failure {
  return failure(kindForStatus(status));
}

async function interpretAutocomplete(response: Response): Promise<AutocompleteResult> {
  if (!response.ok) return httpFailure(response.status);
  const parsed = PlacesAutocompleteResponse.safeParse(await readJson(response));
  if (!parsed.success) return failure('invalidResponse');
  const { predictions } = parsed.data;
  return predictions.length === 0 ? { status: 'empty' } : { status: 'success', predictions };
}

async function interpretDetails(response: Response): Promise<PlaceDetailsResult> {
  if (!response.ok) return httpFailure(response.status);
  const parsed = PlaceDetailsResponse.safeParse(await readJson(response));
  if (!parsed.success) return failure('invalidResponse');
  return { status: 'success', location: parsed.data.location };
}

/** Never rejects. Calls only our own API proxy; no Google key or Google URL exists in the app. */
export function createPlacesClient(options: ApiClientOptions): PlacesClient {
  const { baseUrl, timeoutMs = DEFAULT_TIMEOUT_MS, fetchImpl = fetch } = options;
  const resolveBase = () => (typeof baseUrl === 'function' ? baseUrl() : baseUrl);

  async function post<T>(
    path: string,
    body: unknown,
    interpret: (response: Response) => Promise<T>,
  ): Promise<T | Failure> {
    try {
      return await withTimeout(timeoutMs, async (signal) => {
        const response = await fetchImpl(`${resolveBase()}${path}`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify(body),
          signal: signal as unknown as RequestInit['signal'],
        });
        return interpret(response);
      });
    } catch (error) {
      return failure(error instanceof TimeoutSignal ? 'timeout' : 'network');
    }
  }

  return {
    autocomplete: (request) => post('/v1/places/autocomplete', request, interpretAutocomplete),
    placeDetails: (request) => post('/v1/places/details', request, interpretDetails),
  };
}

export function getPlacesClient(): PlacesClient {
  return createPlacesClient({ baseUrl: getApiBaseUrl });
}
