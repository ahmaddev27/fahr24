import * as AppleAuthentication from 'expo-apple-authentication';
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import type { SocialSignIn, SocialSignInResult } from './ports';

WebBrowser.maybeCompleteAuthSession();

const GOOGLE_ISSUER = 'https://accounts.google.com';
const CANCELLED: SocialSignInResult = { status: 'cancelled' };

function isCancelled(error: unknown): boolean {
  return (error as { code?: string } | null)?.code === 'ERR_REQUEST_CANCELED';
}

async function signInWithApple(hashedNonce: string): Promise<SocialSignInResult> {
  try {
    // The identity token's nonce claim is the hashed nonce passed here. No scopes requested: the API needs only the stable subject, never name or email.
    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [],
      nonce: hashedNonce,
    });
    if (!credential.identityToken) throw new Error('missing identity token');
    return { status: 'success', idToken: credential.identityToken };
  } catch (error) {
    if (isCancelled(error)) return CANCELLED;
    throw error;
  }
}

/** The OAuth client id is public by design (not a secret) and is read from EXPO_PUBLIC_GOOGLE_CLIENT_ID. */
async function signInWithGoogle(hashedNonce: string): Promise<SocialSignInResult> {
  const clientId = process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID;
  if (!clientId) throw new Error('Google sign-in is not configured');
  const discovery = await AuthSession.fetchDiscoveryAsync(GOOGLE_ISSUER);
  const request = new AuthSession.AuthRequest({
    clientId,
    redirectUri: AuthSession.makeRedirectUri({ scheme: 'fahr24' }),
    responseType: AuthSession.ResponseType.IdToken,
    scopes: ['openid'],
    extraParams: { nonce: hashedNonce },
  });
  const result = await request.promptAsync(discovery);
  if (result.type === 'success' && result.params.id_token) {
    return { status: 'success', idToken: result.params.id_token };
  }
  if (result.type === 'cancel' || result.type === 'dismiss') return CANCELLED;
  throw new Error('google sign-in failed');
}

export const expoSocialSignIn: SocialSignIn = { signInWithApple, signInWithGoogle };

export function isAppleSignInAvailable(): Promise<boolean> {
  return AppleAuthentication.isAvailableAsync();
}
