import { Body, Controller, Delete, Get, HttpCode, Post, UseGuards } from "@nestjs/common";
import type { ConsentEvent, ConsentStateResponse, DataExport } from "@fahr24/contracts";
import { AuthGuard, AuthUserId } from "../auth/auth.guard";
import { ConsentInputDto } from "./gdpr.dto";
import { GdprService } from "./gdpr.service";

/** Thin: the subject is always the verified token user; no id is accepted from the client. */
@Controller("v1")
@UseGuards(AuthGuard)
export class GdprController {
  constructor(private readonly gdpr: GdprService) {}

  @Post("consent")
  record(@AuthUserId() userId: string, @Body() body: ConsentInputDto): Promise<ConsentEvent> {
    return this.gdpr.recordConsent(userId, body);
  }

  @Get("consent")
  current(@AuthUserId() userId: string): Promise<ConsentStateResponse> {
    return this.gdpr.currentConsents(userId);
  }

  @Get("me/export")
  export(@AuthUserId() userId: string): Promise<DataExport> {
    return this.gdpr.exportData(userId);
  }

  @Delete("me")
  @HttpCode(204)
  remove(@AuthUserId() userId: string): Promise<void> {
    return this.gdpr.deleteAccount(userId);
  }
}
