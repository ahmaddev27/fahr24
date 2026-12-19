import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createPrismaClient, PRISMA_LOG, logPrismaError } from '../src/db/prisma-client';

afterEach(() => vi.restoreAllMocks());

describe('Prisma client logging', () => {
  it('never lets Prisma write to stdout or stderr itself', () => {
    expect(PRISMA_LOG.every((entry) => typeof entry === 'object' && entry.emit === 'event')).toBe(
      true,
    );
  });

  it('logs only the target of an error event, never its message', () => {
    const warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const error = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    logPrismaError({
      message: "Can't reach database server at db.internal:5432 address=Hauptstr. 1",
      target: 'quaint::connector',
      timestamp: new Date(),
    });
    const logged = JSON.stringify([...warn.mock.calls, ...error.mock.calls]);
    expect(logged).toContain('quaint::connector');
    expect(logged).not.toContain('db.internal');
    expect(logged).not.toContain('Hauptstr');
  });

  it('does not print a failed query to the console', async () => {
    // Prisma's built-in `log: ['error']` prints through console.error; vitest captures the
    // console, so spying on process.stderr would miss it.
    const printed = (['error', 'warn', 'info', 'log'] as const).map((method) =>
      vi.spyOn(console, method).mockImplementation(() => undefined),
    );
    vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const client = createPrismaClient('postgresql://u:p@127.0.0.1:1/x');
    await expect(client.$queryRaw`SELECT 1`).rejects.toThrow();
    await client.$disconnect();
    const written = JSON.stringify(printed.flatMap((spy) => spy.mock.calls));
    expect(written).not.toContain('127.0.0.1');
  });
});
