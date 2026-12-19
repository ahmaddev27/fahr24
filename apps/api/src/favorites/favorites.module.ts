import { Module } from '@nestjs/common';
import { APP_CONFIG } from '../config/config.module';
import type { Env } from '../config/env';
import { createPrismaClient } from '../db/prisma-client';
import { AuthModule } from '../auth/auth.module';
import { FavoritesController } from './favorites.controller';
import { PrismaFavoritesRepository } from './prisma-favorites.repository';
import { FavoritesService } from './favorites.service';
import { WriteLimitModule } from '../write-limit/write-limit.module';
import { FAVORITES_MAX_PER_USER, FAVORITES_REPOSITORY } from './favorites.tokens';

/** Favorites need the database; without DATABASE_URL the routes answer 503 rather than using memory. */
export function buildFavoritesRepository(env: Env): PrismaFavoritesRepository | null {
  return env.DATABASE_URL
    ? new PrismaFavoritesRepository(createPrismaClient(env.DATABASE_URL))
    : null;
}

@Module({
  imports: [AuthModule, WriteLimitModule],
  controllers: [FavoritesController],
  providers: [
    FavoritesService,
    { provide: FAVORITES_REPOSITORY, useFactory: buildFavoritesRepository, inject: [APP_CONFIG] },
    {
      provide: FAVORITES_MAX_PER_USER,
      useFactory: (env: Env) => env.FAVORITES_MAX_PER_USER,
      inject: [APP_CONFIG],
    },
  ],
})
export class FavoritesModule {}
