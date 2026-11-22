import { useInfiniteQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { artworkSchema, type Artwork } from '@duhartist/shared';
import { api } from '@/lib/api';
import { LIST_PAGE_SIZE } from './pagination';

// Local response schema — mirrors what GET /api/artworks returns.
// Using artworkSchema (shared) for each item, so drift on the artwork shape fails here.
const responseSchema = z.object({
  items: z.array(artworkSchema),
  meta: z.object({
    page: z.number(),
    limit: z.number(),
    total: z.number(),
    totalPages: z.number(),
  }),
});
type Response = z.infer<typeof responseSchema>;

interface Params {
  collectionSlug?: string;
}

export function useArtworksInfinite({ collectionSlug }: Params = {}) {
  return useInfiniteQuery({
    queryKey: ['artworks', 'infinite', { collectionSlug }],
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const { data } = await api.get('/artworks', {
        params: {
          page: pageParam,
          limit: LIST_PAGE_SIZE,
          ...(collectionSlug ? { collection: collectionSlug } : {}),
        },
      });
      return responseSchema.parse(data);
    },
    getNextPageParam: (last: Response) =>
      last.meta.page < last.meta.totalPages ? last.meta.page + 1 : undefined,
  });
}

export type { Artwork };