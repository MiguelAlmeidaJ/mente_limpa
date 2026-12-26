CREATE TYPE "PlatformRole" AS ENUM ('USER','MODERATOR','ADMIN');
CREATE TYPE "ReportStatus" AS ENUM ('PENDING','DISMISSED','UPHELD');
ALTER TABLE "User" ADD COLUMN "platformRole" "PlatformRole" NOT NULL DEFAULT 'USER', ADD COLUMN "suspendedAt" TIMESTAMP(3);
ALTER TABLE "ThoughtReport" ADD COLUMN "status" "ReportStatus" NOT NULL DEFAULT 'PENDING', ADD COLUMN "reviewedAt" TIMESTAMP(3);
CREATE TABLE "AdminAction" ("id" TEXT PRIMARY KEY,"actorId" TEXT NOT NULL,"action" TEXT NOT NULL,"targetId" TEXT NOT NULL,"reason" TEXT NOT NULL,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX "AdminAction_createdAt_id_idx" ON "AdminAction"("createdAt","id");
