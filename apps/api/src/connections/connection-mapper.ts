import type { Connection, ConnectionProviderId } from '@fahr24/contracts';

export const CONNECTION_SELECT = {
  id: true,
  provider: true,
  status: true,
  createdAt: true,
} as const;

export interface ConnectionRow {
  id: string;
  provider: string;
  status: 'CONNECTED';
  createdAt: Date;
}

/** The DB stores providers upper-case; the contract uses lower-case ids. */
export function toConnection(row: ConnectionRow): Connection {
  return {
    id: row.id,
    provider: row.provider.toLowerCase() as ConnectionProviderId,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
  };
}
