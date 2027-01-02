-- D2.3: subscription gate threshold for posts.
-- null = free (no gate), 0 = any active subscriber, N = active tier priceCents >= N.
ALTER TABLE "posts" ADD COLUMN "minTierPriceCents" INTEGER;