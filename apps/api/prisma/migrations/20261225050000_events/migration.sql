CREATE TABLE "Event" (
 "id" TEXT NOT NULL, "title" TEXT NOT NULL, "description" TEXT NOT NULL DEFAULT '', "location" TEXT NOT NULL DEFAULT '',
 "startsAt" TIMESTAMP(3) NOT NULL, "endsAt" TIMESTAMP(3) NOT NULL, "creatorId" TEXT NOT NULL, "groupId" TEXT,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
 CONSTRAINT "Event_pkey" PRIMARY KEY ("id"), CONSTRAINT "Event_valid_interval" CHECK ("endsAt" > "startsAt")
);
CREATE INDEX "Event_creatorId_startsAt_idx" ON "Event"("creatorId","startsAt");
CREATE INDEX "Event_groupId_startsAt_idx" ON "Event"("groupId","startsAt");
ALTER TABLE "Event" ADD CONSTRAINT "Event_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Event" ADD CONSTRAINT "Event_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "Group"("id") ON DELETE CASCADE ON UPDATE CASCADE;
