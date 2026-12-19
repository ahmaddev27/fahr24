import { Global, Inject, Module, type OnModuleDestroy } from '@nestjs/common';
import { APP_CONFIG } from '../config/config.module';
import type { Env } from '../config/env';
import { createPrismaClient, type PrismaClient } from './prisma-client';
import { PRISMA_CLIENT } from './prisma.tokens';

/** One client (one pg pool) per process; without DATABASE_URL there is none and the fakes apply. */
export function buildPrismaClient(env: Env): PrismaClient | null {
  return env.DATABASE_URL ? createPrismaClient(env.DATABASE_URL) : null;
}

@Global()
@Module({
  providers: [{ provide: PRISMA_CLIENT, useFactory: buildPrismaClient, inject: [APP_CONFIG] }],
  exports: [PRISMA_CLIENT],
})
export class PrismaModule implements OnModuleDestroy {
  constructor(@Inject(PRISMA_CLIENT) private readonly prisma: PrismaClient | null) {}

  async onModuleDestroy(): Promise<void> {
    await this.prisma?.$disconnect();
  }
}
