import { Module, type DynamicModule } from "@nestjs/common";
import { ConfigModule } from "./config/config.module";
import { HealthModule } from "./health/health.module";
import { MetricsModule } from "./metrics/metrics.module";
import { QuotesModule } from "./quotes/quotes.module";

@Module({})
export class AppModule {
  static register(env: Record<string, string | undefined> = process.env): DynamicModule {
    return { module: AppModule, imports: [ConfigModule.forRoot(env), HealthModule, MetricsModule, QuotesModule] };
  }
}
