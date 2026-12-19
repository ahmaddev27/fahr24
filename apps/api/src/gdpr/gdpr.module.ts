import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { APP_CONFIG } from '../config/config.module';
import type { Env } from '../config/env';
import { WriteLimitModule } from '../write-limit/write-limit.module';
import { createPrismaClient } from '../db/prisma-client';
import { GdprController } from './gdpr.controller';
import { GdprService } from './gdpr.service';
import { GDPR_REPOSITORY } from './gdpr.tokens';
import { PrismaGdprRepository } from './prisma-gdpr.repository';

/** Needs the database; without DATABASE_URL the routes answer 503 rather than using memory. */
export function buildGdprRepository(env: Env): PrismaGdprRepository | null {
  return env.DATABASE_URL ? new PrismaGdprRepository(createPrismaClient(env.DATABASE_URL)) : null;
}

@Module({
  imports: [AuthModule, WriteLimitModule],
  controllers: [GdprController],
  providers: [
    GdprService,
    { provide: GDPR_REPOSITORY, useFactory: buildGdprRepository, inject: [APP_CONFIG] },
  ],
})
export class GdprModule {}
