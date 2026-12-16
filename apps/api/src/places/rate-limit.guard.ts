import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
} from '@nestjs/common';
import type { Request } from 'express';
import { PLACES_RATE_LIMITER } from './places.tokens';
import type { FixedWindowRateLimiter } from './rate-limiter';

/** Limits per client IP and per Places session token. Keys are never logged. */
@Injectable()
export class PlacesRateLimitGuard implements CanActivate {
  constructor(@Inject(PLACES_RATE_LIMITER) private readonly limiter: FixedWindowRateLimiter) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    const keys = ['ip:' + (req.ip ?? 'unknown')];
    const token = (req.body as { sessionToken?: unknown } | undefined)?.sessionToken;
    if (typeof token === 'string' && token.length <= 128) keys.push('st:' + token);
    const allowed = keys.map((k) => this.limiter.tryConsume(k)).every(Boolean);
    if (!allowed) {
      throw new HttpException(
        { code: 'RATE_LIMITED', message: 'Too many requests' },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    return true;
  }
}
