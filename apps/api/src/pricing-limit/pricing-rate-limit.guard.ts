import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
} from '@nestjs/common';
import type { Request } from 'express';
import type { FixedWindowRateLimiter } from '../places/rate-limiter';
import { PRICING_RATE_LIMITER } from './pricing-limit.tokens';

/**
 * Limits per client IP the anonymous routes that cost paid upstream calls (route estimate, compare).
 * Both share one budget because both end in a Google Routes request. Keys are never logged.
 */
@Injectable()
export class PricingRateLimitGuard implements CanActivate {
  constructor(@Inject(PRICING_RATE_LIMITER) private readonly limiter: FixedWindowRateLimiter) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    if (this.limiter.tryConsume('ip:' + (req.ip ?? 'unknown'))) return true;
    throw new HttpException(
      { code: 'RATE_LIMITED', message: 'Too many requests' },
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}
