import { describe, it, expect } from 'vitest';
import { createProviderRegistry } from './index';
import type { ProviderCapabilities, ProviderId, QuoteProvider } from './index';

const fake = (id: ProviderId, capabilities: ProviderCapabilities): QuoteProvider => ({
  id,
  capabilities: () => capabilities,
  quote: async () => [],
});

const none = { liveQuotes: false, pickupEta: false, fareEstimate: false, deepLink: false };
const taxiCaps = { ...none, fareEstimate: true };
const uberCaps = { ...none, deepLink: true };
const providers = [fake('taxi', taxiCaps), fake('uber', uberCaps), fake('bolt', none)];

describe('ProviderRegistry', () => {
  it('returns only enabled providers', () => {
    const registry = createProviderRegistry(providers, ['taxi', 'uber']);
    expect(registry.list().map((p) => p.id)).toEqual(['taxi', 'uber']);
  });

  it('omits disabled providers', () => {
    const registry = createProviderRegistry(providers, ['taxi']);
    expect(registry.get('bolt')).toBeUndefined();
    expect(registry.get('uber')).toBeUndefined();
    expect(registry.get('taxi')?.id).toBe('taxi');
  });

  it('returns nothing when none are enabled', () => {
    expect(createProviderRegistry(providers, []).list()).toEqual([]);
  });

  it('ignores enabled ids with no registered provider', () => {
    const registry = createProviderRegistry(providers, ['demo', 'taxi']);
    expect(registry.list().map((p) => p.id)).toEqual(['taxi']);
  });

  it('exposes capabilities per enabled provider only', () => {
    const caps = createProviderRegistry(providers, ['taxi', 'uber']).capabilities();
    expect(caps.get('taxi')).toEqual(taxiCaps);
    expect(caps.get('uber')).toEqual(uberCaps);
    expect(caps.has('bolt')).toBe(false);
  });
});
