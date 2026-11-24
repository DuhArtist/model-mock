-- Add readAt nullable
ALTER TABLE "contact_messages" ADD COLUMN "readAt" TIMESTAMP(3);

-- Backfill: existing read=true rows get a readAt (use createdAt as the honest
-- closest value — we don't know when they were actually read)
UPDATE "contact_messages" SET "readAt" = "createdAt" WHERE "read" = true;

-- Drop the old boolean index + column
DROP INDEX "contact_messages_read_idx";
ALTER TABLE "contact_messages" DROP COLUMN "read";

-- Index the new field (nulls are unread, most queries filter on IS NULL)
CREATE INDEX "contact_messages_readAt_idx" ON "contact_messages"("readAt");