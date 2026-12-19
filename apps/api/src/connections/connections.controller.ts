import { Body, Controller, Delete, Get, HttpCode, Param, Post, UseGuards } from '@nestjs/common';
import type { AuthorizeResponse, Connection, ConnectionsListResponse } from '@fahr24/contracts';
import { AuthGuard, AuthUserId } from '../auth/auth.guard';
import { UserWriteRateLimitGuard } from '../write-limit/user-write-rate-limit.guard';
import { AuthorizeRequestDto, CallbackRequestDto } from './connections.dto';
import { ConnectionsService } from './connections.service';

/** Thin: the owner comes only from the verified token. Never log bodies: they carry the OAuth code and state. */
@Controller('v1/connections')
@UseGuards(AuthGuard, UserWriteRateLimitGuard)
export class ConnectionsController {
  constructor(private readonly connections: ConnectionsService) {}

  @Get()
  list(@AuthUserId() userId: string): Promise<ConnectionsListResponse> {
    return this.connections.list(userId);
  }

  @Post(':provider/authorize')
  @HttpCode(200)
  authorize(
    @AuthUserId() userId: string,
    @Param('provider') provider: string,
    @Body() body: AuthorizeRequestDto,
  ): Promise<AuthorizeResponse> {
    return this.connections.authorize(userId, provider, body.redirectUri);
  }

  @Post(':provider/callback')
  @HttpCode(200)
  callback(
    @AuthUserId() userId: string,
    @Param('provider') provider: string,
    @Body() body: CallbackRequestDto,
  ): Promise<Connection> {
    return this.connections.callback(userId, provider, body);
  }

  @Delete(':provider')
  @HttpCode(204)
  disconnect(@AuthUserId() userId: string, @Param('provider') provider: string): Promise<void> {
    return this.connections.disconnect(userId, provider);
  }
}
