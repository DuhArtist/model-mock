-- DropForeignKey
ALTER TABLE "_RelatedProducts" DROP CONSTRAINT "_RelatedProducts_A_fkey";

-- DropForeignKey
ALTER TABLE "_RelatedProducts" DROP CONSTRAINT "_RelatedProducts_B_fkey";

-- AlterTable
ALTER TABLE "artworks" ADD COLUMN     "imageUrls" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "products" ADD COLUMN     "saleEndAt" TIMESTAMP(3),
ADD COLUMN     "salePercent" INTEGER,
ADD COLUMN     "salePriceCents" INTEGER,
ADD COLUMN     "saleStartAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "artwork_related" (
    "id" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "artwork_related_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_related" (
    "id" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "product_related_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "artwork_related_sourceId_sortOrder_idx" ON "artwork_related"("sourceId", "sortOrder");

-- CreateIndex
CREATE INDEX "artwork_related_targetId_idx" ON "artwork_related"("targetId");

-- CreateIndex
CREATE UNIQUE INDEX "artwork_related_sourceId_targetId_key" ON "artwork_related"("sourceId", "targetId");

-- CreateIndex
CREATE INDEX "product_related_sourceId_sortOrder_idx" ON "product_related"("sourceId", "sortOrder");

-- CreateIndex
CREATE INDEX "product_related_targetId_idx" ON "product_related"("targetId");

-- CreateIndex
CREATE UNIQUE INDEX "product_related_sourceId_targetId_key" ON "product_related"("sourceId", "targetId");

-- AddForeignKey
ALTER TABLE "artwork_related" ADD CONSTRAINT "artwork_related_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "artworks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "artwork_related" ADD CONSTRAINT "artwork_related_targetId_fkey" FOREIGN KEY ("targetId") REFERENCES "artworks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_related" ADD CONSTRAINT "product_related_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_related" ADD CONSTRAINT "product_related_targetId_fkey" FOREIGN KEY ("targetId") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ============================================================
-- Backfill: copy implicit _RelatedProducts into product_related
-- (one-directional — preserves the current `relatedTo` semantics)
-- ============================================================

INSERT INTO "product_related" ("id", "sourceId", "targetId", "sortOrder")
SELECT
  gen_random_uuid()::text,
  "A",
  "B",
  0
FROM "_RelatedProducts";

-- DropTable — after the backfill has copied the data out
DROP TABLE "_RelatedProducts";

-- ============================================================
-- Backfill: imageUrls from imageUrl for existing artworks
-- ============================================================

UPDATE "artworks"
SET "imageUrls" = ARRAY["imageUrl"]
WHERE "imageUrl" IS NOT NULL AND "imageUrl" <> ''
  AND ("imageUrls" IS NULL OR cardinality("imageUrls") = 0);