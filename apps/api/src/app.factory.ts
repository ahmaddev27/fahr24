import { NestFactory } from '@nestjs/core';
import type { INestApplication } from '@nestjs/common';
import { ErrorEnvelopeFilter } from './common/error-envelope.filter';
import { ZodValidationPipe } from './common/zod-validation.pipe';
import { createRedactingLogger } from './logging/redacting-logger';

/** Global pipe + filter, shared by main.ts and tests so both exercise the same wiring. */
export function configureApp(app: INestApplication): INestApplication {
  disablePoweredBy(app);
  app.useLogger(createRedactingLogger());
  app.useGlobalPipes(new ZodValidationPipe());
  app.useGlobalFilters(new ErrorEnvelopeFilter());
  return app;
}

/** Do not advertise the framework in every response. */
function disablePoweredBy(app: INestApplication): void {
  const instance = app.getHttpAdapter().getInstance() as { disable?: (setting: string) => unknown };
  instance.disable?.('x-powered-by');
}

export async function createApp(env: Record<string, string | undefined> = process.env) {
  const { AppModule } = await import('./app.module');
  const app = await NestFactory.create(AppModule.register(env), {
    logger: createRedactingLogger(),
  });
  return configureApp(app);
}
