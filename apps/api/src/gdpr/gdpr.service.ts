import {
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type {
  ConsentEvent,
  ConsentInput,
  ConsentStateResponse,
  DataExport,
} from '@fahr24/contracts';
import type { GdprRepository } from './gdpr.repository';
import { GDPR_REPOSITORY } from './gdpr.tokens';

/**
 * A valid JWT whose user row is gone (deleted account) answers 401 like a guest.
 * Never log inputs or results here: exports contain emails, addresses and coordinates.
 */
@Injectable()
export class GdprService {
  constructor(@Inject(GDPR_REPOSITORY) private readonly repo: GdprRepository | null) {}

  async recordConsent(userId: string, input: ConsentInput): Promise<ConsentEvent> {
    const action = input.granted ? 'CONSENT_GRANTED' : 'CONSENT_WITHDRAWN';
    return existing(await this.repository().recordConsent(userId, input, action));
  }

  async currentConsents(userId: string): Promise<ConsentStateResponse> {
    const history = existing(await this.repository().listConsents(userId));
    const latest = new Map<string, ConsentEvent>();
    for (const event of history) latest.set(event.consentType, event);
    return { consents: [...latest.values()] };
  }

  async exportData(userId: string): Promise<DataExport> {
    return existing(await this.repository().exportUserData(userId));
  }

  async deleteAccount(userId: string): Promise<void> {
    existing((await this.repository().deleteAccount(userId)) || null);
  }

  private repository(): GdprRepository {
    if (this.repo) return this.repo;
    throw new HttpException(
      { code: 'ACCOUNT_DATA_DISABLED', message: 'Account data is not available' },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

function existing<T>(value: T | null): T {
  if (value === null)
    throw new UnauthorizedException({ code: 'UNAUTHORIZED', message: 'Authentication required' });
  return value;
}
