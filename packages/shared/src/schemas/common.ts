import { z } from 'zod';

export const idSchema = z.string().cuid();

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type Pagination = z.infer<typeof paginationSchema>;

export const paginatedMetaSchema = z.object({
  page: z.number().int(),
  limit: z.number().int(),
  total: z.number().int(),
  totalPages: z.number().int(),
});

export type PaginatedMeta = z.infer<typeof paginatedMetaSchema>;

export const apiErrorSchema = z.object({
  error: z.string(),
  issues: z.array(z.any()).optional(),
});

export type ApiError = z.infer<typeof apiErrorSchema>;

/**
 * Batch reorder payload. The array order IS the new sortOrder (1..N).
 * - Artworks: scope = collectionId (implicit from the ids passed)
 * - Music: scope = type (implicit)
 * - Products: scope = global
 */
export const reorderSchema = z.object({
  ids: z.array(z.string()).min(1),
});
export type ReorderInput = z.infer<typeof reorderSchema>;

/**
 * Response from GET /api/hue-bars.
 * Filenames only; client prefixes with /images/hue-bars/.
 */
export const hueBarsResponseSchema = z.object({
  bars: z.array(z.string()),
});
export type HueBarsResponse = z.infer<typeof hueBarsResponseSchema>;