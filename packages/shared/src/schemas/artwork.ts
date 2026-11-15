import { z } from 'zod';
import { paginationSchema } from './common.js';

export const artworkSchema = z.object({
  id: z.string(),
  title: z.string(),
  slug: z.string(),
  description: z.string().nullable(),
  imageUrl: z.string().url(),
  cloudinaryPublicId: z.string().nullable(),
  width: z.number().int().nullable(),
  height: z.number().int().nullable(),
  medium: z.string().nullable(),
  year: z.number().int().nullable(),
  price: z.number().nullable(),
  isForSale: z.boolean(),
  isPublished: z.boolean(),
  collectionId: z.string().nullable(),
  soundsLikeId: z.string().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type Artwork = z.infer<typeof artworkSchema>;

export const createArtworkSchema = artworkSchema
  .omit({ id: true, createdAt: true, updatedAt: true, cloudinaryPublicId: true })
  .extend({
    slug: z
      .string()
      .min(1)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be kebab-case'),
    price: z.number().nonnegative().nullable().optional(),
  });
export type CreateArtworkInput = z.infer<typeof createArtworkSchema>;

export const updateArtworkSchema = createArtworkSchema.partial();
export type UpdateArtworkInput = z.infer<typeof updateArtworkSchema>;

export const artworkListQuerySchema = paginationSchema.extend({
  collectionId: z.string().optional(),
  isPublished: z.coerce.boolean().optional(),
  search: z.string().optional(),
});
export type ArtworkListQuery = z.infer<typeof artworkListQuerySchema>;