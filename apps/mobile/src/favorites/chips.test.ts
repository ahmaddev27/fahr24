import { describe, expect, it } from 'vitest';
import type { Favorite } from '@fahr24/contracts';
import { favoriteChips, MAX_CHIPS } from './chips';

const fav = (id: string, label: Favorite['label'], displayName = id): Favorite => ({
  id,
  label,
  displayName,
  coordinates: { lat: 52.5, lng: 13.4 },
  createdAt: '2026-12-16T10:00:00.000Z',
  updatedAt: '2026-12-16T10:00:00.000Z',
});

describe('favoriteChips', () => {
  it('puts Home and Work first', () => {
    const chips = favoriteChips([fav('a', 'SAVED'), fav('b', 'WORK'), fav('c', 'HOME')]);
    expect(chips.map((chip) => chip.favorite.id)).toEqual(['c', 'b', 'a']);
  });

  it('uses the label key for Home and Work, the name for saved places', () => {
    const [home, saved] = favoriteChips([fav('c', 'HOME', 'x'), fav('a', 'SAVED', 'Flughafen')]);
    expect(home).toMatchObject({ labelKey: 'favorites.labels.HOME', text: null });
    expect(saved).toMatchObject({ text: 'Flughafen' });
  });

  it('caps the number of chips', () => {
    const many = Array.from({ length: 20 }, (_, i) => fav(`s${i}`, 'SAVED'));
    expect(favoriteChips(many)).toHaveLength(MAX_CHIPS);
  });
});
