CREATE TABLE "WorkspaceActivity" ("id" TEXT PRIMARY KEY,"groupId" TEXT NOT NULL REFERENCES "Group"("id") ON DELETE CASCADE ON UPDATE CASCADE,"actorId" TEXT REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE,"kind" TEXT NOT NULL,"sourceId" TEXT,"title" TEXT NOT NULL,"detail" TEXT NOT NULL DEFAULT '',"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX "WorkspaceActivity_groupId_createdAt_id_idx" ON "WorkspaceActivity"("groupId","createdAt","id");
CREATE INDEX "WorkspaceActivity_actorId_idx" ON "WorkspaceActivity"("actorId");
