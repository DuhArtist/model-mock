import { Router } from 'express';
import type { Response, NextFunction } from 'express';
import {
  createArtworkSchema,
  updateArtworkSchema,
  artworkListQuerySchema,
  type ArtworkListQuery,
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
 * GET /api/artworks
 * Public: only available items. Admin: everything (can filter with ?available=false).
 * Query: page, limit, available, collectionId, search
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
 * Same visibility rule as GET /:id: unpublished hidden from anonymous.
 */
router.get('/by-slug/:slug', optionalAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const artwork = await prisma.artwork.findUnique({
      where: { slug: req.params.slug },
      include: {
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
 * Anonymous: 404 if unavailable. Admin: always.
 */
router.get('/:id', optionalAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const artwork = await prisma.artwork.findUnique({ where: { id: req.params.id } });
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
 */
router.post('/', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const parsed = createArtworkSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid body', issues: parsed.error.issues });
      return;
    }
    const data = parsed.data;

    if (data.soundsLikeId) {
      const release = await prisma.musicRelease.findUnique({
        where: { id: data.soundsLikeId },
        select: { id: true },
      });
      if (!release) {
        res.status(400).json({
          error: 'soundsLikeId does not reference an existing music release',
        });
        return;
      }
    }

    if (data.collectionId) {
      const collection = await prisma.collection.findUnique({
        where: { id: data.collectionId },
        select: { id: true },
      });
      if (!collection) {
        res.status(400).json({
          error: 'collectionId does not reference an existing collection',
        });
        return;
      }
    }

    const artwork = await prisma.artwork.create({
      data: {
        title: data.title,
        slug: data.slug,
        description: data.description,
        imageUrl: data.imageUrl,
        cloudinaryPublicId: data.cloudinaryPublicId ?? null,
        dimensions: data.dimensions,
        medium: data.medium,
        year: data.year,
        available: data.available ?? false,
        price: data.price ?? null,
        sortOrder: data.sortOrder ?? 0,
        collectionId: data.collectionId,
        soundsLikeId: data.soundsLikeId,
      },
    });

    res.status(201).json({ artwork });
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

    if (data.soundsLikeId) {
      const release = await prisma.musicRelease.findUnique({
        where: { id: data.soundsLikeId },
        select: { id: true },
      });
      if (!release) {
        res.status(400).json({
          error: 'soundsLikeId does not reference an existing music release',
        });
        return;
      }
    }

    if (data.collectionId) {
      const collection = await prisma.collection.findUnique({
        where: { id: data.collectionId },
        select: { id: true },
      });
      if (!collection) {
        res.status(400).json({
          error: 'collectionId does not reference an existing collection',
        });
        return;
      }
    }

    const existing = await prisma.artwork.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      res.status(404).json({ error: 'Artwork not found' });
      return;
    }

    const artwork = await prisma.artwork.update({
      where: { id: req.params.id },
      data,
    });

    res.json({ artwork });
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
    await prisma.artwork.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;