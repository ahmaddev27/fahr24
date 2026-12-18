import type { TaxiTariffVersion } from '@fahr24/contracts';
import { MUENCHEN_TARIFF_VERSIONS } from './muenchen';

/** All official tariff versions seeded into the database (each city file cites its source). */
export const OFFICIAL_TARIFF_VERSIONS: readonly TaxiTariffVersion[] = [...MUENCHEN_TARIFF_VERSIONS];
