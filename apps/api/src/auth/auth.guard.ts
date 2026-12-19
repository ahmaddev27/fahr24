import {
  CanActivate,
  createParamDecorator,
  Inject,
  Injectable,
  UnauthorizedException,
  type ExecutionContext,
} from '@nestjs/common';
import type { Request } from 'express';
import { AUTH_GATEWAY, USER_REPOSITORY } from './auth.tokens';
import type { AuthGateway } from './auth.types';
import type { UserRepository } from './user.repository';

const BEARER = /^Bearer\s+(\S+)$/i;
export type AuthedRequest = Request & { authUserId?: string };

/**
 * Rejects guests with 401 so protected routes never silently degrade to anonymous access.
 * A valid JWT of a deleted account is also 401 (instead of a foreign-key 500 downstream).
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    @Inject(AUTH_GATEWAY) private readonly gateway: AuthGateway,
    @Inject(USER_REPOSITORY) private readonly users: UserRepository | null,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthedRequest>();
    const bearerToken = BEARER.exec(req.headers.authorization ?? '')?.[1];
    const principal = await this.gateway.resolvePrincipal({ bearerToken });
    if (principal.kind !== 'authenticated' || !(await this.userStillExists(principal.userId))) {
      throw new UnauthorizedException({ code: 'UNAUTHORIZED', message: 'Authentication required' });
    }
    req.authUserId = principal.userId;
    return true;
  }

  /** One indexed primary-key lookup per request; cacheable later. Without a database there are no users to check. */
  private async userStillExists(userId: string): Promise<boolean> {
    return this.users ? this.users.exists(userId) : true;
  }
}

/** The verified user id set by AuthGuard. Only valid on routes guarded by AuthGuard. */
export const AuthUserId = createParamDecorator((_data: unknown, ctx: ExecutionContext): string => {
  const userId = ctx.switchToHttp().getRequest<AuthedRequest>().authUserId;
  if (!userId)
    throw new UnauthorizedException({ code: 'UNAUTHORIZED', message: 'Authentication required' });
  return userId;
});
