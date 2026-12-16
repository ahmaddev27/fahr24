import type { AuthProviderId } from "@fahr24/contracts";
import type { VerifiedIdentity } from "./social-token-verifier";

export interface UserRecord {
  readonly id: string;
  readonly authProvider: AuthProviderId;
  readonly providerSubject: string;
}

/** Persistence port. One user per (provider, subject); repeated sign-in reuses the row. */
export interface UserRepository {
  upsertFromIdentity(identity: VerifiedIdentity): Promise<UserRecord>;
}
