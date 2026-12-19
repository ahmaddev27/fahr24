import { z } from 'zod';
import { Coordinates } from './coordinates';

export const RouteEstimateRequest = z.object({
  origin: Coordinates,
  destination: Coordinates,
});
export type RouteEstimateRequest = z.infer<typeof RouteEstimateRequest>;

/** Distance and duration of the searched trip, as shown on the mobile route card. */
export const RouteSummary = z.object({
  distanceMeters: z.number().int().nonnegative(),
  durationSeconds: z.number().int().nonnegative(),
});
export type RouteSummary = z.infer<typeof RouteSummary>;

export const RouteEstimateSource = z.enum(['GOOGLE_MAPS', 'IN_MEMORY']);
export type RouteEstimateSource = z.infer<typeof RouteEstimateSource>;

export const RouteEstimateResponse = z.object({
  distanceMeters: z.number().int().nonnegative(),
  durationSeconds: z.number().int().nonnegative(),
  source: RouteEstimateSource,
  retrievedAt: z.string().datetime({ offset: true }),
});
export type RouteEstimateResponse = z.infer<typeof RouteEstimateResponse>;
