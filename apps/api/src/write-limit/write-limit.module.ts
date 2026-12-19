import { Module } from '@nestjs/common';
import { APP_CONFIG } from '../config/config.module';
import type { Env } from '../config/env';
import { FixedWindowRateLimiter } from '../places/rate-limiter';
import { UserWriteRateLimitGuard } from './user-write-rate-limit.guard';
import { WRITE_RATE_LIMITER } from './write-limit.tokens';

export function buildWriteLimiter(env: Env): FixedWindowRateLimiter {
  return new FixedWindowRateLimiter({
    maxRequests: env.WRITE_RATE_LIMIT_MAX,
    windowMs: env.WRITE_RATE_LIMIT_WINDOW_SECONDS * 1000,
  });
}

/** One limiter instance, so every authenticated write route draws from the same per-user budget. */
@Module({
  providers: [
    UserWriteRateLimitGuard,
    { provide: WRITE_RATE_LIMITER, useFactory: buildWriteLimiter, inject: [APP_CONFIG] },
  ],
  exports: [UserWriteRateLimitGuard, WRITE_RATE_LIMITER],
})
export class WriteLimitModule {}
