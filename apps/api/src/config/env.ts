import { z } from "zod";

/** Real providers governed by feature flags. The demo provider has its own gate and is not listed. */
export const FLAG_PROVIDER_IDS = ["bolt", "freenow"] as const;
export type FlagProviderId = (typeof FLAG_PROVIDER_IDS)[number];
const FlagProviderIdSchema = z.enum(FLAG_PROVIDER_IDS);

const csvProviders = z
  .string()
  .default(FLAG_PROVIDER_IDS.join(","))
  .transform((v) => v.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean))
  .pipe(z.array(FlagProviderIdSchema));

const jsonCityProviders = z
  .string()
  .default("{}")
  .transform((v, ctx) => {
    try {
      return JSON.parse(v) as unknown;
    } catch {
      ctx.addIssue({ code: "custom", message: "must be valid JSON" });
      return z.NEVER;
    }
  })
  .pipe(z.record(z.string().min(1), z.array(FlagProviderIdSchema)))
  .transform((m) => Object.fromEntries(Object.entries(m).map(([k, v]) => [k.trim().toLowerCase(), v])));

export const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  FAHR24_ENABLE_DEMO_PROVIDER: z.string().optional(),
  FAHR24_ENABLED_PROVIDERS: csvProviders,
  FAHR24_CITY_PROVIDERS: jsonCityProviders,
  GOOGLE_MAPS_API_KEY: z.string().optional(),
  // Optional until a runtime consumer (F24-203+) needs it; the API boots without a database.
  DATABASE_URL: z.string().min(1).optional(),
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
