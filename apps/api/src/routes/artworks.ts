import { Router } from 'express';
import {
  createArtworkSchema,
  updateArtworkSchema,
  artworkListQuerySchema,
  reorderSchema,
  type ArtworkListQuery,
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
 * GET /api/artworks
 * Public: only available items. Admin: everything (can filter with ?available=false).
 * Query: page, limit, available, collectionId, collection (slug), search
 */
router.get('/', optionalAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const parsed = artworkListQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid query', issues: parsed.error.issues });
      return;
    }
    const q: ArtworkListQuery = parsed.data;
    const admin = isAdmin(req);

    const availabilityFilter = admin
      ? q.available !== undefined
        ? { available: q.available }
        : {}
      : { available: true };

    // Resolve collection slug → id if provided (client sends slug).
    let resolvedCollectionId = q.collectionId;
    if (!resolvedCollectionId && q.collection) {
      const c = await prisma.collection.findUnique({
        where: { slug: q.collection },
        select: { id: true },
      });
      if (!c) {
        res.json({
          items: [],
          meta: { page: 1, limit: q.limit, total: 0, totalPages: 0 },
        });
        return;
      }
      resolvedCollectionId = c.id;
    }

    const where = {
      ...availabilityFilter,
      ...(resolvedCollectionId ? { collectionId: resolvedCollectionId } : {}),
      ...(q.search
        ? {
            OR: [
              { title: { contains: q.search, mode: 'insensitive' as const } },
              { description: { contains: q.search, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      prisma.artwork.findMany({
        where,
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
        skip: (q.page - 1) * q.limit,
        take: q.limit,
        include: {
          collection: { select: { id: true, slug: true, title: true } },
        },
      }),
      prisma.artwork.count({ where }),
    ]);

    res.json({
      items,
      meta: {
        page: q.page,
        limit: q.limit,
        total,
        totalPages: Math.ceil(total / q.limit),
      },
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/artworks/by-slug/:slug
 * Public — used by /art/:slug detail page.
 * Includes the audio companion (with its parent release) and connected products.
 */
router.get('/by-slug/:slug', optionalAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const artwork = await prisma.artwork.findUnique({
      where: { slug: req.params.slug },
      include: {
        audioCompanion: {
          select: {
            id: true,
            title: true,
            audioUrl: true,
            durationSec: true,
            release: {
              select: {
                id: true,
                title: true,
                slug: true,
                coverImage: true,
                type: true,
                releaseDate: true,
              },
            },
          },
        },
        connectedProducts: {
          select: {
            id: true,
            name: true,
            slug: true,
            category: true,
            basePrice: true,
            images: true,
            etsyUrl: true,
            gumroadUrl: true,
          },
        },
        soundsLike: {
          select: {
            id: true,
            title: true,
            slug: true,
            coverImage: true,
            type: true,
            releaseDate: true,
          },
        },
      },
    });
    if (!artwork) {
      res.status(404).json({ error: 'Artwork not found' });
      return;
    }
    if (!artwork.available && !isAdmin(req)) {
      res.status(404).json({ error: 'Artwork not found' });
      return;
    }
    res.json({ artwork });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/artworks/:id
 * Admin editing needs the full relations. Anonymous: 404 if unavailable.
 */
router.get('/:id', optionalAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const artwork = await prisma.artwork.findUnique({
      where: { id: req.params.id },
      include: {
        connectedProducts: { select: { id: true } },
      },
    });
    if (!artwork) {
      res.status(404).json({ error: 'Artwork not found' });
      return;
    }
    if (!artwork.available && !isAdmin(req)) {
      res.status(404).json({ error: 'Artwork not found' });
      return;
    }
    res.json({ artwork });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/artworks  (admin)
 *
 * Sort order semantics:
 *   - New artwork always becomes #1 in its collection.
 *   - All existing artworks in the same collection shift down by 1.
 *   - If no collection, artwork is #1 in the uncollected group.
 *   - All in a transaction so partial failure can't corrupt order.
 *
 * Note: `sortOrder` in the request body is IGNORED on create — the server
 * computes it. (Passing it is harmless but has no effect.)
 */
router.post('/', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const parsed = createArtworkSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid body', issues: parsed.error.issues });
      return;
    }
    const data = parsed.data;

    // Validate relations
    if (data.audioCompanionId) {
      const track = await prisma.track.findUnique({
        where: { id: data.audioCompanionId },
        select: { id: true },
      });
      if (!track) {
        res.status(400).json({ error: 'audioCompanionId does not reference an existing track' });
        return;
      }
    }
    if (data.collectionId) {
      const collection = await prisma.collection.findUnique({
        where: { id: data.collectionId },
        select: { id: true },
      });
      if (!collection) {
        res.status(400).json({ error: 'collectionId does not reference an existing collection' });
        return;
      }
    }
    if (data.connectedProductIds && data.connectedProductIds.length > 0) {
      const found = await prisma.product.findMany({
        where: { id: { in: data.connectedProductIds } },
        select: { id: true },
      });
      if (found.length !== data.connectedProductIds.length) {
        res.status(400).json({ error: 'One or more connectedProductIds do not exist' });
        return;
      }
    }

    const artwork = await prisma.$transaction(async (tx) => {
      // Prepend: shift everything in the same collection down by 1.
      await tx.artwork.updateMany({
        where: {
          collectionId: data.collectionId ?? null,
          // only shift rows that have a real sortOrder (>= 1)
          sortOrder: { gte: 1 },
        },
        data: { sortOrder: { increment: 1 } },
      });

      return tx.artwork.create({
        data: {
          title: data.title,
          slug: data.slug,
          description: data.description ?? null,
          imageUrl: data.imageUrl,
          cloudinaryPublicId: data.cloudinaryPublicId ?? null,
          dimensions: data.dimensions ?? null,
          medium: data.medium ?? null,
          year: data.year ?? null,
          available: data.available ?? false,
          price: data.price ?? null,
          sortOrder: 1,
          collectionId: data.collectionId ?? null,
          audioCompanionId: data.audioCompanionId ?? null,
          soundsLikeId: data.soundsLikeId ?? null, // deprecated but preserved
          muse: data.muse ?? null,
          wordSpoken: data.wordSpoken ?? null,
          hueBarUrl: data.hueBarUrl ?? null,
          connectedProducts:
            data.connectedProductIds && data.connectedProductIds.length > 0
              ? { connect: data.connectedProductIds.map((id) => ({ id })) }
              : undefined,
        },
        include: {
          connectedProducts: { select: { id: true } },
        },
      });
    });

    res.status(201).json({ artwork });
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /api/artworks/:id  (admin)
 *
 * Sort order semantics:
 *   - If collectionId UNCHANGED, sortOrder is not touched.
 *   - If collectionId CHANGED, close the gap in the old collection and
 *     prepend to the new collection (new artwork becomes #1 there).
 *   - All in a transaction.
 */
router.patch('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const parsed = updateArtworkSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid body', issues: parsed.error.issues });
      return;
    }
    const data = parsed.data;

    if (data.audioCompanionId) {
      const track = await prisma.track.findUnique({
        where: { id: data.audioCompanionId },
        select: { id: true },
      });
      if (!track) {
        res.status(400).json({ error: 'audioCompanionId does not reference an existing track' });
        return;
      }
    }
    if (data.collectionId) {
      const collection = await prisma.collection.findUnique({
        where: { id: data.collectionId },
        select: { id: true },
      });
      if (!collection) {
        res.status(400).json({ error: 'collectionId does not reference an existing collection' });
        return;
      }
    }
    if (data.connectedProductIds && data.connectedProductIds.length > 0) {
      const found = await prisma.product.findMany({
        where: { id: { in: data.connectedProductIds } },
        select: { id: true },
      });
      if (found.length !== data.connectedProductIds.length) {
        res.status(400).json({ error: 'One or more connectedProductIds do not exist' });
        return;
      }
    }

    const existing = await prisma.artwork.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      res.status(404).json({ error: 'Artwork not found' });
      return;
    }

    // Detect collection change → triggers reorder dance
    const collectionChanged =
      data.collectionId !== undefined &&
      data.collectionId !== existing.collectionId;

    const artwork = await prisma.$transaction(async (tx) => {
      if (collectionChanged) {
        // 1. Close the gap in the OLD collection
        if (existing.collectionId !== null || existing.sortOrder > 0) {
          await tx.artwork.updateMany({
            where: {
              collectionId: existing.collectionId,
              sortOrder: { gt: existing.sortOrder },
            },
            data: { sortOrder: { decrement: 1 } },
          });
        }

        // 2. Shift the NEW collection down to make room for #1
        await tx.artwork.updateMany({
          where: {
            collectionId: data.collectionId ?? null,
            sortOrder: { gte: 1 },
            id: { not: req.params.id }, // don't shift the row we're moving
          },
          data: { sortOrder: { increment: 1 } },
        });
      }

      // 3. Update the row itself
      return tx.artwork.update({
        where: { id: req.params.id },
        data: {
          title: data.title,
          slug: data.slug,
          description: data.description,
          imageUrl: data.imageUrl,
          cloudinaryPublicId: data.cloudinaryPublicId,
          dimensions: data.dimensions,
          medium: data.medium,
          year: data.year,
          available: data.available,
          price: data.price,
          collectionId: data.collectionId,
          audioCompanionId: data.audioCompanionId,
          soundsLikeId: data.soundsLikeId,
          muse: data.muse,
          wordSpoken: data.wordSpoken,
          hueBarUrl: data.hueBarUrl,
          ...(collectionChanged ? { sortOrder: 1 } : {}),
          ...(data.connectedProductIds !== undefined
            ? {
                connectedProducts: {
                  set: data.connectedProductIds.map((id) => ({ id })),
                },
              }
            : {}),
        },
        include: {
          connectedProducts: { select: { id: true } },
        },
      });
    });

    res.json({ artwork });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/artworks/reorder  (admin)
 * Batch reorder. Body: { ids: string[] } — array order becomes sortOrder 1..N.
 * Only rows in the array are touched; others keep their current sortOrder.
 * All in a transaction.
 */
router.post('/reorder', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const parsed = reorderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid body', issues: parsed.error.issues });
      return;
    }
    const { ids } = parsed.data;

    // Verify every id exists
    const found = await prisma.artwork.findMany({
      where: { id: { in: ids } },
      select: { id: true },
    });
    if (found.length !== ids.length) {
      res.status(400).json({ error: 'One or more ids do not exist' });
      return;
    }

    await prisma.$transaction(
      ids.map((id, index) =>
        prisma.artwork.update({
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
 * DELETE /api/artworks/:id  (admin)
 * Close the sortOrder gap in the same collection.
 */
router.delete('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const existing = await prisma.artwork.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      res.status(404).json({ error: 'Artwork not found' });
      return;
    }

    await prisma.$transaction(async (tx) => {
      await tx.artwork.delete({ where: { id: req.params.id } });

      // Close the gap
      await tx.artwork.updateMany({
        where: {
          collectionId: existing.collectionId,
          sortOrder: { gt: existing.sortOrder },
        },
        data: { sortOrder: { decrement: 1 } },
      });
    });

    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;