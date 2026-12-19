import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import type { Favorite, FavoritesListResponse } from '@fahr24/contracts';
import { AuthGuard, AuthUserId } from '../auth/auth.guard';
import { UserWriteRateLimitGuard } from '../write-limit/user-write-rate-limit.guard';
import { FavoriteInputDto } from './favorites.dto';
import { FavoritesService } from './favorites.service';

/** Thin: the owner id comes only from the verified token (AuthGuard), never from the request body or path. */
@Controller('v1/favorites')
@UseGuards(AuthGuard, UserWriteRateLimitGuard)
export class FavoritesController {
  constructor(private readonly favorites: FavoritesService) {}

  @Get()
  list(@AuthUserId() userId: string): Promise<FavoritesListResponse> {
    return this.favorites.list(userId);
  }

  @Post()
  create(@AuthUserId() userId: string, @Body() body: FavoriteInputDto): Promise<Favorite> {
    return this.favorites.create(userId, body);
  }

  @Get(':id')
  get(@AuthUserId() userId: string, @Param('id') id: string): Promise<Favorite> {
    return this.favorites.get(userId, id);
  }

  @Put(':id')
  update(
    @AuthUserId() userId: string,
    @Param('id') id: string,
    @Body() body: FavoriteInputDto,
  ): Promise<Favorite> {
    return this.favorites.update(userId, id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@AuthUserId() userId: string, @Param('id') id: string): Promise<void> {
    return this.favorites.remove(userId, id);
  }
}
