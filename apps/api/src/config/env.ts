import { z } from "zod";

export const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  FAHR24_ENABLE_DEMO_PROVIDER: z.string().optional(),
  GOOGLE_MAPS_API_KEY: z.string().optional(),
  ROUTE_ESTIMATE_CACHE_TTL_SECONDS: z.coerce.number().int().min(0).max(3600).optional(),
  PLACES_RATE_LIMIT_MAX: z.coerce.number().int().min(1).optional(),
  PLACES_RATE_LIMIT_WINDOW_SECONDS: z.coerce.number().int().min(1).optional(),
});
export type Env = z.infer<typeof EnvSchema>;

export class InvalidEnvError extends Error {
  constructor(issues: string) {
    super("Invalid environment configuration: " + issues);
    this.name = "InvalidEnvError";
  }
}

/** Fails closed; only variable names are reported, never values. */
export function validateEnv(raw: Record<string, string | undefined>): Env {
  const result = EnvSchema.safeParse(raw);
  if (result.success) return result.data;
  const issues = result.error.issues.map((i) => i.path.join(".") + ": " + i.message).join("; ");
  throw new InvalidEnvError(issues);
}
