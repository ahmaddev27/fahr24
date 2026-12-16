import type { Favorite, FavoriteInput } from '@fahr24/contracts';
import type { FavoritesClient, FavoritesErrorKind } from '../api/favorites';

export type FavoritesState =
  | { status: 'loading' }
  | { status: 'ready'; favorites: Favorite[]; error: FavoritesErrorKind | null }
  | { status: 'guest' }
  | { status: 'error'; kind: FavoritesErrorKind };

export type SaveOutcome =
  { status: 'saved' } | { status: 'guest' } | { status: 'error'; kind: FavoritesErrorKind };

/** What a tapped favorite drops into a search field: the display text plus the coordinates. */
export interface QuickFill {
  address: string;
  coordinates: Favorite['coordinates'];
}

export function quickFill(favorite: Favorite): QuickFill {
  return { address: favorite.displayName, coordinates: favorite.coordinates };
}

const LABEL_ORDER: Record<Favorite['label'], number> = { HOME: 0, WORK: 1, SAVED: 2 };

/** Home first, then Work, then Saved; stable within a label. */
export function sortFavorites(favorites: readonly Favorite[]): Favorite[] {
  return [...favorites].sort((a, b) => LABEL_ORDER[a.label] - LABEL_ORDER[b.label]);
}

/**
 * Framework-free state machine: loading -> ready | guest | error.
 * Unauthorized responses become the guest state, never an error screen. Favorite content (names,
 * coordinates) is held in memory only and never logged.
 */
export class FavoritesController {
  private state: FavoritesState = { status: 'loading' };
  private readonly listeners = new Set<() => void>();

  constructor(private readonly api: FavoritesClient) {}

  getState = (): FavoritesState => this.state;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  /** A signed-out user never reaches the network. */
  markGuest(): void {
    this.update({ status: 'guest' });
  }

  async load(): Promise<void> {
    this.update({ status: 'loading' });
    await this.refresh();
  }

  async save(input: FavoriteInput): Promise<SaveOutcome> {
    const result = await this.api.create(input);
    if (result.status === 'error') return this.fail(result.kind);
    await this.refresh();
    return { status: 'saved' };
  }

  async remove(id: string): Promise<void> {
    const result = await this.api.remove(id);
    if (result.status === 'error') {
      this.fail(result.kind);
      return;
    }
    if (this.state.status === 'ready') {
      this.update({
        status: 'ready',
        favorites: this.state.favorites.filter((favorite) => favorite.id !== id),
        error: null,
      });
    }
  }

  private async refresh(): Promise<void> {
    const result = await this.api.list();
    if (result.status === 'error') {
      this.update(
        result.kind === 'unauthorized'
          ? { status: 'guest' }
          : { status: 'error', kind: result.kind },
      );
      return;
    }
    this.update({ status: 'ready', favorites: sortFavorites(result.favorites), error: null });
  }

  /** Keeps an already-loaded list visible and surfaces the failure beside it. */
  private fail(
    kind: FavoritesErrorKind,
  ): { status: 'guest' } | { status: 'error'; kind: FavoritesErrorKind } {
    if (kind === 'unauthorized') {
      this.update({ status: 'guest' });
      return { status: 'guest' };
    }
    if (this.state.status === 'ready') {
      this.update({ ...this.state, error: kind });
    }
    return { status: 'error', kind };
  }

  private update(next: FavoritesState): void {
    this.state = next;
    this.listeners.forEach((listener) => listener());
  }
}
