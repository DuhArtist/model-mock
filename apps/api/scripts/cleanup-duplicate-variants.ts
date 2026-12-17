import { prisma } from '../src/lib/prisma.js';

async function main() {
  const products = await prisma.product.findMany({
    where: { category: { in: ['PRINT', 'DIGITAL'] } },
    include: { variants: { orderBy: { createdAt: 'asc' } } },
  });

  let deleted = 0;
  for (const p of products) {
    if (p.variants.length <= 1) continue;
    // Prefer the `-default` variant if present (matches the backfill's
    // intent + inventoryCount); otherwise keep the earliest.
    const defaultVariant = p.variants.find((v) => v.sku.endsWith('-default'));
    const keep = defaultVariant ?? p.variants[0];
    const rest = p.variants.filter((v) => v.id !== keep.id);
    console.log(
      `${p.slug}: keeping ${keep.sku} (inventory ${keep.inventory}), deleting ${rest.length}`,
    );
    for (const v of rest) {
      await prisma.productVariant.delete({ where: { id: v.id } });
      deleted++;
    }
  }

  console.log(`\nDeleted ${deleted} duplicate variant(s).`);
  if (deleted === 0) console.log('No duplicates found.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());