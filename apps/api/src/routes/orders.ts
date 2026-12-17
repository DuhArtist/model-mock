import { Router } from 'express';
import {
  orderListQuerySchema,
  orderUpdateSchema,
  nextOrderStatuses,
  type OrderListQuery,
} from '@duhartist/shared';
import { prisma } from '../lib/prisma.js';
import { reqParam } from '../middleware/req-param.js';
import {
  requireAuth,
  requireAdmin,
  type AuthenticatedRequest,
} from '../middleware/auth.js';

const router = Router();

/**
 * GET /api/orders  (admin)
 * List without items — summary only. Detail endpoint returns items.
 */
router.get('/', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res, next) => {
  try {
    const parsed = orderListQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid query', issues: parsed.error.issues });
      return;
    }
    const q: OrderListQuery = parsed.data;

    const where = {
      ...(q.status ? { status: q.status } : {}),
      ...(q.search
        ? {
            OR: [
              { orderNumber: { contains: q.search, mode: 'insensitive' as const } },
              { email: { contains: q.search, mode: 'insensitive' as const } },
              { customerName: { contains: q.search, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (q.page - 1) * q.limit,
        take: q.limit,
      }),
      prisma.order.count({ where }),
    ]);

    res.json({ orders, total, page: q.page, limit: q.limit });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/orders/:id  (admin)
 * Full detail with items + product/variant summaries.
 */
router.get('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const order = await prisma.order.findUnique({
      where: { id: reqParam(req, 'id') },
      include: {
        items: {
          include: {
            product: { select: { id: true, name: true, slug: true, images: true } },
            variant: { select: { id: true, sku: true, size: true, color: true } },
          },
        },
      },
    });
    if (!order) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }
    res.json({ order });
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /api/orders/:id  (admin)
 * Status transition + notes. Transition must be in the allowed set for the
 * current status — rejected with 400 otherwise.
 */
router.patch('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const id = reqParam(req, 'id');
    const parsed = orderUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid body', issues: parsed.error.issues });
      return;
    }

    const existing = await prisma.order.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }

    if (parsed.data.status && parsed.data.status !== existing.status) {
      const allowed = nextOrderStatuses(existing.status);
      if (!allowed.has(parsed.data.status)) {
        res.status(400).json({
          error: `Cannot transition from ${existing.status} to ${parsed.data.status}`,
          allowedTransitions: [...allowed],
        });
        return;
      }
    }

    const order = await prisma.order.update({
      where: { id },
      data: parsed.data,
    });

    res.json({ order });
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/orders/:id  (admin)
 * Hard delete with cascade to OrderItem (schema: onDelete: Cascade).
 * Order history is admin-only, so hard delete is safe.
 */
router.delete('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const id = reqParam(req, 'id');
    const existing = await prisma.order.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }
    await prisma.order.delete({ where: { id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;