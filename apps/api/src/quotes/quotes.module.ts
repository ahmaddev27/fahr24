import { Module } from "@nestjs/common";
import { createAppLaunchProviders, createDemoProviderIfEnabled, createProviderRegistry, type QuoteProvider } from "@fahr24/provider-sdk";
import { APP_CONFIG } from "../config/config.module";
import type { Env } from "../config/env";
import { CompareService } from "./compare.service";
import { QuotesController } from "./quotes.controller";
import { DEFAULT_PROVIDER_TIMEOUT_MS, PROVIDER_REGISTRY, PROVIDER_TIMEOUT_MS } from "./quotes.tokens";

/** The demo provider is only created when the flag is on and NODE_ENV is not production. */
export function buildRegistry(env: Env) {
  const providers: QuoteProvider[] = [];
  const demo = createDemoProviderIfEnabled(env);
  if (demo) providers.push(demo);
  providers.push(...createAppLaunchProviders());
  return createProviderRegistry(providers, providers.map((p) => p.id));
}

@Module({
  controllers: [QuotesController],
  providers: [
    CompareService,
    { provide: PROVIDER_REGISTRY, useFactory: buildRegistry, inject: [APP_CONFIG] },
    { provide: PROVIDER_TIMEOUT_MS, useValue: DEFAULT_PROVIDER_TIMEOUT_MS },
  ],
})
export class QuotesModule {}
