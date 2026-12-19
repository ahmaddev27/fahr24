import { Body, Controller, Delete, Get, HttpCode, Post, UseGuards } from '@nestjs/common';
import type { ConsentEvent, ConsentStateResponse, DataExport } from '@fahr24/contracts';
import { AuthGuard, AuthUserId } from '../auth/auth.guard';
import { SkipWriteRateLimit } from '../write-limit/skip-write-rate-limit.decorator';
import { UserWriteRateLimitGuard } from '../write-limit/user-write-rate-limit.guard';
import { ConsentInputDto } from './gdpr.dto';
import { GdprService } from './gdpr.service';

/** Thin: the subject is always the verified token user; no id is accepted from the client. */
@Controller('v1')
@UseGuards(AuthGuard, UserWriteRateLimitGuard)
export class GdprController {
  constructor(private readonly gdpr: GdprService) {}

  @Post('consent')
  record(@AuthUserId() userId: string, @Body() body: ConsentInputDto): Promise<ConsentEvent> {
    return this.gdpr.recordConsent(userId, body);
  }

  @Get('consent')
  current(@AuthUserId() userId: string): Promise<ConsentStateResponse> {
    return this.gdpr.currentConsents(userId);
  }

  @Get('me/export')
  export(@AuthUserId() userId: string): Promise<DataExport> {
    return this.gdpr.exportData(userId);
  }

  /** Exempt from the write limit: a user must always be able to erase their data. */
  @Delete('me')
  @SkipWriteRateLimit()
  @HttpCode(204)
  remove(@AuthUserId() userId: string): Promise<void> {
    return this.gdpr.deleteAccount(userId);
  }
}
