import { Module } from '@nestjs/common';
import { APP_CONFIG } from '../config/config.module';
import type { Env } from '../config/env';
import type { PrismaClient } from '../db/prisma-client';
import { PRISMA_CLIENT } from '../db/prisma.tokens';
import { FixedWindowRateLimiter } from '../places/rate-limiter';
import { AccessTokenService } from './access-token.service';
import { AuthGuard } from './auth.guard';
import { AuthRateLimitGuard } from './auth-rate-limit.guard';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import {
  ACCESS_TOKEN_SERVICE,
  AUTH_GATEWAY,
  AUTH_RATE_LIMITER,
  SOCIAL_NONCE_STORE,
  SOCIAL_TOKEN_VERIFIER,
  USER_REPOSITORY,
} from './auth.tokens';
import type { AuthGateway } from './auth.types';
import { GuestAuthGateway } from './guest-auth.gateway';
import { JwksSocialTokenVerifier } from './jwks-social-token-verifier';
import { JwtAuthGateway } from './jwt-auth.gateway';
import { PrismaSocialNonceStore } from './prisma-social-nonce.store';
import { PrismaUserRepository } from './prisma-user.repository';
import { DisabledSocialNonceStore, type SocialNonceStore } from './social-nonce.store';

export function buildAccessTokenService(env: Env): AccessTokenService | null {
  return env.AUTH_JWT_SECRET
    ? new AccessTokenService(env.AUTH_JWT_SECRET, env.AUTH_JWT_TTL_SECONDS)
    : null;
}

/** Guest stays the default; the JWT gateway is bound only when AUTH_JWT_SECRET is configured. */
export function buildAuthGateway(tokens: AccessTokenService | null): AuthGateway {
  return tokens ? new JwtAuthGateway(tokens) : new GuestAuthGateway();
}

/** Users need the database; without DATABASE_URL sign-in stays disabled rather than falling back to memory. */
export function buildUserRepository(prisma: PrismaClient | null): PrismaUserRepository | null {
  return prisma ? new PrismaUserRepository(prisma) : null;
}

export function buildSocialNonceStore(prisma: PrismaClient | null): SocialNonceStore {
  return prisma ? new PrismaSocialNonceStore(prisma) : new DisabledSocialNonceStore();
}

export function buildAuthLimiter(): FixedWindowRateLimiter {
  return new FixedWindowRateLimiter({ maxRequests: 20, windowMs: 60_000 });
}

@Module({
  controllers: [AuthController],
  providers: [
    AuthService,
    AuthRateLimitGuard,
    AuthGuard,
    { provide: ACCESS_TOKEN_SERVICE, useFactory: buildAccessTokenService, inject: [APP_CONFIG] },
    { provide: AUTH_GATEWAY, useFactory: buildAuthGateway, inject: [ACCESS_TOKEN_SERVICE] },
    { provide: USER_REPOSITORY, useFactory: buildUserRepository, inject: [PRISMA_CLIENT] },
    {
      provide: SOCIAL_TOKEN_VERIFIER,
      useFactory: (env: Env, nonces: SocialNonceStore) =>
        new JwksSocialTokenVerifier(
          { apple: env.APPLE_CLIENT_IDS, google: env.GOOGLE_CLIENT_IDS },
          nonces,
        ),
      inject: [APP_CONFIG, SOCIAL_NONCE_STORE],
    },
    { provide: SOCIAL_NONCE_STORE, useFactory: buildSocialNonceStore, inject: [PRISMA_CLIENT] },
    { provide: AUTH_RATE_LIMITER, useFactory: buildAuthLimiter },
  ],
  exports: [AUTH_GATEWAY, USER_REPOSITORY, AuthGuard],
})
export class AuthModule {}
