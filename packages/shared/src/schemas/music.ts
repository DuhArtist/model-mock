import { z } from 'zod';
import { paginationSchema } from './common.js';

export const releaseTypeSchema = z.enum([
  'SINGLE',
  'EP',
  'ALBUM',
  'MIXTAPE',
  'FEATURE',
  'APPEARANCE',
]);
export type ReleaseType = z.infer<typeof releaseTypeSchema>;

export const trackSchema = z.object({
  id: z.string(),
  title: z.string(),
  trackNumber: z.number().int().positive(),
  durationSec: z.number().int().nonnegative(),
  audioUrl: z.string().url().nullable(),
  lyrics: z.string().nullable(),
  credits: z.string().nullable(),
  releaseId: z.string(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type Track = z.infer<typeof trackSchema>;

export const musicReleaseSchema = z.object({
  id: z.string(),
  title: z.string(),
  slug: z.string(),
  description: z.string().nullable(),
  coverImage: z.string().url(),
  releaseDate: z.string().datetime(),
  type: releaseTypeSchema,
  sortOrder: z.number().int().min(1),
  spotifyUrl: z.string().url().nullable(),
  appleMusicUrl: z.string().url().nullable(),
  bandcampUrl: z.string().url().nullable(),
  youtubeUrl: z.string().url().nullable(),
  soundcloudUrl: z.string().url().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  tracks: z.array(trackSchema).optional(),
  _count: z.object({ tracks: z.number().int() }).optional(),
});
export type MusicRelease = z.infer<typeof musicReleaseSchema>;

const htmlStringSchema = z
  .string()
  .refine((v) => !/<script\b/i.test(v), 'HTML must not contain <script> tags');

export const createTrackSchema = trackSchema
  .omit({
    id: true,
    releaseId: true,
    createdAt: true,
    updatedAt: true,
  })
  .extend({
    audioUrl: z.string().url().nullable().optional(),
    lyrics: z.string().nullable().optional(),
    credits: z.string().nullable().optional(),
  });
export type CreateTrackInput = z.infer<typeof createTrackSchema>;

export const createMusicReleaseSchema = musicReleaseSchema
  .omit({
    id: true,
    createdAt: true,
    updatedAt: true,
    tracks: true,
  })
  .extend({
    slug: z
      .string()
      .min(1)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be kebab-case'),
    releaseDate: z.string().datetime(),
    description: htmlStringSchema.nullable().optional(),
    sortOrder: z.number().int().optional(),
    spotifyUrl: z.string().url().nullable().optional(),
    appleMusicUrl: z.string().url().nullable().optional(),
    bandcampUrl: z.string().url().nullable().optional(),
    youtubeUrl: z.string().url().nullable().optional(),
    soundcloudUrl: z.string().url().nullable().optional(),
    tracks: z.array(createTrackSchema).optional(),
    visualCompanionIds: z.array(z.string()).optional(),
  });
export type CreateMusicReleaseInput = z.infer<typeof createMusicReleaseSchema>;

export const musicReleaseWithRelationsSchema = musicReleaseSchema
  .omit({ tracks: true })
  .extend({
    tracks: z.array(trackSchema),
    visualCompanions: z.array(
      z.object({
        id: z.string(),
        title: z.string(),
        slug: z.string(),
        imageUrl: z.string().url(),
      }),
    )
    .optional(),
  });
export type MusicReleaseWithRelations = z.infer<typeof musicReleaseWithRelationsSchema>;

export const updateMusicReleaseSchema = createMusicReleaseSchema
  .omit({ tracks: true })
  .partial();
export type UpdateMusicReleaseInput = z.infer<typeof updateMusicReleaseSchema>;

export const musicListQuerySchema = paginationSchema.extend({
  type: releaseTypeSchema.optional(),
  search: z.string().optional(),
});
export type MusicListQuery = z.infer<typeof musicListQuerySchema>;