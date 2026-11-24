import { Router } from 'express';
import { createCollectionSchema, updateCollectionSchema } from '@duhartist/shared';
import { prisma } from '../lib/prisma.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { reqParam } from '../middleware/req-param.js';

const router = Router();

/** GET /api/collections — public list with artwork counts, sorted. */
router.get('/', async (_req, res, next) => {
  try {
    const collections = await prisma.collection.findMany({
      orderBy: [{ sortOrder: 'asc' }, { title: 'asc' }],
      include: { _count: { select: { artworks: true } } },
    });
    res.json({ collections });
  } catch (err) {
    next(err);
  }
});

/** GET /api/collections/:id — public single with count. */
router.get('/:id', async (req, res, next) => {
  try {
    const collection = await prisma.collection.findUnique({
      where: { id: reqParam(req, 'id') },
      include: { _count: { select: { artworks: true } } },
    });
    if (!collection) {
      res.status(404).json({ error: 'Collection not found' });
      return;
    }
    res.json({ collection });
  } catch (err) {
    next(err);
  }
});

/** POST /api/collections — admin create. */
router.post('/', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const parsed = createCollectionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid body', issues: parsed.error.issues });
      return;
    }
    const data = parsed.data;
    const collection = await prisma.collection.create({
      data: {
        title: data.title,
        slug: data.slug,
        description: data.description ?? null,
        coverImage: data.coverImage ?? null,
        sortOrder: data.sortOrder ?? 0,
      },
      include: { _count: { select: { artworks: true } } },
    });
    res.status(201).json({ collection });
  } catch (err: any) {
    if (err?.code === 'P2002') {
      res.status(409).json({ error: 'A collection with that slug already exists' });
      return;
    }
    next(err);
  }
});

/** PATCH /api/collections/:id — admin update. */
router.patch('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const id = reqParam(req, 'id');
    const parsed = updateCollectionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid body', issues: parsed.error.issues });
      return;
    }
    const existing = await prisma.collection.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ error: 'Collection not found' });
      return;
    }
    const collection = await prisma.collection.update({
      where: { id },
      data: parsed.data,
      include: { _count: { select: { artworks: true } } },
    });
    res.json({ collection });
  } catch (err: any) {
    if (err?.code === 'P2002') {
      res.status(409).json({ error: 'A collection with that slug already exists' });
      return;
    }
    next(err);
  }
});

/** DELETE /api/collections/:id — admin. Blocked if artworks reference it. */
router.delete('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const id = reqParam(req, 'id');
    const existing = await prisma.collection.findUnique({
      where: { id },
      include: { _count: { select: { artworks: true } } },
    });
    if (!existing) {
      res.status(404).json({ error: 'Collection not found' });
      return;
    }
    if (existing._count.artworks > 0) {
      res.status(409).json({
        error: `Cannot delete: ${existing._count.artworks} artwork(s) still assigned. Reassign them first.`,
        artworkCount: existing._count.artworks,
      });
      return;
    }
    await prisma.collection.delete({ where: { id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;