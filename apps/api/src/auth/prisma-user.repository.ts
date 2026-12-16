import type { PrismaClient } from "../generated/prisma/client";
import type { UserRecord, UserRepository } from "./user.repository";
import type { VerifiedIdentity } from "./social-token-verifier";

const SELECT = { id: true, authProvider: true, providerSubject: true } as const;

export class PrismaUserRepository implements UserRepository {
  constructor(private readonly prisma: PrismaClient) {}

  /** Single primary-key lookup; selects only the id. */
  async exists(userId: string): Promise<boolean> {
    const row = await this.prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
    return row !== null;
  }

  /** Atomic upsert on the unique key, so concurrent first logins cannot create duplicates. */
  upsertFromIdentity(identity: VerifiedIdentity): Promise<UserRecord> {
    const { provider, subject, email } = identity;
    return this.prisma.user.upsert({
      where: { authProvider_providerSubject: { authProvider: provider, providerSubject: subject } },
      create: { authProvider: provider, providerSubject: subject, email },
      update: email ? { email } : {},
      select: SELECT,
    });
  }
}
