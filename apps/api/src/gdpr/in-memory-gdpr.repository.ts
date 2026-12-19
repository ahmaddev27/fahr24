import { randomUUID } from 'node:crypto';
import type {
  AuditAction,
  AuditEvent,
  ConsentEvent,
  ConsentInput,
  DataExport,
} from '@fahr24/contracts';
import type { InMemoryConnectionsRepository } from '../connections/in-memory-connections.repository';
import type { InMemoryFavoritesRepository } from '../favorites/in-memory-favorites.repository';
import type { GdprRepository } from './gdpr.repository';

type Profile = DataExport['profile'];
interface Owned<T> {
  readonly userId: string | null;
  readonly event: T;
}

/** Test fake mirroring the Prisma behavior: cascade on delete, one anonymous ACCOUNT_DELETED row kept. */
export class InMemoryGdprRepository implements GdprRepository {
  private readonly users = new Map<string, Profile>();
  private consents: Owned<ConsentEvent>[] = [];
  private audits: Owned<AuditEvent>[] = [];

  constructor(
    private readonly favorites: InMemoryFavoritesRepository,
    private readonly connections: InMemoryConnectionsRepository,
  ) {}

  seedUser(id: string, email: string | null = null): void {
    this.users.set(id, { id, authProvider: 'google', email, createdAt: new Date().toISOString() });
  }

  async recordConsent(
    userId: string,
    input: ConsentInput,
    action: AuditAction,
  ): Promise<ConsentEvent | null> {
    if (!this.users.has(userId)) return null;
    const event: ConsentEvent = { id: randomUUID(), ...input, createdAt: new Date().toISOString() };
    this.consents.push({ userId, event });
    this.audit(userId, action);
    return event;
  }

  async listConsents(userId: string): Promise<ConsentEvent[] | null> {
    return this.users.has(userId) ? this.consentsOf(userId) : null;
  }

  async exportUserData(userId: string): Promise<DataExport | null> {
    const profile = this.users.get(userId);
    if (!profile) return null;
    this.audit(userId, 'EXPORT_REQUESTED');
    return {
      exportedAt: new Date().toISOString(),
      profile,
      favorites: await this.favorites.listByOwner(userId),
      consentEvents: this.consentsOf(userId),
      auditEvents: this.audits.filter((a) => a.userId === userId).map((a) => a.event),
      connections: await this.connections.list(userId),
    };
  }

  async deleteAccount(userId: string): Promise<boolean> {
    if (!this.users.delete(userId)) return false;
    this.favorites.purgeOwner(userId);
    this.consents = this.consents.filter((c) => c.userId !== userId);
    this.audits = this.audits.filter((a) => a.userId !== userId);
    this.audit(null, 'ACCOUNT_DELETED');
    return true;
  }

  /** Test inspection: everything still stored, whoever owns it. */
  dump(): { users: Profile[]; consents: Owned<ConsentEvent>[]; audits: Owned<AuditEvent>[] } {
    return { users: [...this.users.values()], consents: this.consents, audits: this.audits };
  }

  private consentsOf(userId: string): ConsentEvent[] {
    return this.consents.filter((c) => c.userId === userId).map((c) => c.event);
  }

  private audit(userId: string | null, action: AuditAction): void {
    this.audits.push({
      userId,
      event: { id: randomUUID(), action, createdAt: new Date().toISOString() },
    });
  }
}
