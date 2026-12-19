import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { WriteLimitModule } from '../write-limit/write-limit.module';
import type { PrismaClient } from '../db/prisma-client';
import { PRISMA_CLIENT } from '../db/prisma.tokens';
import { GdprController } from './gdpr.controller';
import { GdprService } from './gdpr.service';
import { GDPR_REPOSITORY } from './gdpr.tokens';
import { PrismaGdprRepository } from './prisma-gdpr.repository';

/** Needs the database; without DATABASE_URL the routes answer 503 rather than using memory. */
export function buildGdprRepository(prisma: PrismaClient | null): PrismaGdprRepository | null {
  return prisma ? new PrismaGdprRepository(prisma) : null;
}

@Module({
  imports: [AuthModule, WriteLimitModule],
  controllers: [GdprController],
  providers: [
    GdprService,
    { provide: GDPR_REPOSITORY, useFactory: buildGdprRepository, inject: [PRISMA_CLIENT] },
  ],
})
export class GdprModule {}
