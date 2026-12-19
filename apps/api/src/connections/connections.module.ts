import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { APP_CONFIG } from '../config/config.module';
import type { Env } from '../config/env';
import { WriteLimitModule } from '../write-limit/write-limit.module';
import type { PrismaClient } from '../db/prisma-client';
import { PRISMA_CLIENT } from '../db/prisma.tokens';
import { ConnectionsController } from './connections.controller';
import { ConnectionsService, type OAuthProviders } from './connections.service';
import {
  CONNECTIONS_REPOSITORY,
  CONNECTIONS_SETTINGS,
  OAUTH_FLOW_STORE,
  OAUTH_PROVIDERS,
} from './connections.tokens';
import type { ConnectionsSettings } from './connections.types';
import { InMemoryOAuthFlowStore } from './in-memory-oauth-flow-store';
import { MockOAuthProvider } from './mock-oauth.provider';
import { PrismaConnectionsRepository } from './prisma-connections.repository';

const DEFAULT_REDIRECT_URI = 'fahr24://oauth/callback';
const FLOW_TTL_MS = 10 * 60 * 1000;

/** Needs the database; without DATABASE_URL the routes answer 503. */
export function buildConnectionsRepository(
  prisma: PrismaClient | null,
): PrismaConnectionsRepository | null {
  return prisma ? new PrismaConnectionsRepository(prisma) : null;
}

/** Same gate as the demo provider. Real providers have no gateway at all until a partnership exists. */
export function buildOAuthProviders(env: Env): OAuthProviders {
  const mockEnabled = env.FAHR24_ENABLE_MOCK_OAUTH === 'true' && env.NODE_ENV !== 'production';
  return mockEnabled ? { mock: new MockOAuthProvider() } : {};
}

export function buildSettings(env: Env): ConnectionsSettings {
  return {
    redirectUriAllowlist: env.CONNECTIONS_REDIRECT_URI_ALLOWLIST ?? [DEFAULT_REDIRECT_URI],
    flowTtlMs: FLOW_TTL_MS,
  };
}

@Module({
  imports: [AuthModule, WriteLimitModule],
  controllers: [ConnectionsController],
  providers: [
    ConnectionsService,
    {
      provide: CONNECTIONS_REPOSITORY,
      useFactory: buildConnectionsRepository,
      inject: [PRISMA_CLIENT],
    },
    { provide: OAUTH_PROVIDERS, useFactory: buildOAuthProviders, inject: [APP_CONFIG] },
    { provide: CONNECTIONS_SETTINGS, useFactory: buildSettings, inject: [APP_CONFIG] },
    { provide: OAUTH_FLOW_STORE, useFactory: () => new InMemoryOAuthFlowStore() },
  ],
})
export class ConnectionsModule {}
