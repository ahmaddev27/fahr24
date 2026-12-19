import type {
  AuditAction,
  AuditEvent,
  ConsentEvent,
  ConnectionProviderId,
  ConsentInput,
  DataExport,
} from '@fahr24/contracts';
import type { PrismaClient } from '../generated/prisma/client';
import type { GdprRepository } from './gdpr.repository';

type Tx = Parameters<Parameters<PrismaClient['$transaction']>[0]>[0];

interface ConsentRow {
  id: string;
  consentType: ConsentEvent['consentType'];
  granted: boolean;
  createdAt: Date;
}

const CONSENT_SELECT = { id: true, consentType: true, granted: true, createdAt: true } as const;
const CONNECTION_SELECT = { id: true, provider: true, status: true, createdAt: true } as const;
const ORDER = [{ createdAt: 'asc' }, { id: 'asc' }] as const;

function toConsent(row: ConsentRow): ConsentEvent {
  return { ...row, createdAt: row.createdAt.toISOString() };
}

function toAudit(row: { id: string; action: AuditAction; createdAt: Date }): AuditEvent {
  return { ...row, createdAt: row.createdAt.toISOString() };
}

/** All queries are keyed by the verified owner id. Export is one bounded query graph, not a per-row loop. */
export class PrismaGdprRepository implements GdprRepository {
  constructor(private readonly prisma: PrismaClient) {}

  recordConsent(
    userId: string,
    input: ConsentInput,
    action: AuditAction,
  ): Promise<ConsentEvent | null> {
    return this.prisma.$transaction(async (tx) => {
      if (!(await userExists(tx, userId))) return null;
      const row = await tx.consentEvent.create({
        data: { userId, ...input },
        select: CONSENT_SELECT,
      });
      await tx.auditEvent.create({ data: { userId, action } });
      return toConsent(row);
    });
  }

  async listConsents(userId: string): Promise<ConsentEvent[] | null> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { consentEvents: { select: CONSENT_SELECT, orderBy: [...ORDER] } },
    });
    return user ? user.consentEvents.map(toConsent) : null;
  }

  exportUserData(userId: string): Promise<DataExport | null> {
    return this.prisma.$transaction(async (tx) => {
      if (!(await userExists(tx, userId))) return null;
      await tx.auditEvent.create({ data: { userId, action: 'EXPORT_REQUESTED' } });
      return readExport(tx, userId);
    });
  }

  deleteAccount(userId: string): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const { count } = await tx.user.deleteMany({ where: { id: userId } });
      if (count === 0) return false;
      await tx.auditEvent.create({ data: { userId: null, action: 'ACCOUNT_DELETED' } });
      return true;
    });
  }
}

async function userExists(tx: Tx, userId: string): Promise<boolean> {
  return (await tx.user.findUnique({ where: { id: userId }, select: { id: true } })) !== null;
}

async function readExport(tx: Tx, userId: string): Promise<DataExport | null> {
  const user = await tx.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      authProvider: true,
      email: true,
      createdAt: true,
      favorites: { orderBy: [...ORDER] },
      consentEvents: { select: CONSENT_SELECT, orderBy: [...ORDER] },
      auditEvents: { select: { id: true, action: true, createdAt: true }, orderBy: [...ORDER] },
      connections: { select: CONNECTION_SELECT, orderBy: [...ORDER] },
    },
  });
  if (!user) return null;
  return {
    exportedAt: new Date().toISOString(),
    profile: {
      id: user.id,
      authProvider: user.authProvider,
      email: user.email,
      createdAt: user.createdAt.toISOString(),
    },
    favorites: user.favorites.map((f) => ({
      id: f.id,
      label: f.label,
      displayName: f.displayName,
      coordinates: { lat: f.latitude, lng: f.longitude },
      createdAt: f.createdAt.toISOString(),
      updatedAt: f.updatedAt.toISOString(),
    })),
    consentEvents: user.consentEvents.map(toConsent),
    auditEvents: user.auditEvents.map(toAudit),
    connections: user.connections.map((c) => ({
      id: c.id,
      provider: c.provider.toLowerCase() as ConnectionProviderId,
      status: c.status,
      createdAt: c.createdAt.toISOString(),
    })),
  };
}
