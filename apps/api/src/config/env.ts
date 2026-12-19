import { z } from 'zod';

/** Real providers governed by feature flags. The demo provider has its own gate and is not listed. */
export const FLAG_PROVIDER_IDS = ['bolt', 'freenow'] as const;
export type FlagProviderId = (typeof FLAG_PROVIDER_IDS)[number];
const FlagProviderIdSchema = z.enum(FLAG_PROVIDER_IDS);

const csvProviders = z
  .string()
  .default(FLAG_PROVIDER_IDS.join(','))
  .transform((v) =>
    v
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
  )
  .pipe(z.array(FlagProviderIdSchema));

const jsonCityProviders = z
  .string()
  .default('{}')
  .transform((v, ctx) => {
    try {
      return JSON.parse(v) as unknown;
    } catch {
      ctx.addIssue({ code: 'custom', message: 'must be valid JSON' });
      return z.NEVER;
    }
  })
  .pipe(z.record(z.string().min(1), z.array(FlagProviderIdSchema)))
  .transform((m) =>
    Object.fromEntries(Object.entries(m).map(([k, v]) => [k.trim().toLowerCase(), v])),
  );

const emptyToUndefined = (v: unknown) => (v === '' ? undefined : v);

/** Empty (as in a copied .env.example) means unset, so auth stays disabled. */
const optionalSecret = z.preprocess(
  emptyToUndefined,
  z.string().min(32, 'must be at least 32 characters').optional(),
);

const csvClientIds = z
  .string()
  .default('')
  .transform((v) =>
    v
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  );

/** Unset or empty falls back to the app scheme in the Connection Manager settings. */
const csvUris = z.preprocess(
  emptyToUndefined,
  z
    .string()
    .transform((v) =>
      v
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    )
    .optional(),
);

export const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  // Bind address. Unset or empty keeps Nest's default (all interfaces); use 127.0.0.1 for local-only.
  HOST: z.preprocess(emptyToUndefined, z.string().trim().min(1).optional()),
  FAHR24_ENABLE_DEMO_PROVIDER: z.string().optional(),
  FAHR24_ENABLED_PROVIDERS: csvProviders,
  // Uber deep link (F24-105): off unless exactly "true". client_id is optional until the Uber app exists.
  FAHR24_ENABLE_UBER_DEEPLINK: z.string().optional(),
  UBER_CLIENT_ID: z.preprocess(emptyToUndefined, z.string().trim().min(1).optional()),
  FAHR24_CITY_PROVIDERS: jsonCityProviders,
  GOOGLE_MAPS_API_KEY: z.string().optional(),
  // Optional until a runtime consumer (F24-203+) needs it; the API boots without a database.
  DATABASE_URL: z.string().min(1).optional(),
  ROUTE_ESTIMATE_CACHE_TTL_SECONDS: z.coerce.number().int().min(0).max(3600).optional(),
  PLACES_RATE_LIMIT_MAX: z.coerce.number().int().min(1).optional(),
  PLACES_RATE_LIMIT_WINDOW_SECONDS: z.coerce.number().int().min(1).optional(),
  // Anonymous routes that cost Google Routes calls: /v1/routes/estimate and /v1/quotes/compare.
  ROUTES_RATE_LIMIT_MAX: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).optional()),
  ROUTES_RATE_LIMIT_WINDOW_SECONDS: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(1).optional(),
  ),
  // Abuse limits for signed-in users (F-14). Writes share one per-user budget; the cap is per user.
  FAVORITES_MAX_PER_USER: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(1).max(1000).default(50),
  ),
  WRITE_RATE_LIMIT_MAX: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).default(60)),
  WRITE_RATE_LIMIT_WINDOW_SECONDS: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(1).default(60),
  ),
  // Own auth (ADR-0009). All optional: without AUTH_JWT_SECRET every caller stays a guest.
  AUTH_JWT_SECRET: optionalSecret,
  AUTH_JWT_TTL_SECONDS: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(60).max(86400).default(3600),
  ),
  APPLE_CLIENT_IDS: csvClientIds,
  GOOGLE_CLIENT_IDS: csvClientIds,
  // Connection Manager skeleton (F24-307). The mock OAuth provider needs the flag and a non-production NODE_ENV.
  FAHR24_ENABLE_MOCK_OAUTH: z.string().optional(),
  CONNECTIONS_REDIRECT_URI_ALLOWLIST: csvUris,
});
export type Env = z.infer<typeof EnvSchema>;

export class InvalidEnvError extends Error {
  constructor(issues: string) {
    super('Invalid environment configuration: ' + issues);
    this.name = 'InvalidEnvError';
  }
}

/** Fails closed; only variable names are reported, never values. */
export function validateEnv(raw: Record<string, string | undefined>): Env {
  const result = EnvSchema.safeParse(raw);
  if (result.success) return result.data;
  const issues = result.error.issues.map((i) => i.path.join('.') + ': ' + i.message).join('; ');
  throw new InvalidEnvError(issues);
}
