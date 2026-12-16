import { Module } from '@nestjs/common';
import { APP_CONFIG } from '../config/config.module';
import type { Env } from '../config/env';
import { GoogleMapsGateway } from './google-maps.gateway';
import { InMemoryMapsGateway } from './in-memory-maps.gateway';
import { MAPS_GATEWAY } from './maps.tokens';
import type { MapsGateway } from './maps.types';

/** Real Google gateway only when a server-side key is configured; otherwise the deterministic fake. */
export function buildMapsGateway(env: Env): MapsGateway {
  const key = env.GOOGLE_MAPS_API_KEY?.trim();
  return key ? new GoogleMapsGateway(key) : new InMemoryMapsGateway();
}

@Module({
  providers: [{ provide: MAPS_GATEWAY, useFactory: buildMapsGateway, inject: [APP_CONFIG] }],
  exports: [MAPS_GATEWAY],
})
export class MapsModule {}
