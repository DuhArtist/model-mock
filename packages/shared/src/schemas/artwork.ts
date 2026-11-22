import { z } from 'zod';
import { paginationSchema } from './common.js';

// Price is stored as integer cents everywhere (DB, API wire, shared types).
// The frontend converts to dollars only for display.
const priceCentsSchema = z.number().int().nonnegative().nullable();

export const artworkSchema = z.object({
  id: z.string(),
  title: z.string(),
  slug: z.string(),
  description: z.string().nullable(),
  imageUrl: z.string().url(),
  cloudinaryPublicId: z.string().nullable(),
  dimensions: z.string().nullable(),
  medium: z.string().nullable(),
  year: z.number().int().nullable(),
  available: z.boolean(),
  price: priceCentsSchema,
  sortOrder: z.number().int(),
  collectionId: z.string().nullable(),
  collection: z
    .object({
      id: z.string(),
      slug: z.string(),
      title: z.string(),
    })
    .nullable()
    .optional(),
  soundsLikeId: z.string().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type Artwork = z.infer<typeof artworkSchema>;

export const createArtworkSchema = artworkSchema
  .omit({ id: true, createdAt: true, updatedAt: true, collection: true })
  .extend({
    slug: z
      .string()
      .min(1)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be kebab-case'),
    description: z.string().nullable().optional(),
    cloudinaryPublicId: z.string().nullable().optional(),
    dimensions: z.string().nullable().optional(),
    medium: z.string().nullable().optional(),
    year: z.number().int().nullable().optional(),
    available: z.boolean().optional(),
    price: priceCentsSchema.optional(),
    sortOrder: z.number().int().optional(),
    collectionId: z.string().nullable().optional(),
    soundsLikeId: z.string().nullable().optional(),
  });
  
export type CreateArtworkInput = z.infer<typeof createArtworkSchema>;

// Shape returned by GET /api/artworks/by-slug/:slug — includes the paired release.
export const artworkWithReleaseSchema = artworkSchema.extend({
  soundsLike: z
    .object({
      id: z.string(),
      title: z.string(),
      slug: z.string(),
      coverImage: z.string().url(),
      type: z.enum(['SINGLE', 'EP', 'ALBUM', 'MIXTAPE', 'FEATURE', 'APPEARANCE']),
      releaseDate: z.string().datetime(),
    })
    .nullable(),
});
export type ArtworkWithRelease = z.infer<typeof artworkWithReleaseSchema>;

export const updateArtworkSchema = createArtworkSchema.partial();
export type UpdateArtworkInput = z.infer<typeof updateArtworkSchema>;

export const artworkListQuerySchema = paginationSchema.extend({
  collectionId: z.string().optional(),
  collection: z.string().optional(),   // NEW — slug filter (client-facing)
  available: z.coerce.boolean().optional(),
  search: z.string().optional(),
});

export type ArtworkListQuery = z.infer<typeof artworkListQuerySchema>;