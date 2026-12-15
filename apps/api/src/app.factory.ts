import { NestFactory } from "@nestjs/core";
import type { INestApplication } from "@nestjs/common";
import { ErrorEnvelopeFilter } from "./common/error-envelope.filter";
import { ZodValidationPipe } from "./common/zod-validation.pipe";

/** Global pipe + filter, shared by main.ts and tests so both exercise the same wiring. */
export function configureApp(app: INestApplication): INestApplication {
  app.useGlobalPipes(new ZodValidationPipe());
  app.useGlobalFilters(new ErrorEnvelopeFilter());
  return app;
}

export async function createApp(env: Record<string, string | undefined> = process.env) {
  const { AppModule } = await import("./app.module");
  const app = await NestFactory.create(AppModule.register(env));
  return configureApp(app);
}
