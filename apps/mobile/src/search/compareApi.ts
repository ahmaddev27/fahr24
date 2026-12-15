import { CompareResponse, type CompareRequest } from '@fahr24/contracts';
import { getApiBaseUrl } from '../config/env';

export class CompareError extends Error {}

/**
 * Minimal call to POST /v1/quotes/compare. F24-010 replaces this with the typed API client.
 * Errors deliberately carry no request or response content (coordinates are personal data).
 */
export async function fetchCompare(request: CompareRequest): Promise<CompareResponse> {
  let response: Response;
  try {
    response = await fetch(`${getApiBaseUrl()}/v1/quotes/compare`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify(request),
    });
  } catch {
    throw new CompareError('network');
  }
  if (!response.ok) throw new CompareError(`http ${response.status}`);
  const parsed = CompareResponse.safeParse(await response.json().catch(() => null));
  if (!parsed.success) throw new CompareError('invalid response');
  return parsed.data;
}
