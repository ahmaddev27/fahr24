import { Body, Controller, Get, HttpCode, Inject, Post, Req, UseGuards } from "@nestjs/common";
import type { AuthTokenResponse, MeResponse } from "@fahr24/contracts";
import type { Request } from "express";
import { AuthRateLimitGuard } from "./auth-rate-limit.guard";
import { SocialLoginDto } from "./auth.dto";
import { AuthService } from "./auth.service";
import { AUTH_GATEWAY } from "./auth.tokens";
import type { AuthGateway } from "./auth.types";

const BEARER = /^Bearer\s+(\S+)$/i;

function bearerToken(req: Request): string | undefined {
  return BEARER.exec(req.headers.authorization ?? "")?.[1];
}

@Controller("v1")
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    @Inject(AUTH_GATEWAY) private readonly gateway: AuthGateway,
  ) {}

  @Post("auth/apple")
  @HttpCode(200)
  @UseGuards(AuthRateLimitGuard)
  apple(@Body() body: SocialLoginDto): Promise<AuthTokenResponse> {
    return this.auth.loginWithSocial("apple", body.idToken);
  }

  @Post("auth/google")
  @HttpCode(200)
  @UseGuards(AuthRateLimitGuard)
  google(@Body() body: SocialLoginDto): Promise<AuthTokenResponse> {
    return this.auth.loginWithSocial("google", body.idToken);
  }

  /** Principals carry only kind and user id, so nothing secret can leak here. */
  @Get("me")
  me(@Req() req: Request): Promise<MeResponse> {
    return this.gateway.resolvePrincipal({ bearerToken: bearerToken(req) });
  }
}
