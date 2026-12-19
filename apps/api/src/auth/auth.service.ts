import {
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import type { AuthProviderId, AuthTokenResponse } from '@fahr24/contracts';
import { APP_CONFIG } from '../config/config.module';
import type { Env } from '../config/env';
import type { AccessTokenService } from './access-token.service';
import {
  ACCESS_TOKEN_SERVICE,
  AUTH_GATEWAY,
  SOCIAL_TOKEN_VERIFIER,
  USER_REPOSITORY,
} from './auth.tokens';
import { GUEST_PRINCIPAL, type AuthGateway, type Principal } from './auth.types';
import {
  InvalidSocialTokenError,
  type SocialTokenVerifier,
  type VerifiedIdentity,
} from './social-token-verifier';
import type { UserRepository } from './user.repository';

interface EnabledAuth {
  tokens: AccessTokenService;
  users: UserRepository;
}

/** Orchestrates social sign-in. Logs outcomes only: never tokens, subjects, emails or the secret. */
@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @Inject(APP_CONFIG) private readonly env: Env,
    @Inject(SOCIAL_TOKEN_VERIFIER) private readonly verifier: SocialTokenVerifier,
    @Inject(ACCESS_TOKEN_SERVICE) private readonly tokens: AccessTokenService | null,
    @Inject(USER_REPOSITORY) private readonly users: UserRepository | null,
    @Inject(AUTH_GATEWAY) private readonly gateway: AuthGateway,
  ) {}

  /** Same deleted-account rule as AuthGuard, but a gone user degrades to guest instead of 401. */
  async whoAmI(bearerToken: string | undefined): Promise<Principal> {
    const principal = await this.gateway.resolvePrincipal({ bearerToken });
    if (principal.kind !== 'authenticated' || !this.users) return principal;
    return (await this.users.exists(principal.userId)) ? principal : GUEST_PRINCIPAL;
  }

  async loginWithSocial(
    provider: AuthProviderId,
    idToken: string,
    nonce: string,
  ): Promise<AuthTokenResponse> {
    const auth = this.requireEnabled(provider);
    const identity = await this.verify(provider, idToken, nonce);
    const user = await auth.users.upsertFromIdentity(identity);
    this.logger.log({ outcome: 'login_succeeded', provider });
    return auth.tokens.issue(user.id);
  }

  private requireEnabled(provider: AuthProviderId): EnabledAuth {
    const clientIds = provider === 'apple' ? this.env.APPLE_CLIENT_IDS : this.env.GOOGLE_CLIENT_IDS;
    if (!this.tokens || !this.users || clientIds.length === 0) {
      throw new HttpException(
        { code: 'AUTH_DISABLED', message: 'Sign-in is not available' },
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }
    return { tokens: this.tokens, users: this.users };
  }

  private async verify(
    provider: AuthProviderId,
    idToken: string,
    nonce: string,
  ): Promise<VerifiedIdentity> {
    try {
      return await this.verifier.verify(provider, idToken, nonce);
    } catch (error) {
      if (!(error instanceof InvalidSocialTokenError)) throw error;
      this.logger.warn({ outcome: 'login_rejected', provider });
      throw new UnauthorizedException({
        code: 'INVALID_TOKEN',
        message: 'Invalid or expired identity token',
      });
    }
  }
}
