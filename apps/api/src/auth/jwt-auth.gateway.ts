import { Injectable } from '@nestjs/common';
import type { AccessTokenService } from './access-token.service';
import {
  GUEST_PRINCIPAL,
  type AuthGateway,
  type AuthRequestContext,
  type Principal,
} from './auth.types';

/** Resolves a Fahr24 bearer JWT to an authenticated principal; anything else is a guest (never an error). */
@Injectable()
export class JwtAuthGateway implements AuthGateway {
  constructor(private readonly tokens: AccessTokenService) {}

  async resolvePrincipal(context: AuthRequestContext): Promise<Principal> {
    if (!context.bearerToken) return GUEST_PRINCIPAL;
    const userId = await this.tokens.verify(context.bearerToken);
    return userId ? { kind: 'authenticated', userId } : GUEST_PRINCIPAL;
  }
}
