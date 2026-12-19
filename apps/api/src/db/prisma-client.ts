import { Logger } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client';

const logger = new Logger('Prisma');

/**
 * Prisma must not print on its own: its error text quotes hosts, ports and query arguments
 * (addresses, coordinates). Errors arrive as events and only the target is logged.
 * Query logging stays off for the same reason.
 */
export const PRISMA_LOG = [{ emit: 'event', level: 'error' }] as const;

export function logPrismaError(event: {
  target: string;
  message?: string;
  timestamp?: Date;
}): void {
  logger.warn(`Database error (target=${event.target})`);
}

export function createPrismaClient(databaseUrl: string): PrismaClient {
  const client = new PrismaClient({
    adapter: new PrismaPg({ connectionString: databaseUrl }),
    log: [...PRISMA_LOG],
  });
  client.$on('error', logPrismaError);
  return client;
}

export type { PrismaClient };
