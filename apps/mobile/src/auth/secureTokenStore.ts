import * as SecureStore from 'expo-secure-store';
import type { StoredToken, TokenStore } from './ports';

const KEY = 'fahr24.accessToken';

function isStoredToken(value: unknown): value is StoredToken {
  const candidate = value as Partial<StoredToken> | null;
  return typeof candidate?.accessToken === 'string' && typeof candidate.expiresAt === 'string';
}

/** Keychain / Keystore backed store; the only place the token touches disk. */
export const secureTokenStore: TokenStore = {
  async read() {
    const raw = await SecureStore.getItemAsync(KEY);
    if (!raw) return null;
    try {
      const parsed: unknown = JSON.parse(raw);
      return isStoredToken(parsed) ? parsed : null;
    } catch {
      return null;
    }
  },
  async write(token) {
    await SecureStore.setItemAsync(KEY, JSON.stringify(token));
  },
  async clear() {
    await SecureStore.deleteItemAsync(KEY);
  },
};
