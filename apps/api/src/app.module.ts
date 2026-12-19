import { Module, type DynamicModule } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { ConfigModule } from './config/config.module';
import { ConnectionsModule } from './connections/connections.module';
import { PrismaModule } from './db/prisma.module';
import { FavoritesModule } from './favorites/favorites.module';
import { GdprModule } from './gdpr/gdpr.module';
import { HealthModule } from './health/health.module';
import { MapsModule } from './maps/maps.module';
import { MetricsModule } from './metrics/metrics.module';
import { PlacesModule } from './places/places.module';
import { QuotesModule } from './quotes/quotes.module';
import { RoutesModule } from './routes/routes.module';

@Module({})
export class AppModule {
  static register(env: Record<string, string | undefined> = process.env): DynamicModule {
    return {
      module: AppModule,
      imports: [
        ConfigModule.forRoot(env),
        PrismaModule,
        AuthModule,
        ConnectionsModule,
        FavoritesModule,
        GdprModule,
        HealthModule,
        MapsModule,
        MetricsModule,
        QuotesModule,
        PlacesModule,
        RoutesModule,
      ],
    };
  }
}
