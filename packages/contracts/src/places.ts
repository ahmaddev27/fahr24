import { z } from 'zod';
import { Coordinates } from './index';

/** Google Places billing session token (UUID-like); one per user typing session. */
export const PlacesSessionToken = z
  .string()
  .regex(/^[A-Za-z0-9_-]{8,128}$/, 'Invalid session token');

export const PlacesAutocompleteRequest = z.object({
  query: z.string().trim().min(1).max(200),
  sessionToken: PlacesSessionToken,
});
export type PlacesAutocompleteRequest = z.infer<typeof PlacesAutocompleteRequest>;

export const PlacePredictionDto = z.object({
  placeId: z.string(),
  description: z.string(),
});
export type PlacePredictionDto = z.infer<typeof PlacePredictionDto>;

export const PlacesSource = z.literal('MAPS_GATEWAY');

export const PlacesAutocompleteResponse = z.object({
  predictions: z.array(PlacePredictionDto),
  source: PlacesSource,
  retrievedAt: z.string().datetime({ offset: true }),
});
export type PlacesAutocompleteResponse = z.infer<typeof PlacesAutocompleteResponse>;

export const PlaceDetailsRequest = z.object({
  placeId: z.string().trim().min(1).max(256),
  sessionToken: PlacesSessionToken,
});
export type PlaceDetailsRequest = z.infer<typeof PlaceDetailsRequest>;

export const PlaceDetailsResponse = z.object({
  location: Coordinates,
  source: PlacesSource,
  retrievedAt: z.string().datetime({ offset: true }),
});
export type PlaceDetailsResponse = z.infer<typeof PlaceDetailsResponse>;
