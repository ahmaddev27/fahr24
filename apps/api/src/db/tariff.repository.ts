import type { PrismaClient } from "../generated/prisma/client";

const WITH_CHILDREN = {
  distanceTiers: { orderBy: { position: "asc" } },
  surcharges: true,
} as const;

/** Thin persistence port; F24-203/204/207 build the tariff service on top of it. */
export class TariffRepository {
  constructor(private readonly prisma: PrismaClient) {}

  /** Newest version whose validity window contains `on`, or null when none applies. */
  findActive(city: string, on: Date) {
    return this.prisma.taxiTariffVersion.findFirst({
      where: {
        city,
        validFrom: { lte: on },
        OR: [{ validUntil: null }, { validUntil: { gte: on } }],
      },
      orderBy: { validFrom: "desc" },
      include: WITH_CHILDREN,
    });
  }
}
