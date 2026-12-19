import { describe, expect, it, vi } from 'vitest';
import type { AuthClient, DeleteResult, LoginResult, MeResult } from '../api/auth';
import { AuthController, type AuthState } from './authController';
import type { SocialSignIn, SocialSignInResult } from './ports';
import { TokenSession } from './tokenSession';
import { FakeTokenStore } from './fakes';
import type { CreateSignInNonce } from './ports';

const NONCE = { raw: 'r'.repeat(64), hashed: 'h'.repeat(64) };
const createNonce: CreateSignInNonce = vi.fn().mockResolvedValue(NONCE);

const token = {
  accessToken: 'access-1',
  tokenType: 'Bearer' as const,
  expiresInSeconds: 3600,
  expiresAt: '2099-01-01T00:00:00.000Z',
};
const loginOk: LoginResult = { status: 'success', token };
const meUser: MeResult = { status: 'success', me: { kind: 'authenticated', userId: 'user-1' } };

function setup(
  overrides: Partial<AuthClient> = {},
  social: Partial<SocialSignIn> = {},
  stored = null,
) {
  const store = new FakeTokenStore(stored);
  const session = new TokenSession(store);
  const api: AuthClient = {
    login: vi.fn().mockResolvedValue(loginOk),
    me: vi.fn().mockResolvedValue(meUser),
    deleteAccount: vi.fn().mockResolvedValue({ status: 'success' } satisfies DeleteResult),
    ...overrides,
  };
  const idResult: SocialSignInResult = { status: 'success', idToken: 'provider-id-token-0000000' };
  const socialSignIn: SocialSignIn = {
    signInWithApple: vi.fn().mockResolvedValue(idResult),
    signInWithGoogle: vi.fn().mockResolvedValue(idResult),
    ...social,
  };
  const controller = new AuthController({ socialSignIn, api, session, createNonce });
  const states: AuthState['status'][] = [];
  controller.subscribe(() => states.push(controller.getState().status));
  return { controller, api, store, session, socialSignIn, states };
}

describe('AuthController sign in', () => {
  it('goes signedOut -> signingIn -> signedIn and stores the token', async () => {
    const { controller, api, store, states, socialSignIn } = setup();
    expect(controller.getState()).toEqual({ status: 'signedOut' });
    await controller.signIn('apple');
    expect(states).toEqual(['signingIn', 'signedIn']);
    expect(controller.getState()).toEqual({ status: 'signedIn', userId: 'user-1', error: null });
    expect(socialSignIn.signInWithApple).toHaveBeenCalledWith(NONCE.hashed);
    expect(api.login).toHaveBeenCalledWith('apple', {
      idToken: 'provider-id-token-0000000',
      nonce: NONCE.raw,
    });
    expect(store.stored).toEqual({ accessToken: 'access-1', expiresAt: token.expiresAt });
  });

  it('uses the Google flow for google', async () => {
    const { controller, api, socialSignIn } = setup();
    await controller.signIn('google');
    expect(socialSignIn.signInWithGoogle).toHaveBeenCalledWith(NONCE.hashed);
    expect(api.login).toHaveBeenCalledWith('google', expect.any(Object));
  });

  it('enters error and stores nothing when native sign-in fails', async () => {
    const { controller, store, api } = setup(
      {},
      { signInWithApple: vi.fn().mockRejectedValue(new Error('x')) },
    );
    await controller.signIn('apple');
    expect(controller.getState()).toEqual({ status: 'error', kind: 'providerFailed' });
    expect(store.writes).toEqual([]);
    expect(api.login).not.toHaveBeenCalled();
  });

  it('returns quietly to signedOut when the user cancels', async () => {
    const cancelled = vi.fn().mockResolvedValue({ status: 'cancelled' });
    const { controller, store } = setup({}, { signInWithGoogle: cancelled });
    await controller.signIn('google');
    expect(controller.getState()).toEqual({ status: 'signedOut' });
    expect(store.writes).toEqual([]);
  });

  it('enters error and stores nothing when our API rejects the token', async () => {
    const login = vi.fn().mockResolvedValue({ status: 'error', kind: 'unauthorized' });
    const { controller, store } = setup({ login });
    await controller.signIn('apple');
    expect(controller.getState()).toEqual({ status: 'error', kind: 'unauthorized' });
    expect(store.writes).toEqual([]);
  });
});

describe('AuthController session', () => {
  it('sign out clears the stored token and returns to guest', async () => {
    const { controller, store, session } = setup();
    await controller.signIn('apple');
    await controller.signOut();
    expect(controller.getState()).toEqual({ status: 'signedOut' });
    expect(store.stored).toBeNull();
    expect(session.getAccessToken()).toBeNull();
  });

  it('delete account calls the API, clears the token and signs out', async () => {
    const { controller, api, store } = setup();
    await controller.signIn('apple');
    await controller.deleteAccount();
    expect(api.deleteAccount).toHaveBeenCalledTimes(1);
    expect(store.stored).toBeNull();
    expect(controller.getState()).toEqual({ status: 'signedOut' });
  });

  it('keeps the session and reports the error when delete fails', async () => {
    const deleteAccount = vi.fn().mockResolvedValue({ status: 'error', kind: 'server' });
    const { controller, store } = setup({ deleteAccount });
    await controller.signIn('apple');
    await controller.deleteAccount();
    expect(controller.getState()).toEqual({
      status: 'signedIn',
      userId: 'user-1',
      error: 'server',
    });
    expect(store.stored).not.toBeNull();
  });

  it('restore resumes a stored session', async () => {
    const { controller } = setup({}, {}, {
      accessToken: 'a',
      expiresAt: '2099-01-01T00:00:00.000Z',
    } as never);
    await controller.restore();
    expect(controller.getState().status).toBe('signedIn');
  });

  it('restore with no token stays signedOut and makes no API call', async () => {
    const { controller, api } = setup();
    await controller.restore();
    expect(controller.getState()).toEqual({ status: 'signedOut' });
    expect(api.me).not.toHaveBeenCalled();
  });

  it('restore drops a token the server rejects', async () => {
    const me = vi.fn().mockResolvedValue({ status: 'error', kind: 'unauthorized' });
    const { controller, store } = setup({ me }, {}, {
      accessToken: 'a',
      expiresAt: '2099-01-01T00:00:00.000Z',
    } as never);
    await controller.restore();
    expect(controller.getState()).toEqual({ status: 'signedOut' });
    expect(store.stored).toBeNull();
  });

  it('never logs tokens or ids', async () => {
    const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((m) =>
      vi.spyOn(console, m),
    );
    const { controller } = setup();
    await controller.signIn('apple');
    await controller.signOut();
    spies.forEach((spy) => expect(spy).not.toHaveBeenCalled());
    spies.forEach((spy) => spy.mockRestore());
  });
});
