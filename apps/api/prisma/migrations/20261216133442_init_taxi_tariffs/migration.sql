-- CreateEnum
CREATE TYPE "TariffSurchargeApplies" AS ENUM ('always', 'night', 'airport', 'manual');

-- CreateTable
CREATE TABLE "TaxiTariffVersion" (
    "id" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'EUR',
    "sourceUrl" TEXT NOT NULL,
    "retrievedAt" TIMESTAMP(3) NOT NULL,
    "validFrom" DATE NOT NULL,
    "validUntil" DATE,
    "baseFareCents" INTEGER NOT NULL,
    "waitingCentsPerHour" INTEGER NOT NULL,
    "minimumFareCents" INTEGER NOT NULL,
    "maxWaitingShareBps" INTEGER NOT NULL,
    "distanceUncertaintyBps" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TaxiTariffVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TaxiTariffDistanceTier" (
    "id" SERIAL NOT NULL,
    "tariffId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "uptoMeters" INTEGER,
    "centsPerKm" INTEGER NOT NULL,

    CONSTRAINT "TaxiTariffDistanceTier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TaxiTariffSurcharge" (
    "id" SERIAL NOT NULL,
    "tariffId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "cents" INTEGER NOT NULL,
    "appliesWhen" "TariffSurchargeApplies" NOT NULL,

    CONSTRAINT "TaxiTariffSurcharge_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TaxiTariffVersion_city_validFrom_idx" ON "TaxiTariffVersion"("city", "validFrom");

-- CreateIndex
CREATE UNIQUE INDEX "TaxiTariffVersion_city_validFrom_key" ON "TaxiTariffVersion"("city", "validFrom");

-- CreateIndex
CREATE UNIQUE INDEX "TaxiTariffDistanceTier_tariffId_position_key" ON "TaxiTariffDistanceTier"("tariffId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "TaxiTariffSurcharge_tariffId_code_key" ON "TaxiTariffSurcharge"("tariffId", "code");

-- AddForeignKey
ALTER TABLE "TaxiTariffDistanceTier" ADD CONSTRAINT "TaxiTariffDistanceTier_tariffId_fkey" FOREIGN KEY ("tariffId") REFERENCES "TaxiTariffVersion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaxiTariffSurcharge" ADD CONSTRAINT "TaxiTariffSurcharge_tariffId_fkey" FOREIGN KEY ("tariffId") REFERENCES "TaxiTariffVersion"("id") ON DELETE CASCADE ON UPDATE CASCADE;
