import { z } from 'zod';

export const collectionSchema = z.object({
  id: z.string(),
  title: z.string(),
  slug: z.string(),
  description: z.string().nullable(),
  coverImage: z.string().url().nullable(),
  sortOrder: z.number().int(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type Collection = z.infer<typeof collectionSchema>;

export const createCollectionSchema = collectionSchema
  .omit({ id: true, createdAt: true, updatedAt: true })
  .extend({
    slug: z
      .string()
      .min(1)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be kebab-case'),
    description: z.string().nullable().optional(),
    coverImage: z.string().url().nullable().optional(),
    sortOrder: z.number().int().optional(),
  });
export type CreateCollectionInput = z.infer<typeof createCollectionSchema>;

export const updateCollectionSchema = createCollectionSchema.partial();
export type UpdateCollectionInput = z.infer<typeof updateCollectionSchema>;