import { z } from 'zod';
import { paginationSchema } from './common.js';

// Price is stored as integer cents everywhere (DB, API wire, shared types).
// The frontend converts to dollars only for display.
const priceCentsSchema = z.number().int().nonnegative().nullable();

// TipTap HTML — the server stores whatever TipTap produces; render-side sanitizes.
// We only sanity-check that the string doesn't contain <script> at the boundary.
const htmlStringSchema = z
  .string()
  .refine((v) => !/<script\b/i.test(v), 'HTML must not contain <script> tags');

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
  sortOrder: z.number().int().min(0),

  // Phase Polish additions
  muse: z.string().nullable(),
  wordSpoken: z.string().nullable(),
  hueBarUrl: z.string().nullable(),

  collectionId: z.string().nullable(),
  collection: z
    .object({
      id: z.string(),
      slug: z.string(),
      title: z.string(),
    })
    .nullable()
    .optional(),

  audioCompanionId: z.string().nullable(),

  // Deprecated — kept during migration window so old API responses still parse.
  soundsLikeId: z.string().nullable(),

  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type Artwork = z.infer<typeof artworkSchema>;

export const createArtworkSchema = artworkSchema
  .omit({
    id: true,
    createdAt: true,
    updatedAt: true,
    collection: true,
  })
  .extend({
    slug: z
      .string()
      .min(1)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be kebab-case'),
    description: htmlStringSchema.nullable().optional(),
    cloudinaryPublicId: z.string().nullable().optional(),
    dimensions: z.string().nullable().optional(),
    medium: z.string().nullable().optional(),
    year: z.number().int().nullable().optional(),
    available: z.boolean().optional(),
    price: priceCentsSchema.optional(),
    // Server will compute this; client may pass but it's ignored on create.
    sortOrder: z.number().int().optional(),

    muse: htmlStringSchema.nullable().optional(),
    wordSpoken: z.string().nullable().optional(), // plain text; preserve \n
    hueBarUrl: z.string().nullable().optional(),

    collectionId: z.string().nullable().optional(),
    audioCompanionId: z.string().nullable().optional(),
    soundsLikeId: z.string().nullable().optional(), // deprecated

    connectedProductIds: z.array(z.string()).optional(),
  });
export type CreateArtworkInput = z.infer<typeof createArtworkSchema>;

// Shape returned by GET /api/artworks/by-slug/:slug
export const artworkWithRelationsSchema = artworkSchema.extend({
  audioCompanion: z
    .object({
      id: z.string(),
      title: z.string(),
      audioUrl: z.string().url().nullable(),
      durationSec: z.number().int(),
      release: z.object({
        id: z.string(),
        title: z.string(),
        slug: z.string(),
        coverImage: z.string().url(),
        type: z.enum(['SINGLE', 'EP', 'ALBUM', 'MIXTAPE', 'FEATURE', 'APPEARANCE']),
        releaseDate: z.string().datetime(),
      }),
    })
    .nullable()
    .optional(),
  connectedProducts: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        slug: z.string(),
        category: z.enum(['APPAREL', 'PRINT', 'CANVAS', 'DIGITAL', 'NOVELTY']),
        basePrice: z.number().int(),
        images: z.array(z.string().url()),
        etsyUrl: z.string().nullable().optional(),
        gumroadUrl: z.string().nullable().optional(),
      }),
    )
    .optional(),
  // Deprecated for one release cycle:
  soundsLike: z
    .object({
      id: z.string(),
      title: z.string(),
      slug: z.string(),
      coverImage: z.string().url(),
      type: z.enum(['SINGLE', 'EP', 'ALBUM', 'MIXTAPE', 'FEATURE', 'APPEARANCE']),
      releaseDate: z.string().datetime(),
    })
    .nullable()
    .optional(),
});
export type ArtworkWithRelations = z.infer<typeof artworkWithRelationsSchema>;

export const updateArtworkSchema = createArtworkSchema.partial();
export type UpdateArtworkInput = z.infer<typeof updateArtworkSchema>;

export const artworkListQuerySchema = paginationSchema.extend({
  collectionId: z.string().optional(),
  collection: z.string().optional(),
  available: z.coerce.boolean().optional(),
  search: z.string().optional(),
});
export type ArtworkListQuery = z.infer<typeof artworkListQuerySchema>;