-- CreateTable
CREATE TABLE "SocialNonce" (
    "nonceHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SocialNonce_pkey" PRIMARY KEY ("nonceHash")
);

-- CreateIndex
CREATE INDEX "SocialNonce_expiresAt_idx" ON "SocialNonce"("expiresAt");

