import { createHash } from 'node:crypto';

/** Longest a consumed nonce is remembered; Google and Apple identity tokens live at most an hour. */
export const NONCE_MAX_TTL_MS = 60 * 60 * 1000;

/** Provider-side form of the nonce: the app hands SHA-256(rawNonce) as lowercase hex to Apple and Google. */
export function hashNonce(rawNonce: string): string {
  return createHash('sha256').update(rawNonce).digest('hex');
}

/**
 * Persistence port for single-use sign-in nonces (F-05). Shared storage, so a replay is refused on any
 * API instance. Only the hash is stored, never the raw nonce or a token.
 */
export interface SocialNonceStore {
  /** Atomically records the hash until `expiresAt`. Resolves false when it was already consumed. */
  consume(nonceHash: string, expiresAt: Date): Promise<boolean>;
}

/** Fails closed: used when no database is configured (sign-in is disabled then anyway). */
export class DisabledSocialNonceStore implements SocialNonceStore {
  async consume(): Promise<boolean> {
    return false;
  }
}
