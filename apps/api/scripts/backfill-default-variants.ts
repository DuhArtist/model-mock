import { prisma } from '../src/lib/prisma.js';

async function main() {
  const products = await prisma.product.findMany({
    where: {
      category: { in: ['PRINT', 'DIGITAL'] },
      variants: { none: {} },
    },
    select: { id: true, category: true, inventoryCount: true },
  });
  for (const p of products) {
    await prisma.productVariant.create({
      data: {
        sku: `${p.id}-default`,
        size: null,
        color: null,
        price: null,
        inventory: p.category === 'DIGITAL' ? 999999 : (p.inventoryCount ?? 0),
        active: true,
        productId: p.id,
      },
    });
    console.log(`created default variant for ${p.id} (${p.category})`);
  }
  console.log(`done — ${products.length} variants created`);
}
main().finally(() => prisma.$disconnect());