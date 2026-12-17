import { useQuery } from '@tanstack/react-query';
import {
  productListResponseSchema,
  productWithVariantsSchema,
  type ProductListQuery,
  type ProductListResponse,
  type ProductWithVariants,
} from '@duhartist/shared';
import { api } from '@/lib/api';

const PRODUCTS_KEY = ['products'] as const;

export function useProducts(query: Partial<ProductListQuery> = {}) {
  const params = {
    page: query.page ?? 1,
    limit: query.limit ?? 50,
    ...(query.category ? { category: query.category } : {}),
    ...(query.featured ? { featured: true } : {}),
    ...(query.search ? { search: query.search } : {}),
    ...(query.active !== undefined ? { active: query.active } : {}),
  };

  return useQuery<ProductListResponse>({
    queryKey: [...PRODUCTS_KEY, params],
    queryFn: async () => {
      const res = await api.get('/products', { params });
      return productListResponseSchema.parse(res.data);
    },
  });
}

export function useProduct(slug: string | undefined) {
  return useQuery<{ product: ProductWithVariants & { relatedTo?: { id: string; name: string; slug: string; basePrice: number; images: string[] }[] } }>({
    queryKey: [...PRODUCTS_KEY, 'by-slug', slug],
    enabled: !!slug,
    queryFn: async () => {
      const res = await api.get(`/products/by-slug/${slug}`);
      const parsed = productWithVariantsSchema.safeParse(res.data?.product);
      if (!parsed.success) {
        throw new Error('Invalid product response shape');
      }
      return { product: { ...parsed.data, relatedTo: res.data.product.relatedTo } };
    },
  });
}