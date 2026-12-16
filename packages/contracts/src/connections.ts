import { z } from 'zod';

/** Ride-platform providers the Connection Manager knows. Only MOCK can ever be connected; the rest await a real partnership. */
export const ConnectionProviderId = z.enum(['mock', 'uber', 'bolt', 'freenow']);
export type ConnectionProviderId = z.infer<typeof ConnectionProviderId>;

export const ConnectionStatus = z.enum(['CONNECTED']);
export type ConnectionStatus = z.infer<typeof ConnectionStatus>;

/** A reference that the user linked a provider. Holds no tokens, secrets or credentials. */
export const Connection = z.object({
  id: z.string().min(1),
  provider: ConnectionProviderId,
  status: ConnectionStatus,
  createdAt: z.string().datetime({ offset: true }),
});
export type Connection = z.infer<typeof Connection>;

export const ConnectionsListResponse = z.object({ connections: z.array(Connection) });
export type ConnectionsListResponse = z.infer<typeof ConnectionsListResponse>;

/** The redirect target must exactly match the server allowlist. */
export const AuthorizeRequest = z.object({ redirectUri: z.string().min(1).max(2048) });
export type AuthorizeRequest = z.infer<typeof AuthorizeRequest>;

export const AuthorizeResponse = z.object({
  authorizeUrl: z.string().min(1),
  state: z.string().min(1),
  expiresAt: z.string().datetime({ offset: true }),
});
export type AuthorizeResponse = z.infer<typeof AuthorizeResponse>;

export const CallbackRequest = z.object({
  code: z.string().min(1).max(512),
  state: z.string().min(1).max(512),
});
export type CallbackRequest = z.infer<typeof CallbackRequest>;
