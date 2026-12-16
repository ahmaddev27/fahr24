import { BadGatewayException, Inject, Injectable, Logger } from '@nestjs/common';
import type {
  Coordinates,
  RouteEstimateRequest,
  RouteEstimateResponse,
  RouteEstimateSource,
} from '@fahr24/contracts';
import { MAPS_GATEWAY } from '../maps/maps.tokens';
import type { MapsGateway } from '../maps/maps.types';
import { ROUTE_ESTIMATE_CACHE_TTL_MS, ROUTE_ESTIMATE_SOURCE } from './routes.tokens';
import { TtlCache } from './ttl-cache';

/** 4 decimals is about 11 m: close enough that the same route shares a cache entry. */
const COORDINATE_DECIMALS = 4;

const round = (n: number) => n.toFixed(COORDINATE_DECIMALS);
const point = (c: Coordinates) => round(c.lat) + ',' + round(c.lng);

/** Derived for lookup only; never log it, it encodes coordinates. */
export function cacheKey(origin: Coordinates, destination: Coordinates): string {
  return point(origin) + '>' + point(destination);
}

@Injectable()
export class RouteEstimateService {
  private readonly logger = new Logger(RouteEstimateService.name);
  private readonly cache: TtlCache<RouteEstimateResponse>;

  constructor(
    @Inject(MAPS_GATEWAY) private readonly maps: MapsGateway,
    @Inject(ROUTE_ESTIMATE_SOURCE) private readonly source: RouteEstimateSource,
    @Inject(ROUTE_ESTIMATE_CACHE_TTL_MS) ttlMs: number,
  ) {
    this.cache = new TtlCache<RouteEstimateResponse>(ttlMs);
  }

  async estimate({ origin, destination }: RouteEstimateRequest): Promise<RouteEstimateResponse> {
    const key = cacheKey(origin, destination);
    const cached = this.cache.get(key);
    if (cached) return cached;
    const result = await this.fetchFromGateway(origin, destination);
    this.cache.set(key, result);
    return result;
  }

  private async fetchFromGateway(
    origin: Coordinates,
    destination: Coordinates,
  ): Promise<RouteEstimateResponse> {
    try {
      const route = await this.maps.estimateRoute(origin, destination);
      return { ...route, source: this.source, retrievedAt: new Date().toISOString() };
    } catch (error) {
      this.logger.warn('Route estimate failed type=' + (error as Error)?.name);
      throw new BadGatewayException({
        code: 'ROUTE_UNAVAILABLE',
        message: 'Route estimate is currently unavailable',
      });
    }
  }
}
