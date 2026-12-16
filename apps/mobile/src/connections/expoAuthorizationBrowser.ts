import * as WebBrowser from 'expo-web-browser';
import type { AuthorizationBrowser, AuthorizationResult } from './ports';

const CANCELLED: AuthorizationResult = { status: 'cancelled' };

/** Extracts code and state from the redirect URL; the values are returned, never logged. */
export function parseRedirect(url: string): AuthorizationResult {
  const params = new URL(url).searchParams;
  const code = params.get('code');
  const state = params.get('state');
  return code && state ? { status: 'success', code, state } : CANCELLED;
}

export const expoAuthorizationBrowser: AuthorizationBrowser = {
  async authorize(authorizeUrl, redirectUri) {
    const result = await WebBrowser.openAuthSessionAsync(authorizeUrl, redirectUri);
    return result.type === 'success' ? parseRedirect(result.url) : CANCELLED;
  },
};
