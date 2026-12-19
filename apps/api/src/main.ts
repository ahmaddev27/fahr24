import 'reflect-metadata';
import { createApp } from './app.factory';
import { validateEnv } from './config/env';

async function bootstrap(): Promise<void> {
  const { PORT, HOST } = validateEnv(process.env);
  const app = await createApp(process.env);
  app.enableShutdownHooks();
  if (HOST) await app.listen(PORT, HOST);
  else await app.listen(PORT);
}

void bootstrap();
