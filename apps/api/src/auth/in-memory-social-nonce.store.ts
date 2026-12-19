import type { SocialNonceStore } from './social-nonce.store';

/** Test fake mirroring the primary-key and expiry rules of the Prisma store. */
export class InMemorySocialNonceStore implements SocialNonceStore {
  private readonly expiries = new Map<string, number>();

  constructor(private readonly now: () => number = Date.now) {}

  async consume(nonceHash: string, expiresAt: Date): Promise<boolean> {
    this.purgeExpired();
    if (this.expiries.has(nonceHash)) return false;
    this.expiries.set(nonceHash, expiresAt.getTime());
    return true;
  }

  get size(): number {
    return this.expiries.size;
  }

  private purgeExpired(): void {
    for (const [hash, expiry] of this.expiries)
      if (expiry <= this.now()) this.expiries.delete(hash);
  }
}
