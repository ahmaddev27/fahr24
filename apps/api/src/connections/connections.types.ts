import type { Connection, ConnectionProviderId } from "@fahr24/contracts";

/** Server-side record of one in-flight authorization. Short-lived, in memory only, never logged. */
export interface OAuthFlow {
  readonly state: string;
  readonly userId: string;
  readonly provider: ConnectionProviderId;
  readonly redirectUri: string;
  readonly codeVerifier: string;
  readonly expiresAtMs: number;
}

export interface OAuthFlowStore {
  save(flow: OAuthFlow): void;
  /**
   * Single use: returns the flow and removes it, or null when unknown, expired or not owned.
   * `owns` runs before anything is removed, so a caller that fails it cannot burn someone else's flow.
   */
  takeIf(state: string, owns: (flow: OAuthFlow) => boolean): OAuthFlow | null;
}

export interface AuthorizeParams {
  readonly state: string;
  readonly codeChallenge: string;
  readonly redirectUri: string;
}

/** Port to one OAuth provider. Only the mock implements it; real providers have no implementation. */
export interface OAuthProviderGateway {
  authorize(params: AuthorizeParams): { authorizeUrl: string };
  /** True only when the code is valid and S256(codeVerifier) equals the challenge it was issued for. */
  exchange(input: { code: string; codeVerifier: string }): Promise<boolean>;
  revoke(connectionId: string): Promise<void>;
}

export interface ConnectionsSettings {
  readonly redirectUriAllowlist: readonly string[];
  readonly flowTtlMs: number;
}

/** Persistence port; every method is scoped by the owner id. Stores a reference only: no tokens. */
export interface ConnectionsRepository {
  list(userId: string): Promise<Connection[]>;
  upsert(userId: string, provider: ConnectionProviderId): Promise<Connection>;
  /** Returns the removed connections so the provider can be told to revoke them. */
  deleteByProvider(userId: string, provider: ConnectionProviderId): Promise<Connection[]>;
}
