import type { PrismaClient } from '../generated/prisma/client';
import type { SocialNonceStore } from './social-nonce.store';

export class PrismaSocialNonceStore implements SocialNonceStore {
  constructor(private readonly prisma: PrismaClient) {}

  /**
   * The primary key makes the insert atomic: of two concurrent uses exactly one inserts a row. Expired rows
   * are removed first through the expiresAt index, so the table stays bounded by one hour of sign-ins.
   */
  async consume(nonceHash: string, expiresAt: Date): Promise<boolean> {
    await this.prisma.socialNonce.deleteMany({ where: { expiresAt: { lte: new Date() } } });
    const { count } = await this.prisma.socialNonce.createMany({
      data: [{ nonceHash, expiresAt }],
      skipDuplicates: true,
    });
    return count === 1;
  }
}
