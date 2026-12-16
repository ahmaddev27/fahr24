import type { Connection, ConnectionProviderId } from '@fahr24/contracts';
import type { ConnectionsClient, ConnectionsErrorKind } from '../api/connections';
import { isRealProvider } from './presentation';
import type { AuthorizationBrowser } from './ports';

export type ConnectionsFailureKind = ConnectionsErrorKind | 'browserFailed' | 'cancelled';

export type ConnectionsState =
  | { status: 'loading' }
  | { status: 'guest' }
  | { status: 'error'; kind: ConnectionsErrorKind }
  | {
      status: 'ready';
      connections: Connection[];
      /** Providers the server refused (409); shown disabled. */
      unavailable: ConnectionProviderId[];
      busy: ConnectionProviderId | null;
      error: ConnectionsFailureKind | null;
    };

type Ready = Extract<ConnectionsState, { status: 'ready' }>;

export interface ConnectionsControllerOptions {
  api: ConnectionsClient;
  browser: AuthorizationBrowser;
  /** Must match the server redirect allowlist. */
  redirectUri: string;
}

/**
 * Framework-free state machine: loading -> ready | guest | error.
 * OAuth redirect only: no credentials are ever requested. Codes, states and URLs stay in local
 * variables and are never logged or stored; failures are reduced to a category.
 */
export class ConnectionsController {
  private state: ConnectionsState = { status: 'loading' };
  private readonly listeners = new Set<() => void>();

  constructor(private readonly options: ConnectionsControllerOptions) {}

  getState = (): ConnectionsState => this.state;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  async load(): Promise<void> {
    const unavailable = this.state.status === 'ready' ? this.state.unavailable : [];
    const result = await this.options.api.list();
    if (result.status === 'success') {
      return this.update({
        status: 'ready',
        connections: result.connections,
        unavailable,
        busy: null,
        error: null,
      });
    }
    this.update(
      result.kind === 'unauthorized' ? { status: 'guest' } : { status: 'error', kind: result.kind },
    );
  }

  async connect(provider: ConnectionProviderId): Promise<void> {
    const ready = this.idleReady();
    if (!ready || isRealProvider(provider)) return;
    this.update({ ...ready, busy: provider, error: null });
    const failure = await this.runOAuth(provider);
    if (failure === 'providerUnavailable') this.markUnavailable(provider);
    else if (failure === 'unauthorized') return this.update({ status: 'guest' });
    await this.refresh(failure);
  }

  async disconnect(provider: ConnectionProviderId): Promise<void> {
    const ready = this.idleReady();
    if (!ready) return;
    this.update({ ...ready, busy: provider, error: null });
    const result = await this.options.api.disconnect(provider);
    if (result.status === 'error' && result.kind === 'unauthorized')
      return this.update({ status: 'guest' });
    await this.refresh(result.status === 'error' ? result.kind : null);
  }

  private async runOAuth(provider: ConnectionProviderId): Promise<ConnectionsFailureKind | null> {
    const { api, redirectUri } = this.options;
    const authorized = await api.authorize(provider, redirectUri);
    if (authorized.status === 'error') return authorized.kind;
    const redirect = await this.openBrowser(authorized.authorization.authorizeUrl);
    if (redirect === 'browserFailed' || redirect.status === 'cancelled') {
      return redirect === 'browserFailed' ? redirect : 'cancelled';
    }
    const connected = await api.callback(provider, { code: redirect.code, state: redirect.state });
    return connected.status === 'error' ? connected.kind : null;
  }

  private async openBrowser(authorizeUrl: string) {
    try {
      return await this.options.browser.authorize(authorizeUrl, this.options.redirectUri);
    } catch {
      // Browser error text is dropped on purpose: it may echo the redirect URL.
      return 'browserFailed' as const;
    }
  }

  /** Re-reads the list; keeps the action error visible unless the list itself fails. */
  private async refresh(error: ConnectionsFailureKind | null): Promise<void> {
    await this.load();
    if (this.state.status === 'ready' && error && error !== 'cancelled') {
      this.update({ ...this.state, error });
    }
  }

  private markUnavailable(provider: ConnectionProviderId): void {
    if (this.state.status !== 'ready' || this.state.unavailable.includes(provider)) return;
    this.state = { ...this.state, unavailable: [...this.state.unavailable, provider] };
  }

  private idleReady(): Ready | null {
    return this.state.status === 'ready' && this.state.busy === null ? this.state : null;
  }

  private update(next: ConnectionsState): void {
    this.state = next;
    this.listeners.forEach((listener) => listener());
  }
}
