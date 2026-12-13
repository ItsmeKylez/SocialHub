-- CreateTable
CREATE TABLE "social_account" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "connectedByUserId" TEXT,
    "platform" TEXT NOT NULL,
    "externalId" TEXT NOT NULL,
    "displayName" TEXT,
    "status" TEXT NOT NULL DEFAULT 'active',
    "scopes" TEXT,
    "accessTokenEnc" TEXT NOT NULL,
    "tokenExpiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "social_account_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "social_page" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "socialAccountId" TEXT NOT NULL,
    "platform" TEXT NOT NULL,
    "externalId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'active',
    "accessTokenEnc" TEXT NOT NULL,
    "lastCheckedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "social_page_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "social_account_organizationId_idx" ON "social_account"("organizationId");

-- CreateIndex
CREATE INDEX "social_account_connectedByUserId_idx" ON "social_account"("connectedByUserId");

-- CreateIndex
CREATE UNIQUE INDEX "social_account_organizationId_platform_externalId_key" ON "social_account"("organizationId", "platform", "externalId");

-- CreateIndex
CREATE INDEX "social_page_organizationId_idx" ON "social_page"("organizationId");

-- CreateIndex
CREATE INDEX "social_page_socialAccountId_idx" ON "social_page"("socialAccountId");

-- CreateIndex
CREATE UNIQUE INDEX "social_page_organizationId_platform_externalId_key" ON "social_page"("organizationId", "platform", "externalId");

-- AddForeignKey
ALTER TABLE "social_account" ADD CONSTRAINT "social_account_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "social_account" ADD CONSTRAINT "social_account_connectedByUserId_fkey" FOREIGN KEY ("connectedByUserId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "social_page" ADD CONSTRAINT "social_page_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "social_page" ADD CONSTRAINT "social_page_socialAccountId_fkey" FOREIGN KEY ("socialAccountId") REFERENCES "social_account"("id") ON DELETE CASCADE ON UPDATE CASCADE;
