import { Router } from 'express';
import type { Response, NextFunction } from 'express';
import {
  productCreateSchema,
  productUpdateSchema,
  productVariantCreateSchema,
  productVariantUpdateSchema,
  productListQuerySchema,
  type ProductListQuery,
} from '@duhartist/shared';
import { prisma } from '../lib/prisma.js';
import { verifyToken } from '../lib/auth.js';
import {
  requireAuth,
  requireAdmin,
  type AuthenticatedRequest,
} from '../middleware/auth.js';

const router = Router();

function optionalAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return next();
  try {
    req.user = verifyToken(header.slice('Bearer '.length));
  } catch {
    // invalid/expired token on a public read → treat as anonymous
  }
  next();
}

function isAdmin(req: AuthenticatedRequest): boolean {
  return req.user?.role === 'ADMIN';
}

/**
 * GET /api/products
 * Public: only active products (with active variants included).
 * Admin: everything, filterable by ?active=false.
 * Query: page, limit, category, active, search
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
 * Public — used by /shop/:slug detail page.
 * Inactive products hidden from anonymous.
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
 * Same visibility rule as by-slug.
 */
router.get('/:id', optionalAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const product = await prisma.product.findUnique({
      where: { id: req.params.id },
      include: { variants: { orderBy: { createdAt: 'asc' } } },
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
 * Accepts nested variants; creates them in the same transaction.
 */
router.post('/', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const parsed = productCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid body', issues: parsed.error.issues });
      return;
    }
    const data = parsed.data;

    // SKU uniqueness within payload (Prisma would also reject, but a clean 400 beats a 500)
    const skus = data.variants.map((v) => v.sku);
    if (new Set(skus).size !== skus.length) {
      res.status(400).json({ error: 'Duplicate SKUs in variants array' });
      return;
    }

    const product = await prisma.product.create({
      data: {
        name: data.name,
        slug: data.slug,
        description: data.description ?? null,
        category: data.category,
        basePrice: data.basePrice,
        images: data.images,
        active: data.active,
        sortOrder: data.sortOrder,
        variants: data.variants.length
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
      },
      include: { variants: true },
    });

    res.status(201).json({ product });
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /api/products/:id  (admin)
 * Scalar fields only — variants are managed via /:id/variants endpoints.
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

    const product = await prisma.product.update({
      where: { id: req.params.id },
      data: parsed.data,
      include: { variants: true },
    });

    res.json({ product });
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/products/:id  (admin)
 * Cascades to variants (Prisma onDelete: Cascade).
 * OrderItems reference this product — Prisma will reject with a FK error.
 * Returning 409 so the admin UI can explain "product has orders".
 */
router.delete('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const existing = await prisma.product.findUnique({
      where: { id: req.params.id },
      include: { _count: { select: { orderItems: true } } },
    });
    if (!existing) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    if (existing._count.orderItems > 0) {
      res.status(409).json({
        error: 'Product has associated orders and cannot be deleted. Set active=false instead.',
      });
      return;
    }
    await prisma.product.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

// ------------------------------------------------------------
// Variant sub-resource  (mirrors music-releases/:id/tracks/:trackId)
// ------------------------------------------------------------

/**
 * POST /api/products/:id/variants  (admin)
 */
router.post('/:id/variants', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const parsed = productVariantCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid body', issues: parsed.error.issues });
      return;
    }

    // FIX: narrow req.params.id before use. Express types it as string | undefined.
    const productId = req.params.id;
    if (!productId) {
      res.status(400).json({ error: 'Product id is required' });
      return;
    }

    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { id: true },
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

/**
 * PATCH /api/products/:id/variants/:variantId  (admin)
 */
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

/**
 * DELETE /api/products/:id/variants/:variantId  (admin)
 * Variants referenced by orderItems cannot be deleted (FK from OrderItem).
 */
router.delete(
  '/:id/variants/:variantId',
  requireAuth,
  requireAdmin,
  async (req, res, next) => {
    try {
      const existing = await prisma.productVariant.findFirst({
        where: { id: req.params.variantId, productId: req.params.id },
        include: { _count: { select: { orderItems: true } } },
      });
      if (!existing) {
        res.status(404).json({ error: 'Variant not found on this product' });
        return;
      }
      if (existing._count.orderItems > 0) {
        res.status(409).json({
          error: 'Variant has associated orders and cannot be deleted. Set active=false instead.',
        });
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