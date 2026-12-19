import type { FillTarget } from '../favorites/fillParams';
import type { SearchInput } from './validation';

export interface SearchEnds {
  input: SearchInput;
  labels: Partial<Record<FillTarget, string>>;
}

const filled = (text: string): boolean => text.trim() !== '';

export function canSwap(input: SearchInput): boolean {
  return [input.pickupLat, input.pickupLng, input.destLat, input.destLng].every(filled);
}

/** Exchanges pickup and destination (coordinates and display text); the sort choice stays. */
export function swapEnds({ input, labels }: SearchEnds): SearchEnds {
  return {
    input: {
      ...input,
      pickupLat: input.destLat,
      pickupLng: input.destLng,
      destLat: input.pickupLat,
      destLng: input.pickupLng,
    },
    labels: { pickup: labels.destination, destination: labels.pickup },
  };
}
