import { Router } from 'express';
import type { Response, NextFunction } from 'express';
import {
  createMusicReleaseSchema,
  updateMusicReleaseSchema,
  musicListQuerySchema,
  createTrackSchema,
  type MusicListQuery,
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
      include: { tracks: { orderBy: { trackNumber: 'asc' } } },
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
 */

router.post('/', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const parsed = createMusicReleaseSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid body', issues: parsed.error.issues });
      return;
    }

    const { tracks, ...releaseData } = parsed.data;

    if (tracks && tracks.length > 0) {
      const numbers = tracks.map((t) => t.trackNumber);
      if (new Set(numbers).size !== numbers.length) {
        res.status(400).json({
          error: 'Duplicate trackNumber values in `tracks` array',
        });
        return;
      }
    }

    try {
      const release = await prisma.musicRelease.create({
        data: {
          ...releaseData,
          sortOrder: releaseData.sortOrder ?? 0,
          tracks: tracks && tracks.length > 0 ? { create: tracks } : undefined,
        },
        include: { tracks: { orderBy: { trackNumber: 'asc' } } },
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
 * PATCH /api/music-releases/:id  (admin)
 * Release fields only — tracks are managed via the track routes.
 */
router.patch('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const parsed = updateMusicReleaseSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid body', issues: parsed.error.issues });
      return;
    }

    const existing = await prisma.musicRelease.findUnique({
      where: { id: req.params.id },
      select: { id: true },
    });
    if (!existing) {
      res.status(404).json({ error: 'Music release not found' });
      return;
    }

    try {
      const release = await prisma.musicRelease.update({
        where: { id: req.params.id },
        data: parsed.data,
        include: { tracks: { orderBy: { trackNumber: 'asc' } } },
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
      select: { id: true },
    });
    if (!existing) {
      res.status(404).json({ error: 'Music release not found' });
      return;
    }
    await prisma.musicRelease.delete({ where: { id: req.params.id } });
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