import type { Connection, ConnectionProviderId } from '@fahr24/contracts';

/** Providers without a partnership: shown disabled and never sent to authorize. */
export const REAL_PROVIDERS: readonly ConnectionProviderId[] = ['uber', 'bolt', 'freenow'];

export const PROVIDER_ORDER: readonly ConnectionProviderId[] = ['mock', ...REAL_PROVIDERS];

export type ProviderRowStatus = 'connected' | 'available' | 'disabled';

export interface ProviderRow {
  provider: ConnectionProviderId;
  status: ProviderRowStatus;
}

export const isRealProvider = (provider: ConnectionProviderId): boolean =>
  REAL_PROVIDERS.includes(provider);

/** Drives the list from the provider enum plus server state; real providers are always disabled. */
export function buildProviderRows(
  connections: readonly Connection[],
  unavailable: readonly ConnectionProviderId[],
): ProviderRow[] {
  const connected = new Set(connections.map((connection) => connection.provider));
  return PROVIDER_ORDER.map((provider) => {
    if (isRealProvider(provider) || unavailable.includes(provider)) {
      return { provider, status: connected.has(provider) ? 'connected' : 'disabled' };
    }
    return { provider, status: connected.has(provider) ? 'connected' : 'available' };
  });
}
