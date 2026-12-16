import type { Connection, ConnectionProviderId } from '@fahr24/contracts';
import type { PrismaClient } from '../generated/prisma/client';
import type { ConnectionsRepository } from './connections.types';

const SELECT = { id: true, provider: true, status: true, createdAt: true } as const;
type Row = { id: string; provider: string; status: 'CONNECTED'; createdAt: Date };

const toDb = (provider: ConnectionProviderId) =>
  provider.toUpperCase() as 'MOCK' | 'UBER' | 'BOLT' | 'FREENOW';

function toConnection(row: Row): Connection {
  return {
    id: row.id,
    provider: row.provider.toLowerCase() as ConnectionProviderId,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
  };
}

/** Every query carries userId in its WHERE clause. */
export class PrismaConnectionsRepository implements ConnectionsRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async list(userId: string): Promise<Connection[]> {
    const rows = await this.prisma.connection.findMany({
      where: { userId },
      select: SELECT,
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });
    return rows.map(toConnection);
  }

  async upsert(userId: string, provider: ConnectionProviderId): Promise<Connection> {
    const key = { userId_provider: { userId, provider: toDb(provider) } };
    const row = await this.prisma.connection.upsert({
      where: key,
      create: { userId, provider: toDb(provider) },
      update: {},
      select: SELECT,
    });
    return toConnection(row);
  }

  async deleteByProvider(userId: string, provider: ConnectionProviderId): Promise<Connection[]> {
    const where = { userId, provider: toDb(provider) };
    return this.prisma.$transaction(async (tx) => {
      const rows = await tx.connection.findMany({ where, select: SELECT });
      await tx.connection.deleteMany({ where });
      return rows.map(toConnection);
    });
  }
}
