import { Coordinates as CoordinatesSchema, type Coordinates } from '@fahr24/contracts';
import { MapsGatewayError } from './maps.types';
import type {
  AutocompleteRequest,
  MapsGateway,
  PlaceDetailsRequest,
  PlacePrediction,
  RouteEstimate,
} from './maps.types';

/**
 * Thin client over Google public HTTP APIs. Docs:
 * - Place Autocomplete (New): https://developers.google.com/maps/documentation/places/web-service/place-autocomplete
 * - Place Details (New): https://developers.google.com/maps/documentation/places/web-service/place-details
 * - Routes API computeRoutes: https://developers.google.com/maps/documentation/routes/compute_route_directions
 * The key is server-side only. Errors never include request data, so nothing sensitive is logged.
 */
const PLACES_BASE = 'https://places.googleapis.com/v1';
const ROUTES_URL = 'https://routes.googleapis.com/directions/v2:computeRoutes';

type FetchFn = typeof fetch;

/** Upper bound for one Google call; a stalled upstream must not hold sockets open. */
export const MAPS_REQUEST_TIMEOUT_MS = 5000;

export class GoogleMapsGateway implements MapsGateway {
  constructor(
    private readonly apiKey: string,
    private readonly fetchFn: FetchFn = fetch,
    private readonly timeoutMs: number = MAPS_REQUEST_TIMEOUT_MS,
  ) {}

  async autocomplete({ query, sessionToken }: AutocompleteRequest): Promise<PlacePrediction[]> {
    const data = await this.call<{
      suggestions?: Array<{ placePrediction?: { placeId: string; text?: { text: string } } }>;
    }>('autocomplete', PLACES_BASE + '/places:autocomplete', {
      method: 'POST',
      body: JSON.stringify({ input: query, sessionToken }),
    });
    const suggestions: Array<{ placePrediction?: { placeId: string; text?: { text: string } } }> =
      data.suggestions ?? [];
    return suggestions.flatMap((s) =>
      s.placePrediction?.text
        ? [{ placeId: s.placePrediction.placeId, description: s.placePrediction.text.text }]
        : [],
    );
  }

  async placeDetails({ placeId, sessionToken }: PlaceDetailsRequest): Promise<Coordinates> {
    const url =
      PLACES_BASE +
      '/places/' +
      encodeURIComponent(placeId) +
      '?sessionToken=' +
      encodeURIComponent(sessionToken);
    const data = await this.call<{ location?: { latitude?: number; longitude?: number } }>(
      'placeDetails',
      url,
      { method: 'GET' },
      'location',
    );
    const parsed = CoordinatesSchema.safeParse({
      lat: data.location?.latitude,
      lng: data.location?.longitude,
    });
    if (!parsed.success) throw new MapsGatewayError('placeDetails');
    return parsed.data;
  }

  async estimateRoute(origin: Coordinates, destination: Coordinates): Promise<RouteEstimate> {
    const waypoint = (c: Coordinates) => ({
      location: { latLng: { latitude: c.lat, longitude: c.lng } },
    });
    const data = await this.call<{
      routes?: Array<{ distanceMeters?: number; duration?: string }>;
    }>(
      'estimateRoute',
      ROUTES_URL,
      {
        method: 'POST',
        body: JSON.stringify({
          origin: waypoint(origin),
          destination: waypoint(destination),
          travelMode: 'DRIVE',
        }),
      },
      'routes.distanceMeters,routes.duration',
    );
    const route = data.routes?.[0];
    const seconds = Number.parseInt(String(route?.duration ?? ''), 10); // format: "123s"
    if (!route || typeof route.distanceMeters !== 'number' || Number.isNaN(seconds)) {
      throw new MapsGatewayError('estimateRoute');
    }
    return { distanceMeters: route.distanceMeters, durationSeconds: seconds };
  }

  private async call<T>(
    operation: string,
    url: string,
    init: RequestInit,
    fieldMask?: string,
  ): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': this.apiKey,
    };
    if (fieldMask) headers['X-Goog-FieldMask'] = fieldMask;
    let response: Response;
    try {
      response = await this.fetchFn(url, {
        ...init,
        headers,
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch {
      throw new MapsGatewayError(operation);
    }
    if (!response.ok) throw new MapsGatewayError(operation, response.status);
    return (await response.json()) as T;
  }
}
