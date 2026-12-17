import { Router } from 'express';
import type { Response, NextFunction } from 'express';
import {
  createMusicReleaseSchema,
  updateMusicReleaseSchema,
  musicListQuerySchema,
  createTrackSchema,
  reorderSchema,   // ← add
  type MusicListQuery,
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

function isP2002(err: unknown): err is { code: 'P2002'; meta?: { target?: string[] } } {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code: unknown }).code === 'P2002'
  );
}

/**
 * GET /api/music-releases
 * Paginated list, no tracks. Filter by type, search on title/description.
 */
router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const parsed = musicListQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid query', issues: parsed.error.issues });
      return;
    }
    const q: MusicListQuery = parsed.data;

    const where = {
      ...(q.type ? { type: q.type } : {}),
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
      prisma.musicRelease.findMany({
        where,
        orderBy: [{ sortOrder: 'asc' }, { releaseDate: 'desc' }],
        skip: (q.page - 1) * q.limit,
        take: q.limit,
        include: { _count: { select: { tracks: true } } },  // ← add this
      }),
      prisma.musicRelease.count({ where }),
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
 * GET /api/music-releases/by-slug/:slug
 * Public — used by /music/:slug detail page.
 * Includes tracks and any artworks that point at this release.
 */
router.get('/by-slug/:slug', optionalAuth, async (req, res, next) => {
  try {
    const release = await prisma.musicRelease.findUnique({
      where: { slug: req.params.slug },
      include: {
        tracks: { orderBy: { trackNumber: 'asc' } },
        visualCompanions: {
          select: { id: true, title: true, slug: true, imageUrl: true },
        },
        artworks: {
          where: { available: true },
          select: {
            id: true,
            title: true,
            slug: true,
            imageUrl: true,
          },
        },
      },
    });
    if (!release) {
      res.status(404).json({ error: 'Music release not found' });
      return;
    }
    res.json({ release });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/music-releases/:id
 * Full release with tracks ordered by trackNumber.
 */
router.get('/:id', optionalAuth, async (req, res, next) => {
  try {
    const release = await prisma.musicRelease.findUnique({
      where: { id: req.params.id },
      include: {
        tracks: { orderBy: { trackNumber: 'asc' } },
        visualCompanions: {
          where: { available: true },
          select: { id: true, title: true, slug: true, imageUrl: true },
        },
      },
    });
    if (!release) {
      res.status(404).json({ error: 'Music release not found' });
      return;
    }
    res.json({ release });
  } catch (err) {
    next(err);
  }
});
/**
 * POST /api/music-releases  (admin)
 * Inline track creation: accepts `tracks: [...]`, creates release + tracks atomically.
 *
 * Sort semantics: new release becomes #1 within its `type`. Existing releases
 * of the same type shift down by 1.
 */
router.post('/', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const parsed = createMusicReleaseSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid body', issues: parsed.error.issues });
      return;
    }

    const { tracks, visualCompanionIds, ...releaseData } = parsed.data;

    if (tracks && tracks.length > 0) {
      const numbers = tracks.map((t) => t.trackNumber);
      if (new Set(numbers).size !== numbers.length) {
        res.status(400).json({
          error: 'Duplicate trackNumber values in `tracks` array',
        });
        return;
      }
    }

    // Validate visual companions exist
    if (visualCompanionIds && visualCompanionIds.length > 0) {
      const found = await prisma.artwork.findMany({
        where: { id: { in: visualCompanionIds } },
        select: { id: true },
      });
      if (found.length !== visualCompanionIds.length) {
        res.status(400).json({
          error: 'One or more visualCompanionIds do not exist',
        });
        return;
      }
    }

    try {
      const release = await prisma.$transaction(async (tx) => {
        // Prepend: shift everything in the same type down by 1.
        await tx.musicRelease.updateMany({
          where: {
            type: releaseData.type,
            sortOrder: { gte: 1 },
          },
          data: { sortOrder: { increment: 1 } },
        });

        return tx.musicRelease.create({
          data: {
            ...releaseData,
            sortOrder: 1,
            tracks:
              tracks && tracks.length > 0 ? { create: tracks } : undefined,
            visualCompanions:
              visualCompanionIds && visualCompanionIds.length > 0
                ? { connect: visualCompanionIds.map((id) => ({ id })) }
                : undefined,
          },
          include: {
            tracks: { orderBy: { trackNumber: 'asc' } },
            visualCompanions: {
              select: { id: true, title: true, slug: true, imageUrl: true },
            },
          },
        });
      });

      res.status(201).json({ release });
    } catch (err) {
      if (isP2002(err)) {
        const field = err.meta?.target?.join(', ') ?? 'unique field';
        res.status(400).json({ error: `Unique constraint failed on: ${field}` });
        return;
      }
      throw err;
    }
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/music-releases/reorder  (admin)
 * Batch reorder. Body: { ids: string[] } — array order becomes sortOrder 1..N.
 * Only rows in the array are touched.
 */
router.post('/reorder', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const parsed = reorderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid body', issues: parsed.error.issues });
      return;
    }
    const { ids } = parsed.data;

    const found = await prisma.musicRelease.findMany({
      where: { id: { in: ids } },
      select: { id: true },
    });
    if (found.length !== ids.length) {
      res.status(400).json({ error: 'One or more ids do not exist' });
      return;
    }

    await prisma.$transaction(
      ids.map((id, index) =>
        prisma.musicRelease.update({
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

router.patch('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const parsed = updateMusicReleaseSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid body', issues: parsed.error.issues });
      return;
    }

    const { visualCompanionIds, ...rest } = parsed.data;

    const existing = await prisma.musicRelease.findUnique({
      where: { id: req.params.id },
      select: { id: true },
    });
    if (!existing) {
      res.status(404).json({ error: 'Music release not found' });
      return;
    }

    if (visualCompanionIds && visualCompanionIds.length > 0) {
      const found = await prisma.artwork.findMany({
        where: { id: { in: visualCompanionIds } },
        select: { id: true },
      });
      if (found.length !== visualCompanionIds.length) {
        res.status(400).json({
          error: 'One or more visualCompanionIds do not exist',
        });
        return;
      }
    }

    try {
      const release = await prisma.musicRelease.update({
        where: { id: req.params.id },
        data: {
          ...rest,
          ...(visualCompanionIds !== undefined
            ? {
                visualCompanions: {
                  set: visualCompanionIds.map((id) => ({ id })),
                },
              }
            : {}),
        },
        include: {
          tracks: { orderBy: { trackNumber: 'asc' } },
          visualCompanions: {
            select: { id: true, title: true, slug: true, imageUrl: true },
          },
        },
      });
      res.json({ release });
    } catch (err) {
      if (isP2002(err)) {
        const field = err.meta?.target?.join(', ') ?? 'unique field';
        res.status(400).json({ error: `Unique constraint failed on: ${field}` });
        return;
      }
      throw err;
    }
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/music-releases/:id  (admin)
 * Cascades to tracks; nulls Artwork.soundsLikeId pointing here.
 */
router.delete('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const existing = await prisma.musicRelease.findUnique({
      where: { id: req.params.id },
    });
    if (!existing) {
      res.status(404).json({ error: 'Music release not found' });
      return;
    }

    await prisma.$transaction(async (tx) => {
      await tx.musicRelease.delete({ where: { id: req.params.id } });

      // Close the gap in the same type
      await tx.musicRelease.updateMany({
        where: {
          type: existing.type,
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

/**
 * POST /api/music-releases/:id/tracks  (admin)
 * Add a single track to an existing release.
 */
router.post('/:id/tracks', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const parsed = createTrackSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid body', issues: parsed.error.issues });
      return;
    }

    const releaseId = req.params.id;
    if (!releaseId) {
      res.status(400).json({ error: 'Missing release id' });
      return;
    }

    const release = await prisma.musicRelease.findUnique({
      where: { id: releaseId },
      select: { id: true },
    });
    if (!release) {
      res.status(404).json({ error: 'Music release not found' });
      return;
    }

    try {
      const track = await prisma.track.create({
        data: { ...parsed.data, releaseId },
      });
      res.status(201).json({ track });
    } catch (err) {
      if (isP2002(err)) {
        res.status(400).json({
          error: `Track number ${parsed.data.trackNumber} already exists on this release`,
        });
        return;
      }
      throw err;
    }
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /api/music-releases/:id/tracks/:trackId  (admin)
 */
router.patch(
  '/:id/tracks/:trackId',
  requireAuth,
  requireAdmin,
  async (req, res, next) => {
    try {
      const partialTrackSchema = createTrackSchema.partial();
      const parsed = partialTrackSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid body', issues: parsed.error.issues });
        return;
      }

      const existing = await prisma.track.findFirst({
        where: { id: req.params.trackId, releaseId: req.params.id },
        select: { id: true },
      });
      if (!existing) {
        res.status(404).json({ error: 'Track not found on this release' });
        return;
      }

      try {
        const track = await prisma.track.update({
          where: { id: req.params.trackId },
          data: parsed.data,
        });
        res.json({ track });
      } catch (err) {
        if (isP2002(err)) {
          res.status(400).json({ error: 'Track number collision on this release' });
          return;
        }
        throw err;
      }
    } catch (err) {
      next(err);
    }
  },
);

/**
 * DELETE /api/music-releases/:id/tracks/:trackId  (admin)
 */
router.delete(
  '/:id/tracks/:trackId',
  requireAuth,
  requireAdmin,
  async (req, res, next) => {
    try {
      const existing = await prisma.track.findFirst({
        where: { id: req.params.trackId, releaseId: req.params.id },
        select: { id: true },
      });
      if (!existing) {
        res.status(404).json({ error: 'Track not found on this release' });
        return;
      }
      await prisma.track.delete({ where: { id: req.params.trackId } });
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  },
);

export default router;