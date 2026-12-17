import { prisma } from '../src/lib/prisma.js';

async function main() {
  const products = await prisma.product.findMany({
    where: { category: { in: ['PRINT', 'DIGITAL'] } },
    select: {
      id: true,
      name: true,
      slug: true,
      category: true,
      inventoryCount: true,
      variants: {
        select: {
          id: true,
          sku: true,
          size: true,
          color: true,
          inventory: true,
          active: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'asc' },
      },
    },
  });

  for (const p of products) {
    console.log(`\n${p.category} ${p.slug} — ${p.name}`);
    console.log(`  inventoryCount: ${p.inventoryCount}`);
    console.log(`  variants (${p.variants.length}):`);
    for (const v of p.variants) {
      console.log(
        `    - id=${v.id} sku=${v.sku} size=${v.size} color=${v.color} ` +
        `inventory=${v.inventory} active=${v.active} created=${v.createdAt.toISOString()}`,
      );
    }
  }
}

main().finally(() => prisma.$disconnect());