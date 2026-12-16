import { randomUUID } from 'node:crypto';
import type { UserRecord, UserRepository } from './user.repository';
import type { VerifiedIdentity } from './social-token-verifier';

/** Test fake mirroring the unique (provider, subject) rule. */
export class InMemoryUserRepository implements UserRepository {
  private readonly users = new Map<string, UserRecord>();

  async upsertFromIdentity(identity: VerifiedIdentity): Promise<UserRecord> {
    const key = identity.provider + ':' + identity.subject;
    const existing = this.users.get(key);
    if (existing) return existing;
    const created: UserRecord = {
      id: randomUUID(),
      authProvider: identity.provider,
      providerSubject: identity.subject,
    };
    this.users.set(key, created);
    return created;
  }

  async exists(userId: string): Promise<boolean> {
    return [...this.users.values()].some((u) => u.id === userId);
  }

  /** Test helper: simulates account deletion. */
  remove(userId: string): void {
    for (const [key, user] of this.users) if (user.id === userId) this.users.delete(key);
  }

  get size(): number {
    return this.users.size;
  }
}
