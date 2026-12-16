/** Vendor-neutral identity of the caller. Contains no email, name or token. */
export type Principal = GuestPrincipal | AuthenticatedPrincipal;

export interface GuestPrincipal {
  readonly kind: 'guest';
}

export interface AuthenticatedPrincipal {
  readonly kind: 'authenticated';
  /** Opaque, stable Fahr24 user id; never a vendor token. */
  readonly userId: string;
}

/** Credentials presented on one request. Transient: must never be stored or logged. */
export interface AuthRequestContext {
  readonly bearerToken?: string;
}

/** Port for identity resolution. Vendor adapters (ADR-0009) implement it; callers never see vendor types. */
export interface AuthGateway {
  resolvePrincipal(context: AuthRequestContext): Promise<Principal>;
}

export const GUEST_PRINCIPAL: GuestPrincipal = Object.freeze({ kind: 'guest' });
