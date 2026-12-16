import { randomUUID } from 'node:crypto';
import type { Connection, ConnectionProviderId } from '@fahr24/contracts';
import type { ConnectionsRepository } from './connections.types';

interface Row extends Connection {
  readonly userId: string;
}

/** Test fake mirroring owner scoping and the (user, provider) uniqueness. */
export class InMemoryConnectionsRepository implements ConnectionsRepository {
  private readonly rows: Row[] = [];

  async list(userId: string): Promise<Connection[]> {
    return this.rows.filter((r) => r.userId === userId).map(toConnection);
  }

  async upsert(userId: string, provider: ConnectionProviderId): Promise<Connection> {
    const existing = this.rows.find((r) => r.userId === userId && r.provider === provider);
    if (existing) return toConnection(existing);
    const row: Row = {
      id: randomUUID(),
      userId,
      provider,
      status: 'CONNECTED',
      createdAt: new Date().toISOString(),
    };
    this.rows.push(row);
    return toConnection(row);
  }

  async deleteByProvider(userId: string, provider: ConnectionProviderId): Promise<Connection[]> {
    const removed = this.rows.filter((r) => r.userId === userId && r.provider === provider);
    for (const row of removed) this.rows.splice(this.rows.indexOf(row), 1);
    return removed.map(toConnection);
  }
}

function toConnection({ userId: _owner, ...connection }: Row): Connection {
  return connection;
}
