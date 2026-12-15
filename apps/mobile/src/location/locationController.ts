import type { Coordinates } from '@fahr24/contracts';

export type PermissionStatus = 'granted' | 'denied' | 'undetermined';

/** Injectable boundary over the OS location API; the real one lives in expoLocationProvider. */
export interface LocationProvider {
  requestForegroundPermission(): Promise<PermissionStatus>;
  getCurrentPosition(): Promise<Coordinates>;
}

export type LocationState =
  | { status: 'idle' }
  | { status: 'requesting' }
  | { status: 'granted'; coordinates: Coordinates }
  | { status: 'denied' }
  | { status: 'error' };

export interface LocationControllerOptions {
  provider: LocationProvider;
  onLocation?: (coordinates: Coordinates) => void;
}

/**
 * Framework-free state machine: idle -> requesting -> granted | denied | error.
 * Coordinates are held in state only; they are never logged. Denial and errors are terminal
 * states the UI answers with the manual address fallback, so the flow is never blocked.
 */
export class LocationController {
  private state: LocationState = { status: 'idle' };
  private run = 0;
  private readonly listeners = new Set<() => void>();

  constructor(private readonly options: LocationControllerOptions) {}

  getState = (): LocationState => this.state;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  async request(): Promise<void> {
    if (this.state.status === 'requesting') return;
    const run = (this.run += 1);
    this.update({ status: 'requesting' });
    try {
      const permission = await this.options.provider.requestForegroundPermission();
      if (run !== this.run) return;
      if (permission !== 'granted') return this.update({ status: 'denied' });
      const coordinates = await this.options.provider.getCurrentPosition();
      if (run !== this.run) return;
      this.update({ status: 'granted', coordinates });
      this.options.onLocation?.(coordinates);
    } catch {
      // Error details are dropped on purpose: they could carry location data.
      if (run === this.run) this.update({ status: 'error' });
    }
  }

  /** Back to idle, e.g. when the user starts typing an address instead. */
  reset(): void {
    this.run += 1;
    this.update({ status: 'idle' });
  }

  dispose(): void {
    this.run += 1;
    this.listeners.clear();
  }

  private update(next: LocationState): void {
    this.state = next;
    this.listeners.forEach((listener) => listener());
  }
}
