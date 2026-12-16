/** Injectable boundary for the OAuth redirect round-trip so the flow is testable offline. */

export type AuthorizationResult =
  | { status: 'success'; code: string; state: string }
  | { status: 'cancelled' };

/**
 * Opens the provider authorize URL in the system browser and resolves with the one-time code and
 * state delivered to the redirect URI. Rejects on failure. Never asks for or sees credentials.
 */
export interface AuthorizationBrowser {
  authorize(authorizeUrl: string, redirectUri: string): Promise<AuthorizationResult>;
}
