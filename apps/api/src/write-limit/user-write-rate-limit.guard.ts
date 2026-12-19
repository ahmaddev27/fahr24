import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { AuthedRequest } from '../auth/auth.guard';
import type { FixedWindowRateLimiter } from '../places/rate-limiter';
import { SKIP_WRITE_RATE_LIMIT } from './skip-write-rate-limit.decorator';
import { WRITE_RATE_LIMITER } from './write-limit.tokens';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Limits authenticated writes per user id (not per IP: a stolen token is limited wherever it is used).
 * Must run after AuthGuard. Fails closed: any non-safe method is counted unless the route opts out,
 * so a future write route cannot be forgotten. Keys are never logged.
 */
@Injectable()
export class UserWriteRateLimitGuard implements CanActivate {
  constructor(
    @Inject(WRITE_RATE_LIMITER) private readonly limiter: FixedWindowRateLimiter,
    private readonly reflector: Reflector,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<AuthedRequest>();
    if (SAFE_METHODS.has(req.method) || this.isSkipped(context)) return true;
    if (!req.authUserId)
      throw new UnauthorizedException({ code: 'UNAUTHORIZED', message: 'Authentication required' });
    if (this.limiter.tryConsume('user:' + req.authUserId)) return true;
    throw new HttpException(
      { code: 'RATE_LIMITED', message: 'Too many requests' },
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }

  private isSkipped(context: ExecutionContext): boolean {
    return !!this.reflector.getAllAndOverride<boolean>(SKIP_WRITE_RATE_LIMIT, [
      context.getHandler(),
      context.getClass(),
    ]);
  }
}
