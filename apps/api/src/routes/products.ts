import { Router } from 'express';
import {
  productCreateSchema,
  productUpdateSchema,
  productVariantCreateSchema,
  productVariantUpdateSchema,
  productListQuerySchema,
  reorderSchema,
  type ProductListQuery,
} from '@duhartist/shared';
import { prisma } from '../lib/prisma.js';
import {
  requireAuth,
  requireAdmin,
  optionalAuth,
  isAdmin,
  type AuthenticatedRequest,
} from '../middleware/auth.js';

const router = Router();

/**
 * GET /api/products
 * Public: only active products (with active variants included).
 * Admin: everything, filterable by ?active=false.
 * Query: page, limit, category, collection (artwork collection slug), active, featured, search
 */
router.get('/', optionalAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const parsed = productListQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid query', issues: parsed.error.issues });
      return;
    }
    const q: ProductListQuery = parsed.data;
    const admin = isAdmin(req);

    const activeFilter = admin
      ? q.active !== undefined
        ? { active: q.active }
        : {}
      : { active: true };

    // Resolve collection slug → id (Option A: filter products by their
    // connected artworks' collection).
    let resolvedCollectionId: string | undefined;
    if (q.collection) {
      const c = await prisma.collection.findUnique({
        where: { slug: q.collection },
        select: { id: true },
      });
      if (!c) {
        res.json({ products: [], total: 0, page: q.page, limit: q.limit });
        return;
      }
      resolvedCollectionId = c.id;
    }

    const where = {
      ...activeFilter,
      ...(q.category ? { category: q.category } : {}),
      ...(q.featured ? { isFeatured: true } : {}),
      ...(resolvedCollectionId
        ? {
            connectedArtworks: {
              some: { collectionId: resolvedCollectionId },
            },
          }
        : {}),
      ...(q.search
        ? {
            OR: [
              { name: { contains: q.search, mode: 'insensitive' as const } },
              { description: { contains: q.search, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: { variants: { orderBy: { createdAt: 'asc' } } },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
        skip: (q.page - 1) * q.limit,
        take: q.limit,
      }),
      prisma.product.count({ where }),
    ]);

    res.json({
      products: items,
      total,
      page: q.page,
      limit: q.limit,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/products/by-slug/:slug
 * Includes related products (ordered by ProductRelated.sortOrder).
 */
router.get('/by-slug/:slug', optionalAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const product = await prisma.product.findUnique({
      where: { slug: req.params.slug },
      include: {
        variants: {
          where: isAdmin(req) ? undefined : { active: true },
          orderBy: { createdAt: 'asc' },
        },
        relatedTo: {
          orderBy: { sortOrder: 'asc' },
          include: {
            target: {
              select: {
                id: true,
                name: true,
                slug: true,
                basePrice: true,
                images: true,
                active: true,
              },
            },
          },
        },
      },
    });
    if (!product) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    if (!product.active && !isAdmin(req)) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }

    const relatedFlattened = product.relatedTo
      .map((r) => r.target)
      .filter((t) => isAdmin(req) || t.active)
      .map(({ active: _active, ...rest }) => rest);

    const relatedProductIds = product.relatedTo.map((r) => r.targetId);
    const { relatedTo: _rel, ...productRest } = product;
    res.json({
      product: {
        ...productRest,
        relatedTo: relatedFlattened,
        relatedProductIds,
      },
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/products/:id
 * Admin editing — relatedProductIds ordered by sortOrder.
 */
router.get('/:id', optionalAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const product = await prisma.product.findUnique({
      where: { id: req.params.id },
      include: {
        variants: { orderBy: { createdAt: 'asc' } },
        relatedTo: {
          orderBy: { sortOrder: 'asc' },
          select: { targetId: true },
        },
      },
    });
    if (!product) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    if (!product.active && !isAdmin(req)) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    res.json({
      product: {
        ...product,
        relatedProductIds: product.relatedTo.map((r) => r.targetId),
      },
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/products  (admin)
 */
router.post('/', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const parsed = productCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid body', issues: parsed.error.issues });
      return;
    }
    const data = parsed.data;

    const artworkId = req.params.id;
    if (!artworkId) {
      res.status(400).json({ error: 'Missing artwork id' });
      return;
    }

    const usesVariants =
      data.category === 'APPAREL' ||
      data.category === 'CANVAS' ||
      data.category === 'NOVELTY';

    if (usesVariants) {
      const skus = data.variants.map((v) => v.sku);
      if (new Set(skus).size !== skus.length) {
        res.status(400).json({ error: 'Duplicate SKUs in variants array' });
        return;
      }
    } else if (data.variants.length > 0) {
      res.status(400).json({
        error: `Category ${data.category} cannot have variants in the create payload`,
      });
      return;
    }

    if (data.relatedProductIds && data.relatedProductIds.length > 0) {
      const found = await prisma.product.findMany({
        where: { id: { in: data.relatedProductIds } },
        select: { id: true },
      });
      if (found.length !== data.relatedProductIds.length) {
        res.status(400).json({ error: 'One or more relatedProductIds do not exist' });
        return;
      }
    }

    const product = await prisma.$transaction(async (tx) => {
      await tx.product.updateMany({
        where: { sortOrder: { gte: 1 } },
        data: { sortOrder: { increment: 1 } },
      });

      return tx.product.create({
        data: {
          name: data.name,
          slug: data.slug,
          description: data.description ?? null,
          category: data.category,
          basePrice: data.basePrice,
          images: data.images,
          active: data.active,
          sortOrder: 1,
          isFeatured: data.isFeatured ?? false,
          digitalFiles: data.digitalFiles ?? [],
          inventoryCount: data.inventoryCount ?? null,
          etsyUrl: data.etsyUrl ?? null,
          gumroadUrl: data.gumroadUrl ?? null,
          salePriceCents: data.salePriceCents ?? null,
          salePercent: data.salePercent ?? null,
          saleStartAt: data.saleStartAt ? new Date(data.saleStartAt) : null,
          saleEndAt: data.saleEndAt ? new Date(data.saleEndAt) : null,
          variants:
            usesVariants && data.variants.length
              ? {
                  create: data.variants.map((v) => ({
                    sku: v.sku,
                    size: v.size ?? null,
                    color: v.color ?? null,
                    price: v.price ?? null,
                    inventory: v.inventory,
                    active: v.active,
                  })),
                }
              : undefined,
          relatedTo:
            data.relatedProductIds && data.relatedProductIds.length > 0
              ? {
                  create: data.relatedProductIds.map((targetId, index) => ({
                    targetId,
                    sortOrder: index,
                  })),
                }
              : undefined,
        },
        include: {
          variants: true,
          relatedTo: { select: { targetId: true }, orderBy: { sortOrder: 'asc' } },
        },
      });
    });

    const relatedProductIds = product.relatedTo.map((r) => r.targetId);
    const { relatedTo: _rel, ...productRest } = product;
    res.status(201).json({
      product: { ...productRest, relatedProductIds },
    });
  } catch (err) {
    next(err);
  }
});


/**
 * PATCH /api/products/:id  (admin)
 */
router.patch('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const parsed = productUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid body', issues: parsed.error.issues });
      return;
    }

    const productId = req.params.id;
    if (!productId) {
      res.status(400).json({ error: 'Missing product id' });
      return;
    }

    const existing = await prisma.product.findUnique({ where: { id: productId } });
    if (!existing) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }

    if (parsed.data.relatedProductIds && parsed.data.relatedProductIds.length > 0) {
      const found = await prisma.product.findMany({
        where: { id: { in: parsed.data.relatedProductIds } },
        select: { id: true },
      });
      if (found.length !== parsed.data.relatedProductIds.length) {
        res.status(400).json({ error: 'One or more relatedProductIds do not exist' });
        return;
      }
    }

    const { relatedProductIds: incomingRelatedIds, ...rest } = parsed.data;

    const product = await prisma.$transaction(async (tx) => {
      if (incomingRelatedIds !== undefined) {
        await tx.productRelated.deleteMany({
          where: { sourceId: productId },
        });
        if (incomingRelatedIds.length > 0) {
          await tx.productRelated.createMany({
            data: incomingRelatedIds.map((targetId, index) => ({
              sourceId: productId,
              targetId,
              sortOrder: index,
            })),
          });
        }
      }

      return tx.product.update({
        where: { id: productId },
        data: {
          ...rest,
          ...(rest.saleStartAt !== undefined
            ? { saleStartAt: rest.saleStartAt ? new Date(rest.saleStartAt) : null }
            : {}),
          ...(rest.saleEndAt !== undefined
            ? { saleEndAt: rest.saleEndAt ? new Date(rest.saleEndAt) : null }
            : {}),
        },
        include: {
          variants: true,
          relatedTo: { select: { targetId: true }, orderBy: { sortOrder: 'asc' } },
        },
      });
    });

    const outRelatedIds = product.relatedTo.map((r) => r.targetId);
    const { relatedTo: _rel, ...productRest } = product;
    res.json({
      product: { ...productRest, relatedProductIds: outRelatedIds },
    });
  } catch (err) {
    next(err);
  }
});
/**
 * POST /api/products/reorder  (admin)
 */
router.post('/reorder', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const parsed = reorderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid body', issues: parsed.error.issues });
      return;
    }
    const { ids } = parsed.data;

    const found = await prisma.product.findMany({
      where: { id: { in: ids } },
      select: { id: true },
    });
    if (found.length !== ids.length) {
      res.status(400).json({ error: 'One or more ids do not exist' });
      return;
    }

    await prisma.$transaction(
      ids.map((id, index) =>
        prisma.product.update({
          where: { id },
          data: { sortOrder: index + 1 },
        }),
      ),
    );

    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/products/:id  (admin)
 */
router.delete('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const existing = await prisma.product.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }

    await prisma.$transaction(async (tx) => {
      await tx.product.delete({ where: { id: req.params.id } });
      await tx.product.updateMany({
        where: { sortOrder: { gt: existing.sortOrder } },
        data: { sortOrder: { decrement: 1 } },
      });
    });

    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

// ------------------------------------------------------------
// Variant sub-resource
// ------------------------------------------------------------

router.post('/:id/variants', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const parsed = productVariantCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid body', issues: parsed.error.issues });
      return;
    }
    const productId = req.params.id;
    if (!productId) {
      res.status(400).json({ error: 'Product id is required' });
      return;
    }
    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { id: true, category: true },
    });
    if (!product) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }

    const variant = await prisma.productVariant.create({
      data: { ...parsed.data, productId },
    });
    res.status(201).json({ variant });
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/:id/variants/:variantId',
  requireAuth,
  requireAdmin,
  async (req, res, next) => {
    try {
      const parsed = productVariantUpdateSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid body', issues: parsed.error.issues });
        return;
      }
      const existing = await prisma.productVariant.findFirst({
        where: { id: req.params.variantId, productId: req.params.id },
      });
      if (!existing) {
        res.status(404).json({ error: 'Variant not found on this product' });
        return;
      }
      const variant = await prisma.productVariant.update({
        where: { id: req.params.variantId },
        data: parsed.data,
      });
      res.json({ variant });
    } catch (err) {
      next(err);
    }
  },
);

router.delete(
  '/:id/variants/:variantId',
  requireAuth,
  requireAdmin,
  async (req, res, next) => {
    try {
      const existing = await prisma.productVariant.findFirst({
        where: { id: req.params.variantId, productId: req.params.id },
      });
      if (!existing) {
        res.status(404).json({ error: 'Variant not found on this product' });
        return;
      }
      await prisma.productVariant.delete({ where: { id: req.params.variantId } });
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  },
);

export default router;