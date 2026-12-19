import type { Favorite, FavoriteInput } from '@fahr24/contracts';

/** Raised when a second HOME or WORK would be created for the same user. */
export class FavoriteLabelTakenError extends Error {
  constructor() {
    super('Label already in use');
  }
}

/**
 * Persistence port. Every method takes the owner id and scopes the query by it,
 * so a favorite of another user is indistinguishable from a missing one (no IDOR).
 */
export interface FavoritesRepository {
  listByOwner(userId: string): Promise<Favorite[]>;
  /** One COUNT query; the service uses it for the per-user cap. */
  countByOwner(userId: string): Promise<number>;
  findOwned(userId: string, id: string): Promise<Favorite | null>;
  create(userId: string, input: FavoriteInput): Promise<Favorite>;
  /** Null when the favorite does not exist or is not owned by userId. */
  updateOwned(userId: string, id: string, input: FavoriteInput): Promise<Favorite | null>;
  /** False when the favorite does not exist or is not owned by userId. */
  deleteOwned(userId: string, id: string): Promise<boolean>;
}
