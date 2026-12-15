import { Module, type DynamicModule } from "@nestjs/common";
import { ConfigModule } from "./config/config.module";
import { HealthModule } from "./health/health.module";

@Module({})
export class AppModule {
  static register(env: Record<string, string | undefined> = process.env): DynamicModule {
    return { module: AppModule, imports: [ConfigModule.forRoot(env), HealthModule] };
  }
}
