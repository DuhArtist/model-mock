import { useInfiniteQuery } from '@tanstack/react-query';
import { z } from 'zod';
import {
  productWithVariantsSchema,
  type ProductWithVariants,
  type ProductCategory,
} from '@duhartist/shared';
import { api } from '@/lib/api';
import { LIST_PAGE_SIZE } from './pagination';

const responseSchema = z.object({
  products: z.array(productWithVariantsSchema),
  meta: z
    .object({
      page: z.number(),
      limit: z.number(),
      total: z.number(),
      totalPages: z.number(),
    })
    .optional(),
});
type Response = z.infer<typeof responseSchema>;

interface Params {
  category?: ProductCategory;
  featured?: boolean;
  collection?: string;
}

export function useShopInfinite({ category, featured, collection }: Params = {}) {
  return useInfiniteQuery({
    queryKey: ['products', 'infinite', { category, featured, collection }],
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const { data } = await api.get('/products', {
        params: {
          page: pageParam,
          limit: LIST_PAGE_SIZE,
          ...(category ? { category } : {}),
          ...(featured ? { featured: true } : {}),
          ...(collection ? { collection } : {}),
        },
      });
      return responseSchema.parse(data);
    },
    getNextPageParam: (last: Response) => {
      const meta = last.meta;
      if (!meta) return undefined;
      return meta.page < meta.totalPages ? meta.page + 1 : undefined;
    },
  });
}

export type { ProductWithVariants };