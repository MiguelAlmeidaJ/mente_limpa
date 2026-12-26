ALTER TABLE "User" ADD COLUMN "avatar" TEXT, ADD COLUMN "discoverable" BOOLEAN NOT NULL DEFAULT true, ADD COLUMN "showConnections" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "User" ADD CONSTRAINT "User_avatar_length" CHECK ("avatar" IS NULL OR char_length("avatar") <= 180000);
