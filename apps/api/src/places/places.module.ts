import { Module } from "@nestjs/common";
import { APP_CONFIG } from "../config/config.module";
import type { Env } from "../config/env";
import { MapsModule } from "../maps/maps.module";
import { PlacesController } from "./places.controller";
import { PLACES_RATE_LIMITER } from "./places.tokens";
import { PlacesService } from "./places.service";
import { PlacesRateLimitGuard } from "./rate-limit.guard";
import { FixedWindowRateLimiter } from "./rate-limiter";

export function buildPlacesLimiter(env: Env): FixedWindowRateLimiter {
  return new FixedWindowRateLimiter({
    maxRequests: env.PLACES_RATE_LIMIT_MAX ?? 60,
    windowMs: (env.PLACES_RATE_LIMIT_WINDOW_SECONDS ?? 60) * 1000,
  });
}

@Module({
  imports: [MapsModule],
  controllers: [PlacesController],
  providers: [
    PlacesService,
    PlacesRateLimitGuard,
    { provide: PLACES_RATE_LIMITER, useFactory: buildPlacesLimiter, inject: [APP_CONFIG] },
  ],
})
export class PlacesModule {}
