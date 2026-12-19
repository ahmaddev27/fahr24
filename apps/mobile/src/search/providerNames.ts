import type { ProviderId } from '@fahr24/contracts';

/** Typed by the contracts id union: adding a provider id fails typecheck until it has a name. */
export const PROVIDER_DISPLAY_NAMES: Readonly<Record<ProviderId, string>> = {
  taxi: 'Taxi',
  uber: 'Uber',
  bolt: 'Bolt',
  freenow: 'FREENOW',
  demo: 'Demo',
};

function isKnownProvider(id: string): id is ProviderId {
  return Object.prototype.hasOwnProperty.call(PROVIDER_DISPLAY_NAMES, id);
}

/** Quote.providerId is a plain string on the wire, so an unknown id is shown as received. */
export function providerDisplayName(id: string): string {
  return isKnownProvider(id) ? PROVIDER_DISPLAY_NAMES[id] : id;
}
