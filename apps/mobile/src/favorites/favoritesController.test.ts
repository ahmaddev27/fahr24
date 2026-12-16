import type { Favorite, FavoriteInput } from '@fahr24/contracts';
import { describe, expect, it } from 'vitest';
import type {
  FavoriteResult,
  FavoritesClient,
  ListFavoritesResult,
  RemoveFavoriteResult,
} from '../api/favorites';
import { FavoritesController, quickFill } from './favoritesController';

const make = (id: string, label: Favorite['label'], lat = 52.5): Favorite => ({
  id,
  label,
  displayName: `Name ${id}`,
  coordinates: { lat, lng: 13.4 },
  createdAt: '2026-12-16T10:00:00.000Z',
  updatedAt: '2026-12-16T10:00:00.000Z',
});

class FakeApi implements FavoritesClient {
  stored: Favorite[] = [];
  listResult: ListFavoritesResult | null = null;
  createResult: FavoriteResult | null = null;
  removeResult: RemoveFavoriteResult | null = null;
  created: FavoriteInput[] = [];
  async list(): Promise<ListFavoritesResult> {
    return this.listResult ?? { status: 'success', favorites: [...this.stored] };
  }
  async create(input: FavoriteInput): Promise<FavoriteResult> {
    this.created.push(input);
    if (this.createResult) return this.createResult;
    const favorite = { ...make(`n${this.created.length}`, input.label), ...input };
    this.stored.push(favorite);
    return { status: 'success', favorite };
  }
  async update(): Promise<FavoriteResult> {
    return { status: 'error', kind: 'server' };
  }
  async remove(id: string): Promise<RemoveFavoriteResult> {
    if (this.removeResult) return this.removeResult;
    this.stored = this.stored.filter((f) => f.id !== id);
    return { status: 'success' };
  }
}

const input: FavoriteInput = {
  label: 'WORK',
  displayName: 'Office',
  coordinates: { lat: 1, lng: 2 },
};

describe('FavoritesController', () => {
  it('starts loading, then is ready with favorites ordered Home, Work, Saved', async () => {
    const api = new FakeApi();
    api.stored = [make('s', 'SAVED'), make('w', 'WORK'), make('h', 'HOME')];
    const controller = new FavoritesController(api);
    expect(controller.getState().status).toBe('loading');
    await controller.load();
    const state = controller.getState();
    expect(state.status === 'ready' && state.favorites.map((f) => f.id)).toEqual(['h', 'w', 's']);
  });

  it('turns an unauthorized list into the guest state without crashing', async () => {
    const api = new FakeApi();
    api.listResult = { status: 'error', kind: 'unauthorized' };
    const controller = new FavoritesController(api);
    await controller.load();
    expect(controller.getState()).toEqual({ status: 'guest' });
  });

  it('reports other load failures as an error state', async () => {
    const api = new FakeApi();
    api.listResult = { status: 'error', kind: 'disabled' };
    const controller = new FavoritesController(api);
    await controller.load();
    expect(controller.getState()).toEqual({ status: 'error', kind: 'disabled' });
  });

  it('markGuest skips the network', () => {
    const controller = new FavoritesController(new FakeApi());
    controller.markGuest();
    expect(controller.getState()).toEqual({ status: 'guest' });
  });

  it('save calls the api and refreshes the list', async () => {
    const api = new FakeApi();
    const controller = new FavoritesController(api);
    await controller.load();
    expect(await controller.save(input)).toEqual({ status: 'saved' });
    expect(api.created).toEqual([input]);
    const state = controller.getState();
    expect(state.status === 'ready' && state.favorites).toHaveLength(1);
  });

  it('surfaces labelTaken and keeps the loaded list', async () => {
    const api = new FakeApi();
    api.stored = [make('h', 'HOME')];
    const controller = new FavoritesController(api);
    await controller.load();
    api.createResult = { status: 'error', kind: 'labelTaken' };
    expect(await controller.save({ ...input, label: 'HOME' })).toEqual({
      status: 'error',
      kind: 'labelTaken',
    });
    const state = controller.getState();
    expect(state.status === 'ready' && state.error).toBe('labelTaken');
    expect(state.status === 'ready' && state.favorites).toHaveLength(1);
  });

  it('save without a session becomes guest', async () => {
    const api = new FakeApi();
    api.createResult = { status: 'error', kind: 'unauthorized' };
    const controller = new FavoritesController(api);
    expect(await controller.save(input)).toEqual({ status: 'guest' });
    expect(controller.getState()).toEqual({ status: 'guest' });
  });

  it('remove drops the favorite and keeps the others', async () => {
    const api = new FakeApi();
    api.stored = [make('h', 'HOME'), make('s', 'SAVED')];
    const controller = new FavoritesController(api);
    await controller.load();
    await controller.remove('h');
    const state = controller.getState();
    expect(state.status === 'ready' && state.favorites.map((f) => f.id)).toEqual(['s']);
  });

  it('a failed remove keeps the list and records the error', async () => {
    const api = new FakeApi();
    api.stored = [make('h', 'HOME')];
    const controller = new FavoritesController(api);
    await controller.load();
    api.removeResult = { status: 'error', kind: 'network' };
    await controller.remove('h');
    const state = controller.getState();
    expect(state.status === 'ready' && [state.favorites.length, state.error]).toEqual([
      1,
      'network',
    ]);
  });

  it('notifies subscribers on every transition', async () => {
    const controller = new FavoritesController(new FakeApi());
    let calls = 0;
    controller.subscribe(() => (calls += 1));
    await controller.load();
    expect(calls).toBe(2);
  });
});

describe('quickFill', () => {
  it('returns the display text and exact coordinates of the tapped favorite', () => {
    const favorite = make('h', 'HOME', 48.1);
    expect(quickFill(favorite)).toEqual({
      address: 'Name h',
      coordinates: { lat: 48.1, lng: 13.4 },
    });
  });
});
