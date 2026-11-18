/**
 * Seed dev-only sample products for Phase 3 commerce work.
 *
 * Idempotent: any product whose slug already exists is skipped entirely
 * (variants included). Safe to re-run.
 *
 * Run from apps/api:
 *   pnpm --filter @duhartist/api exec tsx scripts/seed-products.ts
 *
 * Flags:
 *   --dry-run   print what would be created, write nothing
 *   --reset     delete existing products with matching slugs first
 *               (only works if no OrderItems reference them — will 409 otherwise)
 */

import 'dotenv/config';
import { prisma } from '../src/lib/prisma.js';
import type { ProductVariantCreate } from '@duhartist/shared';

const DRY_RUN = process.argv.includes('--dry-run');
const RESET = process.argv.includes('--reset');

// Cloudinary demo image — placeholder until real product photos exist.
const PLACEHOLDER_IMAGE =
  'https://res.cloudinary.com/demo/image/upload/sample.jpg';

interface SeedProduct {
  name: string;
  slug: string;
  description: string;
  category: 'APPAREL' | 'PRINT' | 'CANVAS' | 'DIGITAL' | 'NOVELTY';
  basePrice: number; // cents
  images: string[];
  sortOrder: number;
  variants: ProductVariantCreate[];
}

const SEED_PRODUCTS: SeedProduct[] = [
  {
    name: 'DuhArtist Logo Tee',
    slug: 'duhartist-logo-tee',
    description:
      'Heavyweight cotton tee with the DuhArtist wordmark across the chest. Placeholder copy.',
    category: 'APPAREL',
    basePrice: 2800,
    images: [PLACEHOLDER_IMAGE],
    sortOrder: 1,
    variants: [
      { sku: 'DLT-BLK-S', size: 'S', color: 'Black', inventory: 10 },
      { sku: 'DLT-BLK-M', size: 'M', color: 'Black', inventory: 15 },
      { sku: 'DLT-BLK-L', size: 'L', color: 'Black', inventory: 12 },
      { sku: 'DLT-BLK-XL', size: 'XL', color: 'Black', inventory: 6 },
      { sku: 'DLT-WHT-S', size: 'S', color: 'White', inventory: 8 },
      { sku: 'DLT-WHT-M', size: 'M', color: 'White', inventory: 14 },
      { sku: 'DLT-WHT-L', size: 'L', color: 'White', inventory: 11 },
      { sku: 'DLT-WHT-XL', size: 'XL', color: 'White', inventory: 5 },
    ],
  },
  {
    name: 'Pin-Up Series Print',
    slug: 'pin-up-series-print',
    description:
      'Archival giclée print of the Pin-Up Series. 11×17, unframed. Placeholder copy.',
    category: 'PRINT',
    basePrice: 4500,
    images: [PLACEHOLDER_IMAGE],
    sortOrder: 2,
    variants: [
      { sku: 'PSP-11X17', size: '11x17', color: null, inventory: 20 },
    ],
  },
  {
    name: 'Sticker Pack',
    slug: 'sticker-pack',
    description:
      'Five-piece die-cut vinyl sticker pack. Placeholder copy.',
    category: 'NOVELTY',
    basePrice: 1200,
    images: [PLACEHOLDER_IMAGE],
    sortOrder: 3,
    variants: [
      { sku: 'SP-5PK', size: null, color: null, inventory: 50 },
    ],
  },
];

async function main() {
  console.log(
    `Seeding ${SEED_PRODUCTS.length} product(s)${DRY_RUN ? ' [DRY RUN]' : ''}${RESET ? ' [RESET]' : ''}\n`,
  );

  for (const seed of SEED_PRODUCTS) {
    const existing = await prisma.product.findUnique({
      where: { slug: seed.slug },
      select: { id: true, _count: { select: { orderItems: true } } },
    });

    if (existing) {
      if (!RESET) {
        console.log(`  SKIP  ${seed.slug} (already exists)`);
        continue;
      }
      if (existing._count.orderItems > 0) {
        console.log(
          `  SKIP  ${seed.slug} (has ${existing._count.orderItems} order item(s) — cannot reset)`,
        );
        continue;
      }
      if (DRY_RUN) {
        console.log(`  WOULD DELETE  ${seed.slug} (reset), then recreate`);
      } else {
        await prisma.product.delete({ where: { slug: seed.slug } });
        console.log(`  DELETE  ${seed.slug}`);
      }
    }

    if (DRY_RUN) {
      console.log(
        `  WOULD CREATE  ${seed.slug} (${seed.variants.length} variant${seed.variants.length === 1 ? '' : 's'})`,
      );
      continue;
    }

    const product = await prisma.product.create({
      data: {
        name: seed.name,
        slug: seed.slug,
        description: seed.description,
        category: seed.category,
        basePrice: seed.basePrice,
        images: seed.images,
        active: true,
        sortOrder: seed.sortOrder,
        variants: {
          create: seed.variants.map((v) => ({
            sku: v.sku,
            size: v.size ?? null,
            color: v.color ?? null,
            price: v.price ?? null,
            inventory: v.inventory,
            active: v.active,
          })),
        },
      },
      include: { variants: true },
    });

    console.log(
      `  CREATE  ${product.slug} (${product.variants.length} variant${product.variants.length === 1 ? '' : 's'})`,
    );
  }

  console.log('\nDone.');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });