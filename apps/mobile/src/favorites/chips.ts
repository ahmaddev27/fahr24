import type { Favorite } from '@fahr24/contracts';
import { sortFavorites } from './favoritesController';

export const MAX_CHIPS = 6;

export interface FavoriteChip {
  favorite: Favorite;
  /** i18n key for Home and Work; saved places show their own name instead. */
  labelKey: string;
  text: string | null;
}

/** Quick-fill chips for the start screen: Home, Work, then saved places, capped. */
export function favoriteChips(favorites: readonly Favorite[]): FavoriteChip[] {
  return sortFavorites(favorites)
    .slice(0, MAX_CHIPS)
    .map((favorite) => ({
      favorite,
      labelKey: `favorites.labels.${favorite.label}`,
      text: favorite.label === 'SAVED' ? favorite.displayName : null,
    }));
}
