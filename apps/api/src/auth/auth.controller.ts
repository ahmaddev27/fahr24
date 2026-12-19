import { Body, Controller, Get, HttpCode, Post, Req, UseGuards } from '@nestjs/common';
import type { AuthTokenResponse, MeResponse } from '@fahr24/contracts';
import type { Request } from 'express';
import { AuthRateLimitGuard } from './auth-rate-limit.guard';
import { SocialLoginDto } from './auth.dto';
import { AuthService } from './auth.service';

const BEARER = /^Bearer\s+(\S+)$/i;

function bearerToken(req: Request): string | undefined {
  return BEARER.exec(req.headers.authorization ?? '')?.[1];
}

@Controller('v1')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('auth/apple')
  @HttpCode(200)
  @UseGuards(AuthRateLimitGuard)
  apple(@Body() body: SocialLoginDto): Promise<AuthTokenResponse> {
    return this.auth.loginWithSocial('apple', body.idToken, body.nonce);
  }

  @Post('auth/google')
  @HttpCode(200)
  @UseGuards(AuthRateLimitGuard)
  google(@Body() body: SocialLoginDto): Promise<AuthTokenResponse> {
    return this.auth.loginWithSocial('google', body.idToken, body.nonce);
  }

  /** Principals carry only kind and user id, so nothing secret can leak here. */
  @Get('me')
  me(@Req() req: Request): Promise<MeResponse> {
    return this.auth.whoAmI(bearerToken(req));
  }
}
