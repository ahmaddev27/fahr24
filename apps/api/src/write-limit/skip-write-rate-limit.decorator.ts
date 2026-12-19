import { SetMetadata } from '@nestjs/common';

export const SKIP_WRITE_RATE_LIMIT = 'skipWriteRateLimit';

/** Exempts a route from the per-user write limit. Only for flows a user must always be able to complete (erasure). */
export const SkipWriteRateLimit = () => SetMetadata(SKIP_WRITE_RATE_LIMIT, true);
