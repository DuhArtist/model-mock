import { z } from 'zod';

// ── Primitives ─────────────────────────────────────────────

export const mediaTypeSchema = z.enum(['IMAGE', 'VIDEO', 'AUDIO', 'TEXT']);

// ── Admin / full post (all fields, mediaUrls always present) ──

export const postSchema = z.object({
  id: z.string(),
  body: z.string().nullable(),
  mediaUrls: z.array(z.string()),
  mediaType: mediaTypeSchema,
  isPaywalled: z.boolean(),
  minTierPriceCents: z.number().int().nullable(),
  priceCents: z.number().int().nullable(),
  previewUrl: z.string().nullable(),
  publishedAt: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

// ── Public post (feed) ─────────────────────────────────────
// `mediaUrls` is optional — the server omits it for non-entitled viewers
// on paywalled posts (server-side gating). Present → viewer has access.
// `locked` tells the client to render PaywallOverlay (no guessing from
// mediaUrls.length — a gated post can legitimately have 0 media).

export const publicPostSchema = z.object({
  id: z.string(),
  body: z.string().nullable(),
  mediaUrls: z.array(z.string()).optional(),
  mediaType: mediaTypeSchema,
  isPaywalled: z.boolean(),
  minTierPriceCents: z.number().int().nullable(),
  previewUrl: z.string().nullable(),
  locked: z.boolean(), // true → viewer is not entitled; mediaUrls omitted
  publishedAt: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

// ── Admin input ────────────────────────────────────────────

export const createPostSchema = z.object({
  body: z.string().optional(),
  mediaUrls: z.array(z.string().url()).default([]),
  mediaType: mediaTypeSchema.default('IMAGE'),
  isPaywalled: z.boolean().default(false),
  minTierPriceCents: z.number().int().min(0).nullable().optional(),
  previewUrl: z.string().url().nullable().optional(),
  publishedAt: z.string().datetime().optional(),
});

export const updatePostSchema = createPostSchema.partial();

export const postListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  mediaType: mediaTypeSchema.optional(),
});

export const postListResponseSchema = z.object({
  items: z.array(publicPostSchema),
  meta: z.object({
    page: z.number().int(),
    limit: z.number().int(),
    total: z.number().int(),
    totalPages: z.number().int(),
  }),
});

// ── Types ──────────────────────────────────────────────────

export type MediaType = z.infer<typeof mediaTypeSchema>;
export type Post = z.infer<typeof postSchema>;
export type PublicPost = z.infer<typeof publicPostSchema>;
export type CreatePostInput = z.infer<typeof createPostSchema>;
export type UpdatePostInput = z.infer<typeof updatePostSchema>;
export type PostListQuery = z.infer<typeof postListQuerySchema>;
export type PostListResponse = z.infer<typeof postListResponseSchema>;