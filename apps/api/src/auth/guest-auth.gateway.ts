import { Injectable } from '@nestjs/common';
import { GUEST_PRINCIPAL, type AuthGateway, type Principal } from './auth.types';

/** Default gateway: every caller is an anonymous guest. No vendor, no secrets, no network. */
@Injectable()
export class GuestAuthGateway implements AuthGateway {
  async resolvePrincipal(): Promise<Principal> {
    return GUEST_PRINCIPAL;
  }
}
