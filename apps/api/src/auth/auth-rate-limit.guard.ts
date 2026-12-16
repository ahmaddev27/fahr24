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
import { AUTH_RATE_LIMITER } from './auth.tokens';

/** Limits sign-in attempts per client IP. Keys are never logged. */
@Injectable()
export class AuthRateLimitGuard implements CanActivate {
  constructor(@Inject(AUTH_RATE_LIMITER) private readonly limiter: FixedWindowRateLimiter) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    if (this.limiter.tryConsume('ip:' + (req.ip ?? 'unknown'))) return true;
    throw new HttpException(
      { code: 'RATE_LIMITED', message: 'Too many requests' },
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}
