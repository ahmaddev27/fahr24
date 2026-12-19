import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { getAuthClient } from '../api/auth';
import { AuthController, type AuthState } from './authController';
import { expoSocialSignIn } from './expoSocialSignIn';
import { createSignInNonce } from './signInNonce';
import { secureTokenStore } from './secureTokenStore';
import { TokenSession } from './tokenSession';

interface AuthContextValue {
  controller: AuthController;
  session: TokenSession;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const value = useMemo<AuthContextValue>(() => {
    const session = new TokenSession(secureTokenStore);
    const api = getAuthClient(session.getAccessToken);
    return {
      session,
      controller: new AuthController({
        socialSignIn: expoSocialSignIn,
        api,
        session,
        createNonce: createSignInNonce,
      }),
    };
  }, []);
  useEffect(() => {
    void value.controller.restore();
  }, [value]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): { state: AuthState; controller: AuthController } {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  const { controller } = context;
  const state = useSyncExternalStore(controller.subscribe, controller.getState);
  return { state, controller };
}

/** Exposes the in-memory access token getter to API clients; the token itself is never rendered. */
export function useAccessTokenGetter(): () => string | null {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAccessTokenGetter must be used inside AuthProvider');
  return context.session.getAccessToken;
}

export function useSession(): TokenSession {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useSession must be used inside AuthProvider');
  return context.session;
}
