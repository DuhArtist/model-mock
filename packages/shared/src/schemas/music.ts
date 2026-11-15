import { z } from 'zod';
import { paginationSchema } from './common.js';

export const trackSchema = z.object({
  id: z.string(),
  title: z.string(),
  durationSec: z.number().int().nonnegative().nullable(),
  trackNumber: z.number().int().nonnegative(),
  audioUrl: z.string().url().nullable(),
  releaseId: z.string(),
  createdAt: z.string().datetime(),
});
export type Track = z.infer<typeof trackSchema>;

export const musicReleaseSchema = z.object({
  id: z.string(),
  title: z.string(),
  slug: z.string(),
  description: z.string().nullable(),
  coverImageUrl: z.string().url().nullable(),
  releaseDate: z.string().datetime().nullable(),
  streamingUrl: z.string().url().nullable(),
  isPublished: z.boolean(),
  visualCompanionId: z.string().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  tracks: z.array(trackSchema).optional(),
});
export type MusicRelease = z.infer<typeof musicReleaseSchema>;

export const createMusicReleaseSchema = musicReleaseSchema
  .omit({ id: true, createdAt: true, updatedAt: true, tracks: true })
  .extend({
    slug: z
      .string()
      .min(1)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be kebab-case'),
  });
export type CreateMusicReleaseInput = z.infer<typeof createMusicReleaseSchema>;

export const updateMusicReleaseSchema = createMusicReleaseSchema.partial();
export type UpdateMusicReleaseInput = z.infer<typeof updateMusicReleaseSchema>;

export const musicListQuerySchema = paginationSchema.extend({
  isPublished: z.coerce.boolean().optional(),
  search: z.string().optional(),
});
export type MusicListQuery = z.infer<typeof musicListQuerySchema>;