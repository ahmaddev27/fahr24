-- CreateEnum
CREATE TYPE "FavoriteLabel" AS ENUM ('HOME', 'WORK', 'SAVED');

-- CreateTable
CREATE TABLE "Favorite" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "label" "FavoriteLabel" NOT NULL,
    "displayName" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Favorite_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Favorite_userId_idx" ON "Favorite"("userId");

-- One HOME and one WORK per user; SAVED may repeat. Partial index, so it is not expressible in schema.prisma.
CREATE UNIQUE INDEX "Favorite_userId_label_home_work_key" ON "Favorite"("userId", "label") WHERE "label" IN ('HOME', 'WORK');

-- AddForeignKey
ALTER TABLE "Favorite" ADD CONSTRAINT "Favorite_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
