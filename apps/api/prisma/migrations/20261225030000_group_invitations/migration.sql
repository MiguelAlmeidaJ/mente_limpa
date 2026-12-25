CREATE TABLE "GroupInvitation" (
 "id" TEXT NOT NULL,
 "groupId" TEXT NOT NULL,
 "digest" TEXT NOT NULL,
 "expiresAt" TIMESTAMP(3) NOT NULL,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "GroupInvitation_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "GroupInvitation_digest_key" ON "GroupInvitation"("digest");
CREATE INDEX "GroupInvitation_groupId_idx" ON "GroupInvitation"("groupId");
ALTER TABLE "GroupInvitation" ADD CONSTRAINT "GroupInvitation_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "Group"("id") ON DELETE CASCADE ON UPDATE CASCADE;
