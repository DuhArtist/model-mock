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
 * Includes audio companion, connected products, related artworks (bi-directional).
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
        relatedTo: {
          orderBy: { sortOrder: 'asc' },
          include: {
            target: {
              select: {
                id: true,
                title: true,
                slug: true,
                imageUrl: true,
                imageUrls: true,
                medium: true,
                year: true,
                available: true,
              },
            },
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

    // Bi-directional related artworks — writes are symmetric, so relatedTo
    // already includes both directions for the current artwork. The related
    // targets may be unavailable (the related row persists even if target
    // is toggled unavailable) — filter those for public.
    const relatedArtworks = artwork.relatedTo
      .map((r) => r.target)
      .filter((t) => isAdmin(req) || t.available)
      .map(({ available: _a, ...rest }) => rest);

    res.json({
      artwork: {
        ...artwork,
        relatedArtworks,
      },
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/artworks/:id
 * Admin editing — relatedArtworkIds ordered by sortOrder.
 */
router.get('/:id', optionalAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const artwork = await prisma.artwork.findUnique({
      where: { id: req.params.id },
      include: {
        connectedProducts: { select: { id: true } },
        relatedTo: {
          orderBy: { sortOrder: 'asc' },
          select: { targetId: true },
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
    res.json({
      artwork: {
        ...artwork,
        relatedArtworkIds: artwork.relatedTo.map((r) => r.targetId),
      },
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/artworks  (admin)
 */
router.post('/', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const parsed = createArtworkSchema.safeParse(req.body);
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
    if (data.relatedArtworkIds && data.relatedArtworkIds.length > 0) {
      const found = await prisma.artwork.findMany({
        where: { id: { in: data.relatedArtworkIds } },
        select: { id: true },
      });
      if (found.length !== data.relatedArtworkIds.length) {
        res.status(400).json({ error: 'One or more relatedArtworkIds do not exist' });
        return;
      }
    }

    const imageUrls =
      data.imageUrls && data.imageUrls.length > 0
        ? data.imageUrls
        : data.imageUrl
          ? [data.imageUrl]
          : [];

    const artwork = await prisma.$transaction(async (tx) => {
      await tx.artwork.updateMany({
        where: {
          collectionId: data.collectionId ?? null,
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
          imageUrls,
          cloudinaryPublicId: data.cloudinaryPublicId ?? null,
          dimensions: data.dimensions ?? null,
          medium: data.medium ?? null,
          year: data.year ?? null,
          available: data.available ?? false,
          price: data.price ?? null,
          sortOrder: 1,
          collectionId: data.collectionId ?? null,
          audioCompanionId: data.audioCompanionId ?? null,
          soundsLikeId: data.soundsLikeId ?? null,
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

    // Bi-directional related artworks — create both directions after the
    // main row is created (needs the new artwork id).
    if (data.relatedArtworkIds && data.relatedArtworkIds.length > 0) {
      await prisma.$transaction(async (tx) => {
        // Forward (this artwork → related)
        await tx.artworkRelated.createMany({
          data: data.relatedArtworkIds!.map((targetId, index) => ({
            sourceId: artwork.id,
            targetId,
            sortOrder: index,
          })),
        });
        // Reverse (related → this artwork) — append to each target's list
        for (const targetId of data.relatedArtworkIds!) {
          const max = await tx.artworkRelated.aggregate({
            where: { sourceId: targetId },
            _max: { sortOrder: true },
          });
          const nextOrder = (max._max.sortOrder ?? -1) + 1;
          await tx.artworkRelated.create({
            data: { sourceId: targetId, targetId: artwork.id, sortOrder: nextOrder },
          });
        }
      });
    }

    res.status(201).json({
      artwork: {
        ...artwork,
        relatedArtworkIds: data.relatedArtworkIds ?? [],
      },
    });
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /api/artworks/:id  (admin)
 */
router.patch('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const parsed = updateArtworkSchema.safeParse(req.body);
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
    if (data.relatedArtworkIds && data.relatedArtworkIds.length > 0) {
      const found = await prisma.artwork.findMany({
        where: { id: { in: data.relatedArtworkIds } },
        select: { id: true },
      });
      if (found.length !== data.relatedArtworkIds.length) {
        res.status(400).json({ error: 'One or more relatedArtworkIds do not exist' });
        return;
      }
    }

    const existing = await prisma.artwork.findUnique({ where: { id: artworkId } });
    if (!existing) {
      res.status(404).json({ error: 'Artwork not found' });
      return;
    }

    const collectionChanged =
      data.collectionId !== undefined &&
      data.collectionId !== existing.collectionId;

    const artwork = await prisma.$transaction(async (tx) => {
      if (collectionChanged) {
        if (existing.collectionId !== null || existing.sortOrder > 0) {
          await tx.artwork.updateMany({
            where: {
              collectionId: existing.collectionId,
              sortOrder: { gt: existing.sortOrder },
            },
            data: { sortOrder: { decrement: 1 } },
          });
        }

        await tx.artwork.updateMany({
          where: {
            collectionId: data.collectionId ?? null,
            sortOrder: { gte: 1 },
            id: { not: artworkId },
          },
          data: { sortOrder: { increment: 1 } },
        });
      }

      return tx.artwork.update({
        where: { id: artworkId },
        data: {
          title: data.title,
          slug: data.slug,
          description: data.description,
          imageUrl: data.imageUrl,
          imageUrls: data.imageUrls,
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

    // Bi-directional related artworks replacement
    if (data.relatedArtworkIds !== undefined) {
      const relatedIds = data.relatedArtworkIds;
      await prisma.$transaction(async (tx) => {
        // Remove all existing forward + reverse rows for this artwork
        await tx.artworkRelated.deleteMany({
          where: {
            OR: [
              { sourceId: artworkId },
              { targetId: artworkId },
            ],
          },
        });
        // Recreate forward rows
        if (relatedIds.length > 0) {
          await tx.artworkRelated.createMany({
            data: relatedIds.map((targetId, index) => ({
              sourceId: artworkId,
              targetId,
              sortOrder: index,
            })),
          });
          // Recreate reverse rows
          for (const targetId of relatedIds) {
            const max = await tx.artworkRelated.aggregate({
              where: { sourceId: targetId },
              _max: { sortOrder: true },
            });
            const nextOrder = (max._max.sortOrder ?? -1) + 1;
            await tx.artworkRelated.create({
              data: {
                sourceId: targetId,
                targetId: artworkId,
                sortOrder: nextOrder,
              },
            });
          }
        }
      });
    }

    res.json({
      artwork: {
        ...artwork,
        relatedArtworkIds: data.relatedArtworkIds,
      },
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/artworks/reorder  (admin)
 */
router.post('/reorder', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const parsed = reorderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid body', issues: parsed.error.issues });
      return;
    }
    const { ids } = parsed.data;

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