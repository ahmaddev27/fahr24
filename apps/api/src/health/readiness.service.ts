import { HttpException, HttpStatus, Inject, Injectable, Logger } from '@nestjs/common';
import type { PrismaClient } from '../db/prisma-client';
import { PRISMA_CLIENT } from '../db/prisma.tokens';

export interface ReadinessStatus {
  status: 'ready';
}

export const READINESS_TIMEOUT_MS = 2000;

function unavailable(code: string, message: string): HttpException {
  return new HttpException({ code, message }, HttpStatus.SERVICE_UNAVAILABLE);
}

/** Readiness = "can serve traffic": the shared client reaches the database. Liveness stays in HealthService. */
@Injectable()
export class ReadinessService {
  private readonly logger = new Logger(ReadinessService.name);

  constructor(@Inject(PRISMA_CLIENT) private readonly prisma: PrismaClient | null) {}

  async check(): Promise<ReadinessStatus> {
    if (!this.prisma) throw unavailable('DATABASE_NOT_CONFIGURED', 'Database is not configured');
    try {
      await this.withTimeout(this.prisma.$queryRaw`SELECT 1`);
    } catch (error) {
      // Class name only: driver messages can carry hosts and connection details.
      this.logger.warn(
        `Readiness check failed (${error instanceof Error ? error.name : 'unknown'})`,
      );
      throw unavailable('DATABASE_UNAVAILABLE', 'Database is not reachable');
    }
    return { status: 'ready' };
  }

  private withTimeout<T>(work: Promise<T>): Promise<T> {
    let timer: NodeJS.Timeout | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('timeout')), READINESS_TIMEOUT_MS);
    });
    return Promise.race([work, timeout]).finally(() => clearTimeout(timer));
  }
}
