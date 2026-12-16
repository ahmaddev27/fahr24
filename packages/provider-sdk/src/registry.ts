import type { ProviderCapabilities, ProviderId, QuoteProvider } from './types';

export class ProviderRegistry {
  private readonly enabled: readonly QuoteProvider[];

  constructor(providers: readonly QuoteProvider[], enabledIds: readonly ProviderId[]) {
    const enabledSet = new Set(enabledIds);
    this.enabled = providers.filter((p) => enabledSet.has(p.id));
  }

  list(): readonly QuoteProvider[] {
    return this.enabled;
  }

  get(id: ProviderId): QuoteProvider | undefined {
    return this.enabled.find((p) => p.id === id);
  }

  capabilities(): ReadonlyMap<ProviderId, ProviderCapabilities> {
    return new Map(this.enabled.map((p) => [p.id, p.capabilities()]));
  }
}

export function createProviderRegistry(
  providers: readonly QuoteProvider[],
  enabledIds: readonly ProviderId[],
): ProviderRegistry {
  return new ProviderRegistry(providers, enabledIds);
}
