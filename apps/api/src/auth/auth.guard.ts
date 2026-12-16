import { CanActivate, createParamDecorator, Inject, Injectable, UnauthorizedException, type ExecutionContext } from "@nestjs/common";
import type { Request } from "express";
import { AUTH_GATEWAY } from "./auth.tokens";
import type { AuthGateway } from "./auth.types";

const BEARER = /^Bearer\s+(\S+)$/i;
type AuthedRequest = Request & { authUserId?: string };

/** Rejects guests with 401 so protected routes never silently degrade to anonymous access. */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(@Inject(AUTH_GATEWAY) private readonly gateway: AuthGateway) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthedRequest>();
    const bearerToken = BEARER.exec(req.headers.authorization ?? "")?.[1];
    const principal = await this.gateway.resolvePrincipal({ bearerToken });
    if (principal.kind !== "authenticated") {
      throw new UnauthorizedException({ code: "UNAUTHORIZED", message: "Authentication required" });
    }
    req.authUserId = principal.userId;
    return true;
  }
}

/** The verified user id set by AuthGuard. Only valid on routes guarded by AuthGuard. */
export const AuthUserId = createParamDecorator((_data: unknown, ctx: ExecutionContext): string => {
  const userId = ctx.switchToHttp().getRequest<AuthedRequest>().authUserId;
  if (!userId) throw new UnauthorizedException({ code: "UNAUTHORIZED", message: "Authentication required" });
  return userId;
});
