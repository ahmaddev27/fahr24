import type { TaxiTariffVersion } from '@fahr24/contracts';
import { BERLIN_TARIFF_VERSIONS } from './berlin';

export const OFFICIAL_TARIFF_VERSIONS: readonly TaxiTariffVersion[] = [...BERLIN_TARIFF_VERSIONS];
