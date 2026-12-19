import { z } from 'zod';

/** Social identity providers supported by Fahr24 own auth (ADR-0009). Email/password is deferred. */
export const AuthProviderId = z.enum(['apple', 'google']);
export type AuthProviderId = z.infer<typeof AuthProviderId>;

/**
 * Provider-issued identity token (a JWT) plus the raw single-use nonce the app generated for this
 * attempt. Both are transient input, never stored or logged. The app gives the provider
 * SHA-256(nonce) as lowercase hex; the API recomputes it and compares it with the token's nonce claim.
 */
export const SocialLoginRequest = z.object({
  idToken: z.string().min(20).max(8192),
  nonce: z
    .string()
    .min(32)
    .max(128)
    .regex(/^[A-Za-z0-9_-]+$/),
});
export type SocialLoginRequest = z.infer<typeof SocialLoginRequest>;

/** Fahr24-signed short-lived access token. `expiresAt` is an ISO date-time. */
export const AuthTokenResponse = z.object({
  accessToken: z.string().min(1),
  tokenType: z.literal('Bearer'),
  expiresInSeconds: z.number().int().positive(),
  expiresAt: z.string().datetime({ offset: true }),
});
export type AuthTokenResponse = z.infer<typeof AuthTokenResponse>;

/** Resolved caller identity. Carries no email, name or token. */
export const MeResponse = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('guest') }),
  z.object({ kind: z.literal('authenticated'), userId: z.string().min(1) }),
]);
export type MeResponse = z.infer<typeof MeResponse>;
