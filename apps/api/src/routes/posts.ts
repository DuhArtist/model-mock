import { Router } from 'express';
import {
  createPostSchema,
  updatePostSchema,
  postListQuerySchema,
  type PostListQuery,
} from '@duhartist/shared';
import { prisma } from '../lib/prisma.js';
import {
  requireAuth,
  requireAdmin,
  optionalAuth,
  isAdmin,
  type AuthenticatedRequest,
} from '../middleware/auth.js';
import {
  optionalFanAuth,
  type FanAuthenticatedRequest,
} from '../middleware/fan-auth.js';

const router = Router();

// ── Gating ─────────────────────────────────────────────────
// Returns true when the viewer may see the post's full mediaUrls.
// - Not paywalled → always entitled.
// - Paywalled + no fan → not entitled.
// - minTierPriceCents === null → free (no gate) → entitled.
// - minTierPriceCents === 0 → any ACTIVE subscriber → entitled.
// - minTierPriceCents === N → ACTIVE sub whose tier.priceCents >= N.
async function viewerHasAccess(
  fanId: string | undefined,
  post: { isPaywalled: boolean; minTierPriceCents: number | null },
): Promise<boolean> {
  if (!post.isPaywalled) return true;
  if (post.minTierPriceCents === null) return true;
  if (!fanId) return false;

  const sub = await prisma.subscription.findFirst({
    where: { fanId, status: 'ACTIVE' },
    orderBy: { createdAt: 'desc' },
    include: { tier: { select: { priceCents: true } } },
  });
  if (!sub) return false;
  if (post.minTierPriceCents === 0) return true;

  const tierPrice = sub.tier?.priceCents ?? sub.priceCents;
  return tierPrice >= post.minTierPriceCents;
}

type PostRow = {
  id: string;
  body: string | null;
  mediaUrls: string[];
  mediaType: 'IMAGE' | 'VIDEO' | 'AUDIO' | 'TEXT';
  isPaywalled: boolean;
  minTierPriceCents: number | null;
  previewUrl: string | null;
  publishedAt: Date;
  createdAt: Date;
  updatedAt: Date;
};

function serializePublicPost(post: PostRow, hasAccess: boolean) {
  return {
    id: post.id,
    body: post.body,
    mediaUrls: hasAccess ? post.mediaUrls : undefined,
    mediaType: post.mediaType,
    isPaywalled: post.isPaywalled,
    minTierPriceCents: post.minTierPriceCents,
    previewUrl: post.previewUrl,
    locked: post.isPaywalled && !hasAccess,
    publishedAt: post.publishedAt.toISOString(),
    createdAt: post.createdAt.toISOString(),
    updatedAt: post.updatedAt.toISOString(),
  };
}

// ── GET /api/posts — public feed ───────────────────────────
// Anonymous + fan both allowed. Server-side gating: locked posts
// omit mediaUrls. Admin sees full (admin bypass via isAdmin).
router.get(
  '/',
  optionalFanAuth,
  optionalAuth,
  async (req: FanAuthenticatedRequest, res, next) => {
    try {
      const parsed = postListQuerySchema.safeParse(req.query);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid query', issues: parsed.error.issues });
        return;
      }
      const q: PostListQuery = parsed.data;
      const admin = isAdmin(req as unknown as AuthenticatedRequest);

      const where = q.mediaType ? { mediaType: q.mediaType } : {};

      const [items, total] = await Promise.all([
        prisma.post.findMany({
          where,
          orderBy: { publishedAt: 'desc' },
          skip: (q.page - 1) * q.limit,
          take: q.limit,
        }),
        prisma.post.count({ where }),
      ]);

      const fanId = req.fan?.id;

      // Resolve access per post. Admin bypasses all gating.
      const serialized = await Promise.all(
        items.map(async (post) => {
          const hasAccess = admin ? true : await viewerHasAccess(fanId, post);
          return serializePublicPost(post, hasAccess);
        }),
      );

      res.json({
        items: serialized,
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
  },
);

// ── GET /api/posts/:id — admin ─────────────────────────────
router.get('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const post = await prisma.post.findUnique({ where: { id: req.params.id } });
    if (!post) {
      res.status(404).json({ error: 'Post not found' });
      return;
    }
    res.json({ post });
  } catch (err) {
    next(err);
  }
});

// ── POST /api/posts — admin ────────────────────────────────
router.post('/', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const parsed = createPostSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid body', issues: parsed.error.issues });
      return;
    }
    const data = parsed.data;

    const post = await prisma.post.create({
      data: {
        body: data.body ?? null,
        mediaUrls: data.mediaUrls,
        mediaType: data.mediaType,
        isPaywalled: data.isPaywalled,
        minTierPriceCents: data.minTierPriceCents ?? null,
        previewUrl: data.previewUrl ?? null,
        ...(data.publishedAt ? { publishedAt: new Date(data.publishedAt) } : {}),
      },
    });
    res.status(201).json({ post });
  } catch (err) {
    next(err);
  }
});

// ── PATCH /api/posts/:id — admin ───────────────────────────
router.patch('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const parsed = updatePostSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid body', issues: parsed.error.issues });
      return;
    }
    const data = parsed.data;

    const existing = await prisma.post.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      res.status(404).json({ error: 'Post not found' });
      return;
    }

    const post = await prisma.post.update({
      where: { id: req.params.id },
      data: {
        body: data.body,
        mediaUrls: data.mediaUrls,
        mediaType: data.mediaType,
        isPaywalled: data.isPaywalled,
        minTierPriceCents: data.minTierPriceCents,
        previewUrl: data.previewUrl,
        ...(data.publishedAt ? { publishedAt: new Date(data.publishedAt) } : {}),
      },
    });
    res.json({ post });
  } catch (err) {
    next(err);
  }
});

// ── DELETE /api/posts/:id — admin ──────────────────────────
router.delete('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const existing = await prisma.post.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      res.status(404).json({ error: 'Post not found' });
      return;
    }
    await prisma.post.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;