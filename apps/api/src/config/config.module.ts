import { Global, Module, type DynamicModule } from "@nestjs/common";
import { validateEnv, type Env } from "./env";

export const APP_CONFIG = Symbol("APP_CONFIG");

@Global()
@Module({})
export class ConfigModule {
  /** Validates at module construction so the app cannot boot with bad env. */
  static forRoot(raw: Record<string, string | undefined> = process.env): DynamicModule {
    const config: Env = validateEnv(raw);
    return {
      module: ConfigModule,
      providers: [{ provide: APP_CONFIG, useValue: config }],
      exports: [APP_CONFIG],
    };
  }
}
