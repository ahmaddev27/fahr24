import { Inject, Injectable } from '@nestjs/common';
import { APP_CONFIG } from './config.module';
import type { Env, FlagProviderId } from './env';

/**
 * Env-driven provider flags (ADR-0004: no external flag service).
 * Governs real providers only; the demo provider keeps its own gate.
 */
@Injectable()
export class FeatureFlagsService {
  constructor(@Inject(APP_CONFIG) private readonly env: Env) {}

  isProviderEnabled(provider: FlagProviderId): boolean {
    return this.env.FAHR24_ENABLED_PROVIDERS.includes(provider);
  }

  /** A city with an override uses its list (still limited to globally enabled providers); others follow the global flags. */
  isProviderEnabledForCity(provider: FlagProviderId, city: string): boolean {
    if (!this.isProviderEnabled(provider)) return false;
    const override = this.env.FAHR24_CITY_PROVIDERS[city.trim().toLowerCase()];
    return override ? override.includes(provider) : true;
  }

  enabledProviders(city?: string): FlagProviderId[] {
    return this.env.FAHR24_ENABLED_PROVIDERS.filter(
      (p) => !city || this.isProviderEnabledForCity(p, city),
    );
  }
}
