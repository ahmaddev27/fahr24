import {
  ConflictException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Favorite, FavoriteInput, FavoritesListResponse } from '@fahr24/contracts';
import { FavoriteLabelTakenError, type FavoritesRepository } from './favorites.repository';
import { FAVORITES_REPOSITORY } from './favorites.tokens';

/**
 * Another user's favorite answers 404, never 403: a 403 would confirm that the id exists.
 * Never log inputs or results here: they contain addresses and coordinates.
 */
@Injectable()
export class FavoritesService {
  constructor(@Inject(FAVORITES_REPOSITORY) private readonly repo: FavoritesRepository | null) {}

  async list(userId: string): Promise<FavoritesListResponse> {
    return { favorites: await this.repository().listByOwner(userId) };
  }

  async get(userId: string, id: string): Promise<Favorite> {
    return found(await this.repository().findOwned(userId, id));
  }

  create(userId: string, input: FavoriteInput): Promise<Favorite> {
    return this.mapConflict(() => this.repository().create(userId, input));
  }

  async update(userId: string, id: string, input: FavoriteInput): Promise<Favorite> {
    return found(await this.mapConflict(() => this.repository().updateOwned(userId, id, input)));
  }

  async remove(userId: string, id: string): Promise<void> {
    found((await this.repository().deleteOwned(userId, id)) || null);
  }

  private repository(): FavoritesRepository {
    if (this.repo) return this.repo;
    throw new HttpException(
      { code: 'FAVORITES_DISABLED', message: 'Favorites are not available' },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }

  private async mapConflict<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error) {
      if (!(error instanceof FavoriteLabelTakenError)) throw error;
      throw new ConflictException({
        code: 'FAVORITE_LABEL_TAKEN',
        message: 'HOME and WORK can only be saved once',
      });
    }
  }
}

function found<T>(value: T | null): T {
  if (value === null)
    throw new NotFoundException({ code: 'FAVORITE_NOT_FOUND', message: 'Favorite not found' });
  return value;
}
