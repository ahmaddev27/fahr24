import type { SocialLoginRequest } from '@fahr24/contracts';
import type { AuthClient, AuthErrorKind } from '../api/auth';
import type { CreateSignInNonce, SocialProvider, SocialSignIn } from './ports';
import type { TokenSession } from './tokenSession';

export type AuthFailureKind = AuthErrorKind | 'providerFailed';

export type AuthState =
  | { status: 'signedOut' }
  | { status: 'signingIn' }
  | { status: 'signedIn'; userId: string; error: AuthFailureKind | null }
  | { status: 'error'; kind: AuthFailureKind };

export interface AuthControllerOptions {
  socialSignIn: SocialSignIn;
  api: AuthClient;
  session: TokenSession;
  createNonce: CreateSignInNonce;
}

/**
 * Framework-free state machine: signedOut -> signingIn -> signedIn | error.
 * Tokens, provider identity tokens and user ids are held in state/memory only and never logged;
 * failures are reduced to a category so no payload can leak.
 */
export class AuthController {
  private state: AuthState = { status: 'signedOut' };
  private readonly listeners = new Set<() => void>();

  constructor(private readonly options: AuthControllerOptions) {}

  getState = (): AuthState => this.state;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  /** Resumes a stored session on app start; an invalid or expired one silently becomes a guest. */
  async restore(): Promise<void> {
    if (!(await this.options.session.load())) return this.update({ status: 'signedOut' });
    await this.resolvePrincipal();
  }

  async signIn(provider: SocialProvider): Promise<void> {
    if (this.state.status === 'signingIn') return;
    this.update({ status: 'signingIn' });
    const credential = await this.obtainCredential(provider);
    if (credential === null) return;
    const login = await this.options.api.login(provider, credential);
    if (login.status === 'error') return this.update({ status: 'error', kind: login.kind });
    const { accessToken, expiresAt } = login.token;
    await this.options.session.save({ accessToken, expiresAt });
    await this.resolvePrincipal();
  }

  async signOut(): Promise<void> {
    await this.options.session.clear();
    this.update({ status: 'signedOut' });
  }

  async deleteAccount(): Promise<void> {
    if (this.state.status !== 'signedIn') return;
    const result = await this.options.api.deleteAccount();
    if (result.status === 'error') {
      return this.update({ ...this.state, error: result.kind });
    }
    await this.signOut();
  }

  /** One fresh nonce per attempt: the provider gets its hash, the API gets the raw value. */
  private async obtainCredential(provider: SocialProvider): Promise<SocialLoginRequest | null> {
    try {
      const { socialSignIn, createNonce } = this.options;
      const nonce = await createNonce();
      const result =
        provider === 'apple'
          ? await socialSignIn.signInWithApple(nonce.hashed)
          : await socialSignIn.signInWithGoogle(nonce.hashed);
      if (result.status === 'success') return { idToken: result.idToken, nonce: nonce.raw };
      this.update({ status: 'signedOut' });
    } catch {
      // Provider error text is dropped on purpose: it may echo identity data.
      this.update({ status: 'error', kind: 'providerFailed' });
    }
    return null;
  }

  private async resolvePrincipal(): Promise<void> {
    const result = await this.options.api.me();
    if (result.status === 'success' && result.me.kind === 'authenticated') {
      return this.update({ status: 'signedIn', userId: result.me.userId, error: null });
    }
    if (result.status === 'error' && result.kind !== 'unauthorized') {
      return this.update({ status: 'error', kind: result.kind });
    }
    await this.signOut();
  }

  private update(next: AuthState): void {
    this.state = next;
    this.listeners.forEach((listener) => listener());
  }
}
