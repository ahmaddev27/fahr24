import { randomUUID } from 'node:crypto';
import type { Favorite, FavoriteInput } from '@fahr24/contracts';
import { FavoriteLabelTakenError, type FavoritesRepository } from './favorites.repository';

interface Row extends Favorite {
  readonly userId: string;
}

const UNIQUE_LABELS = new Set(['HOME', 'WORK']);

/** Test fake mirroring the owner scoping and the one-HOME/one-WORK rule. */
export class InMemoryFavoritesRepository implements FavoritesRepository {
  private readonly rows = new Map<string, Row>();

  async listByOwner(userId: string): Promise<Favorite[]> {
    return [...this.rows.values()].filter((r) => r.userId === userId).map(toFavorite);
  }

  async countByOwner(userId: string): Promise<number> {
    return [...this.rows.values()].filter((r) => r.userId === userId).length;
  }

  async findOwned(userId: string, id: string): Promise<Favorite | null> {
    const row = this.rows.get(id);
    return row?.userId === userId ? toFavorite(row) : null;
  }

  async create(userId: string, input: FavoriteInput): Promise<Favorite> {
    this.assertLabelFree(userId, input.label);
    const now = new Date().toISOString();
    const row: Row = { id: randomUUID(), userId, ...input, createdAt: now, updatedAt: now };
    this.rows.set(row.id, row);
    return toFavorite(row);
  }

  async updateOwned(userId: string, id: string, input: FavoriteInput): Promise<Favorite | null> {
    const row = this.rows.get(id);
    if (row?.userId !== userId) return null;
    this.assertLabelFree(userId, input.label, id);
    const next: Row = { ...row, ...input, updatedAt: new Date().toISOString() };
    this.rows.set(id, next);
    return toFavorite(next);
  }

  async deleteOwned(userId: string, id: string): Promise<boolean> {
    return this.rows.get(id)?.userId === userId && this.rows.delete(id);
  }

  /** Mirrors the ON DELETE CASCADE from User. */
  purgeOwner(userId: string): void {
    for (const [id, row] of this.rows) if (row.userId === userId) this.rows.delete(id);
  }

  private assertLabelFree(userId: string, label: string, exceptId?: string): void {
    if (!UNIQUE_LABELS.has(label)) return;
    const taken = [...this.rows.values()].some(
      (r) => r.userId === userId && r.label === label && r.id !== exceptId,
    );
    if (taken) throw new FavoriteLabelTakenError();
  }
}

function toFavorite({ userId: _owner, ...favorite }: Row): Favorite {
  return favorite;
}
