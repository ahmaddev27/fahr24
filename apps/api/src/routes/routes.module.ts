import { Module } from '@nestjs/common';
import type { RouteEstimateSource } from '@fahr24/contracts';
import { APP_CONFIG } from '../config/config.module';
import type { Env } from '../config/env';
import { MapsModule } from '../maps/maps.module';
import { PricingLimitModule } from '../pricing-limit/pricing-limit.module';
import { RouteEstimateService } from './route-estimate.service';
import { RoutesController } from './routes.controller';
import { ROUTE_ESTIMATE_CACHE_TTL_MS, ROUTE_ESTIMATE_SOURCE } from './routes.tokens';

/** Mirrors buildMapsGateway: a Google key means the Google gateway is in use. */
export function routeSource(env: Env): RouteEstimateSource {
  return env.GOOGLE_MAPS_API_KEY?.trim() ? 'GOOGLE_MAPS' : 'IN_MEMORY';
}

export const DEFAULT_ROUTE_CACHE_TTL_SECONDS = 60;

@Module({
  imports: [MapsModule, PricingLimitModule],
  controllers: [RoutesController],
  providers: [
    RouteEstimateService,
    { provide: ROUTE_ESTIMATE_SOURCE, useFactory: routeSource, inject: [APP_CONFIG] },
    {
      provide: ROUTE_ESTIMATE_CACHE_TTL_MS,
      useFactory: (env: Env) =>
        (env.ROUTE_ESTIMATE_CACHE_TTL_SECONDS ?? DEFAULT_ROUTE_CACHE_TTL_SECONDS) * 1000,
      inject: [APP_CONFIG],
    },
  ],
  exports: [RouteEstimateService],
})
export class RoutesModule {}
