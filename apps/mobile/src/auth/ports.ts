/** Injectable boundaries so the auth flow is testable offline; real adapters live beside them. */

export type SocialProvider = 'apple' | 'google';

export type SocialSignInResult = { status: 'success'; idToken: string } | { status: 'cancelled' };

/**
 * Per-attempt nonce (F-05). `raw` goes only to the Fahr24 API; `hashed` (SHA-256 of `raw`, lowercase hex)
 * goes to the provider, which reflects it as the identity token's `nonce` claim.
 */
export interface SignInNonce {
  raw: string;
  hashed: string;
}

export type CreateSignInNonce = () => Promise<SignInNonce>;

/** Native provider sign-in bound to the hashed nonce. Resolves with a provider identity token; rejects on failure. */
export interface SocialSignIn {
  signInWithApple(hashedNonce: string): Promise<SocialSignInResult>;
  signInWithGoogle(hashedNonce: string): Promise<SocialSignInResult>;
}

export interface StoredToken {
  accessToken: string;
  expiresAt: string;
}

/** Secure persistence for the Fahr24 access token. Never plain storage, never logged. */
export interface TokenStore {
  read(): Promise<StoredToken | null>;
  write(token: StoredToken): Promise<void>;
  clear(): Promise<void>;
}
