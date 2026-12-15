import "reflect-metadata";
import { createApp } from "./app.factory";
import { validateEnv } from "./config/env";

async function bootstrap(): Promise<void> {
  const { PORT } = validateEnv(process.env);
  const app = await createApp(process.env);
  await app.listen(PORT);
}

void bootstrap();
