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
 * Query: page, limit, category, active, featured, search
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

    const where = {
      ...activeFilter,
      ...(q.category ? { category: q.category } : {}),
      ...(q.featured ? { isFeatured: true } : {}),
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
 * Includes related products (public-safe fields only).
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
          where: { active: true },
          select: {
            id: true,
            name: true,
            slug: true,
            basePrice: true,
            images: true,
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
    res.json({ product });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/products/:id
 * Admin editing needs relatedTo (as ids) for the form.
 */
router.get('/:id', optionalAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const product = await prisma.product.findUnique({
      where: { id: req.params.id },
      include: {
        variants: { orderBy: { createdAt: 'asc' } },
        relatedTo: { select: { id: true } },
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
    res.json({ product });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/products  (admin)
 *
 * Sort semantics: new product becomes #1 globally. All existing shift down.
 * Variants are created only for APPAREL/CANVAS/NOVELTY (the admin form
 * enforces this). PRINT/DIGITAL get a synthetic "default" variant via a
 * separate call to POST /:id/variants after create — see ProductFormModal.
 * For DIGITAL: `digitalFiles` required (can be empty, but user should have one).
 * For PRINT: `inventoryCount` required (can be 0).
 */
router.post('/', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const parsed = productCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid body', issues: parsed.error.issues });
      return;
    }
    const data = parsed.data;

    // Variant category validation — non-variant categories (PRINT/DIGITAL)
    // should not receive variant payloads in the create call. They get a
    // default variant afterward via POST /:id/variants.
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

    // Related product existence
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
              ? { connect: data.relatedProductIds.map((id) => ({ id })) }
              : undefined,
        },
        include: { variants: true, relatedTo: { select: { id: true } } },
      });
    });

    res.status(201).json({ product });
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /api/products/:id  (admin)
 * Scalar fields + related products. Variants via their own sub-resource.
 */
router.patch('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const parsed = productUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid body', issues: parsed.error.issues });
      return;
    }

    const existing = await prisma.product.findUnique({ where: { id: req.params.id } });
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

    const { relatedProductIds, ...rest } = parsed.data;

    const product = await prisma.product.update({
      where: { id: req.params.id },
      data: {
        ...rest,
        ...(relatedProductIds !== undefined
          ? {
              relatedTo: {
                set: relatedProductIds.map((id) => ({ id })),
              },
            }
          : {}),
      },
      include: { variants: true, relatedTo: { select: { id: true } } },
    });

    res.json({ product });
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

/**
 * POST /api/products/:id/variants  (admin)
 *
 * Allowed on ANY category. Variant-based categories (APPAREL/CANVAS/NOVELTY)
 * expose the variant in the picker; PRINT/DIGITAL carry a single hidden
 * "default" variant so the checkout pipeline (which keys on variantId) works
 * unchanged.
 */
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