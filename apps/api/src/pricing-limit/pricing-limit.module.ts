import { Module } from '@nestjs/common';
import { APP_CONFIG } from '../config/config.module';
import type { Env } from '../config/env';
import { FixedWindowRateLimiter } from '../places/rate-limiter';
import { PRICING_RATE_LIMITER } from './pricing-limit.tokens';
import { PricingRateLimitGuard } from './pricing-rate-limit.guard';

export const DEFAULT_ROUTES_RATE_LIMIT_MAX = 60;
export const DEFAULT_ROUTES_RATE_LIMIT_WINDOW_SECONDS = 60;

export function buildPricingLimiter(env: Env): FixedWindowRateLimiter {
  return new FixedWindowRateLimiter({
    maxRequests: env.ROUTES_RATE_LIMIT_MAX ?? DEFAULT_ROUTES_RATE_LIMIT_MAX,
    windowMs:
      (env.ROUTES_RATE_LIMIT_WINDOW_SECONDS ?? DEFAULT_ROUTES_RATE_LIMIT_WINDOW_SECONDS) * 1000,
  });
}

/** One limiter instance, shared by every module that imports this one. */
@Module({
  providers: [
    PricingRateLimitGuard,
    { provide: PRICING_RATE_LIMITER, useFactory: buildPricingLimiter, inject: [APP_CONFIG] },
  ],
  exports: [PricingRateLimitGuard, PRICING_RATE_LIMITER],
})
export class PricingLimitModule {}
