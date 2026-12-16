import type { Coordinates } from '@fahr24/contracts';

/** Internal gateway types. Public API shapes are added with the endpoints that use them. */
export interface PlacePrediction {
  placeId: string;
  description: string;
}

export interface AutocompleteRequest {
  query: string;
  /** Google Places billing session token; one per user typing session. */
  sessionToken: string;
}

export interface PlaceDetailsRequest {
  placeId: string;
  sessionToken: string;
}

export interface RouteEstimate {
  distanceMeters: number;
  durationSeconds: number;
}

export interface MapsGateway {
  autocomplete(request: AutocompleteRequest): Promise<PlacePrediction[]>;
  placeDetails(request: PlaceDetailsRequest): Promise<Coordinates>;
  estimateRoute(origin: Coordinates, destination: Coordinates): Promise<RouteEstimate>;
}

/** Carries no coordinates, addresses or keys, so it is safe to log. */
export class MapsGatewayError extends Error {
  constructor(
    operation: string,
    readonly status?: number,
  ) {
    super('Maps gateway ' + operation + ' failed' + (status ? ' (HTTP ' + status + ')' : ''));
    this.name = 'MapsGatewayError';
  }
}
