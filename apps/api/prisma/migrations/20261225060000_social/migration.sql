ALTER TABLE "User" ADD COLUMN "username" TEXT, ADD COLUMN "bio" TEXT NOT NULL DEFAULT '';
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");
ALTER TABLE "User" ADD CONSTRAINT "User_username_format" CHECK ("username" IS NULL OR "username" ~ '^[a-z0-9_]{3,24}$');
CREATE TYPE "ThoughtAudience" AS ENUM ('PRIVATE','FOLLOWERS','GROUP');
CREATE TABLE "Thought" (
 "id" TEXT NOT NULL, "body" TEXT NOT NULL, "audience" "ThoughtAudience" NOT NULL DEFAULT 'PRIVATE', "authorId" TEXT NOT NULL, "groupId" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "Thought_pkey" PRIMARY KEY ("id"),
 CONSTRAINT "Thought_body_length" CHECK (char_length("body") BETWEEN 1 AND 250),
 CONSTRAINT "Thought_group_audience" CHECK (("audience" = 'GROUP') = ("groupId" IS NOT NULL)),
 FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 FOREIGN KEY ("groupId") REFERENCES "Group"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "Thought_authorId_createdAt_idx" ON "Thought"("authorId","createdAt");
CREATE INDEX "Thought_groupId_createdAt_idx" ON "Thought"("groupId","createdAt");
CREATE INDEX "Thought_createdAt_id_idx" ON "Thought"("createdAt","id");
CREATE TABLE "Follow" (
 "followerId" TEXT NOT NULL, "followingId" TEXT NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY ("followerId","followingId"), CHECK ("followerId" <> "followingId"),
 FOREIGN KEY ("followerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 FOREIGN KEY ("followingId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "Follow_followingId_idx" ON "Follow"("followingId");
CREATE TABLE "ThoughtLike" (
 "thoughtId" TEXT NOT NULL, "userId" TEXT NOT NULL, PRIMARY KEY ("thoughtId","userId"),
 FOREIGN KEY ("thoughtId") REFERENCES "Thought"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "ThoughtLike_userId_idx" ON "ThoughtLike"("userId");
