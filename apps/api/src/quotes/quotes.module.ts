import { Module } from '@nestjs/common';
import {
  createAppLaunchProviders,
  createDemoProviderIfEnabled,
  createProviderRegistry,
  type QuoteProvider,
} from '@fahr24/provider-sdk';
import { APP_CONFIG } from '../config/config.module';
import type { Env } from '../config/env';
import { FeatureFlagsService } from '../config/feature-flags.service';
import { CompareService } from './compare.service';
import { TAXI_TARIFF_PROVIDER } from '../taxi/taxi.tokens';
import { TaxiModule } from '../taxi/taxi.module';
import { PricingLimitModule } from '../pricing-limit/pricing-limit.module';
import { RoutesModule } from '../routes/routes.module';
import { QuotesController } from './quotes.controller';
import {
  DEFAULT_PROVIDER_TIMEOUT_MS,
  PROVIDER_REGISTRY,
  PROVIDER_TIMEOUT_MS,
} from './quotes.tokens';

/** Demo provider follows its own gate (flag on and NODE_ENV not production); real providers follow FeatureFlagsService. */
export function buildRegistry(env: Env, taxi?: QuoteProvider) {
  const providers: QuoteProvider[] = [];
  const demo = createDemoProviderIfEnabled(env);
  if (demo) providers.push(demo);
  const flags = new FeatureFlagsService(env);
  if (taxi) providers.push(taxi);
  providers.push(...createAppLaunchProviders().filter((p) => flags.isProviderEnabled(p.id)));
  return createProviderRegistry(
    providers,
    providers.map((p) => p.id),
  );
}

@Module({
  imports: [TaxiModule, PricingLimitModule, RoutesModule],
  controllers: [QuotesController],
  providers: [
    CompareService,
    FeatureFlagsService,
    {
      provide: PROVIDER_REGISTRY,
      useFactory: buildRegistry,
      inject: [APP_CONFIG, TAXI_TARIFF_PROVIDER],
    },
    { provide: PROVIDER_TIMEOUT_MS, useValue: DEFAULT_PROVIDER_TIMEOUT_MS },
  ],
})
export class QuotesModule {}
