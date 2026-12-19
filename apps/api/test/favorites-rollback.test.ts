import { describe, expect, it } from 'vitest';
import { InMemoryFavoritesRepository } from '../src/favorites/in-memory-favorites.repository';
import { FavoritesService } from '../src/favorites/favorites.service';

const input = {
  label: 'SAVED' as const,
  displayName: 'Brandenburger Tor',
  coordinates: { lat: 52.5163, lng: 13.3777 },
};

/** Cap 1; a parallel request already inserted a second row, so the post-insert count is over. */
class RacedRepository extends InMemoryFavoritesRepository {
  deleteCalls = 0;
  constructor(private failures: number) {
    super();
  }

  override async countByOwner(userId: string): Promise<number> {
    const real = await super.countByOwner(userId);
    return real === 0 ? 0 : real + 1;
  }

  override async deleteOwned(userId: string, id: string): Promise<boolean> {
    this.deleteCalls += 1;
    if (this.failures > 0) {
      this.failures -= 1;
      throw new Error('db down');
    }
    return super.deleteOwned(userId, id);
  }
}

const serviceFor = (repo: RacedRepository) => new FavoritesService(repo, 1);

describe('favorites cap rollback', () => {
  it('retries once and still answers 422 when the first rollback delete throws', async () => {
    const repo = new RacedRepository(1);
    await expect(serviceFor(repo).create('u1', input)).rejects.toMatchObject({
      response: { code: 'FAVORITES_LIMIT_REACHED' },
    });
    expect(repo.deleteCalls).toBe(2);
    expect(await repo.listByOwner('u1')).toHaveLength(0);
  });

  it('propagates the error when both rollback attempts fail', async () => {
    const repo = new RacedRepository(2);
    await expect(serviceFor(repo).create('u1', input)).rejects.toThrow('db down');
    expect(repo.deleteCalls).toBe(2);
  });

  it('does not retry when the first rollback succeeds', async () => {
    const repo = new RacedRepository(0);
    await expect(serviceFor(repo).create('u1', input)).rejects.toMatchObject({
      response: { code: 'FAVORITES_LIMIT_REACHED' },
    });
    expect(repo.deleteCalls).toBe(1);
  });
});
