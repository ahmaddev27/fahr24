import type { Favorite, FavoriteInput } from '@fahr24/contracts';
import { Prisma, type PrismaClient } from '../generated/prisma/client';
import { FavoriteLabelTakenError, type FavoritesRepository } from './favorites.repository';

interface Row {
  id: string;
  label: Favorite['label'];
  displayName: string;
  latitude: number;
  longitude: number;
  createdAt: Date;
  updatedAt: Date;
}

const SELECT = {
  id: true,
  label: true,
  displayName: true,
  latitude: true,
  longitude: true,
  createdAt: true,
  updatedAt: true,
} as const;

function toFavorite(row: Row): Favorite {
  return {
    id: row.id,
    label: row.label,
    displayName: row.displayName,
    coordinates: { lat: row.latitude, lng: row.longitude },
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toColumns(input: FavoriteInput) {
  return {
    label: input.label,
    displayName: input.displayName,
    latitude: input.coordinates.lat,
    longitude: input.coordinates.lng,
  };
}

function hasCode(error: unknown, code: string): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;
}

/** Every query carries userId in its WHERE clause: ownership is enforced by the database, not after the fetch. */
export class PrismaFavoritesRepository implements FavoritesRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async listByOwner(userId: string): Promise<Favorite[]> {
    const rows = await this.prisma.favorite.findMany({
      where: { userId },
      select: SELECT,
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });
    return rows.map(toFavorite);
  }

  async countByOwner(userId: string): Promise<number> {
    return this.prisma.favorite.count({ where: { userId } });
  }

  async findOwned(userId: string, id: string): Promise<Favorite | null> {
    const row = await this.prisma.favorite.findFirst({ where: { id, userId }, select: SELECT });
    return row ? toFavorite(row) : null;
  }

  async create(userId: string, input: FavoriteInput): Promise<Favorite> {
    try {
      return toFavorite(
        await this.prisma.favorite.create({
          data: { userId, ...toColumns(input) },
          select: SELECT,
        }),
      );
    } catch (error) {
      throw hasCode(error, 'P2002') ? new FavoriteLabelTakenError() : error;
    }
  }

  async updateOwned(userId: string, id: string, input: FavoriteInput): Promise<Favorite | null> {
    try {
      return toFavorite(
        await this.prisma.favorite.update({
          where: { id, userId },
          data: toColumns(input),
          select: SELECT,
        }),
      );
    } catch (error) {
      if (hasCode(error, 'P2025')) return null;
      throw hasCode(error, 'P2002') ? new FavoriteLabelTakenError() : error;
    }
  }

  async deleteOwned(userId: string, id: string): Promise<boolean> {
    const { count } = await this.prisma.favorite.deleteMany({ where: { id, userId } });
    return count > 0;
  }
}
