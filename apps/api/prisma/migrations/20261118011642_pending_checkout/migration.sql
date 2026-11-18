CREATE TABLE "pending_checkouts" (
  "id" TEXT NOT NULL,
  "payload" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "pending_checkouts_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "pending_checkouts_createdAt_idx" ON "pending_checkouts"("createdAt");
