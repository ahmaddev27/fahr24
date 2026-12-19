import {
  ConflictException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { Favorite, FavoriteInput, FavoritesListResponse } from '@fahr24/contracts';
import { FavoriteLabelTakenError, type FavoritesRepository } from './favorites.repository';
import { FAVORITES_MAX_PER_USER, FAVORITES_REPOSITORY } from './favorites.tokens';

/**
 * Another user's favorite answers 404, never 403: a 403 would confirm that the id exists.
 * Never log inputs or results here: they contain addresses and coordinates.
 */
@Injectable()
export class FavoritesService {
  constructor(
    @Inject(FAVORITES_REPOSITORY) private readonly repo: FavoritesRepository | null,
    @Inject(FAVORITES_MAX_PER_USER) private readonly maxPerUser: number,
  ) {}

  async list(userId: string): Promise<FavoritesListResponse> {
    return { favorites: await this.repository().listByOwner(userId) };
  }

  async get(userId: string, id: string): Promise<Favorite> {
    return found(await this.repository().findOwned(userId, id));
  }

  /**
   * Cap check is count-then-insert, so parallel requests could overshoot it. After the insert the
   * count is checked again and the new row is removed when it went over: concurrent requests may both
   * be refused, but the cap is never exceeded for good. The write rate limit bounds the burst anyway.
   */
  async create(userId: string, input: FavoriteInput): Promise<Favorite> {
    const repo = this.repository();
    if ((await repo.countByOwner(userId)) >= this.maxPerUser) throw limitReached();
    const created = await this.mapConflict(() => repo.create(userId, input));
    if ((await repo.countByOwner(userId)) > this.maxPerUser) {
      await rollbackInsert(repo, userId, created.id);
      throw limitReached();
    }
    return created;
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

/** One retry: the over-cap row must not stay behind. A second failure propagates as a 500. */
async function rollbackInsert(
  repo: FavoritesRepository,
  userId: string,
  id: string,
): Promise<void> {
  try {
    await repo.deleteOwned(userId, id);
  } catch {
    await repo.deleteOwned(userId, id);
  }
}

/** 422 rather than 409: the request is valid, the account is at its quota; 409 means label taken. */
function limitReached(): UnprocessableEntityException {
  return new UnprocessableEntityException({
    code: 'FAVORITES_LIMIT_REACHED',
    message: 'The maximum number of favorites is reached',
  });
}

function found<T>(value: T | null): T {
  if (value === null)
    throw new NotFoundException({ code: 'FAVORITE_NOT_FOUND', message: 'Favorite not found' });
  return value;
}
