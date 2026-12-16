/** Injectable boundaries so the auth flow is testable offline; real adapters live beside them. */

export type SocialProvider = 'apple' | 'google';

export type SocialSignInResult = { status: 'success'; idToken: string } | { status: 'cancelled' };

/** Native provider sign-in. Resolves with a provider identity token; rejects on failure. */
export interface SocialSignIn {
  signInWithApple(): Promise<SocialSignInResult>;
  signInWithGoogle(): Promise<SocialSignInResult>;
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
