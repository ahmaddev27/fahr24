import type { Coordinates } from '@fahr24/contracts';
import { MapsGatewayError } from './maps.types';
import type {
  AutocompleteRequest,
  MapsGateway,
  PlaceDetailsRequest,
  PlacePrediction,
  RouteEstimate,
} from './maps.types';

const PLACES: ReadonlyArray<PlacePrediction & { location: Coordinates }> = [
  {
    placeId: 'fake-alexanderplatz',
    description: 'Alexanderplatz, Berlin',
    location: { lat: 52.5219, lng: 13.4132 },
  },
  {
    placeId: 'fake-hauptbahnhof',
    description: 'Berlin Hauptbahnhof, Berlin',
    location: { lat: 52.5251, lng: 13.3694 },
  },
  {
    placeId: 'fake-ber-airport',
    description: 'Flughafen BER, Schoenefeld',
    location: { lat: 52.3667, lng: 13.5033 },
  },
];
const EARTH_RADIUS_M = 6_371_000;
const ROAD_FACTOR = 1.3;
const AVG_SPEED_MPS = 8.3; // about 30 km/h urban

const toRad = (deg: number) => (deg * Math.PI) / 180;

function haversineMeters(a: Coordinates, b: Coordinates): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
}

/** Deterministic fake for dev and tests; never touches the network. */
export class InMemoryMapsGateway implements MapsGateway {
  async autocomplete({ query }: AutocompleteRequest): Promise<PlacePrediction[]> {
    const needle = query.trim().toLowerCase();
    if (!needle) return [];
    return PLACES.filter((p) => p.description.toLowerCase().includes(needle)).map(
      ({ placeId, description }) => ({ placeId, description }),
    );
  }

  async placeDetails({ placeId }: PlaceDetailsRequest): Promise<Coordinates> {
    const place = PLACES.find((p) => p.placeId === placeId);
    if (!place) throw new MapsGatewayError('placeDetails', 404);
    return { ...place.location };
  }

  async estimateRoute(origin: Coordinates, destination: Coordinates): Promise<RouteEstimate> {
    const distanceMeters = Math.round(haversineMeters(origin, destination) * ROAD_FACTOR);
    return { distanceMeters, durationSeconds: Math.round(distanceMeters / AVG_SPEED_MPS) };
  }
}
