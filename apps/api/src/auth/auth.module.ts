import { Module } from "@nestjs/common";
import { AUTH_GATEWAY } from "./auth.tokens";
import { GuestAuthGateway } from "./guest-auth.gateway";

/** Guest is the default; a vendor adapter replaces this provider after the ADR-0009 decision. */
@Module({
  providers: [{ provide: AUTH_GATEWAY, useClass: GuestAuthGateway }],
  exports: [AUTH_GATEWAY],
})
export class AuthModule {}
