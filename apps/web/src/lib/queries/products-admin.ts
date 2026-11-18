import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  productWithVariantsSchema,
  productCreateSchema,
  productUpdateSchema,
  productVariantSchema,
  productVariantCreateSchema,
  productVariantUpdateSchema,
  type ProductWithVariants,
  type ProductCreate,
  type ProductUpdate,
  type ProductVariantCreate,
  type ProductVariantUpdate,
  type ProductVariant,
} from '@duhartist/shared';
import { api } from '@/lib/api';

const PRODUCTS_KEY = ['products'] as const;

export function useCreateProduct() {
  const qc = useQueryClient();
  return useMutation<ProductWithVariants, Error, ProductCreate>({
    mutationFn: async (input) => {
      productCreateSchema.parse(input);
      const res = await api.post('/products', input);
      return productWithVariantsSchema.parse(res.data.product);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: PRODUCTS_KEY }),
  });
}

export function useUpdateProduct(id: string) {
  const qc = useQueryClient();
  return useMutation<ProductWithVariants, Error, ProductUpdate>({
    mutationFn: async (input) => {
      productUpdateSchema.parse(input);
      const res = await api.patch(`/products/${id}`, input);
      return productWithVariantsSchema.parse(res.data.product);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: PRODUCTS_KEY }),
  });
}

export function useDeleteProduct() {
  const qc = useQueryClient();
  return useMutation<void, Error, string>({
    mutationFn: async (id) => {
      await api.delete(`/products/${id}`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: PRODUCTS_KEY }),
  });
}

// ------------------------------------------------------------
// Variants
// ------------------------------------------------------------

export function useCreateVariant(productId: string) {
  const qc = useQueryClient();
  return useMutation<ProductVariant, Error, ProductVariantCreate>({
    mutationFn: async (input) => {
      productVariantCreateSchema.parse(input);
      const res = await api.post(`/products/${productId}/variants`, input);
      return productVariantSchema.parse(res.data.variant);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: PRODUCTS_KEY }),
  });
}

export function useUpdateVariant(productId: string, variantId: string) {
  const qc = useQueryClient();
  return useMutation<ProductVariant, Error, ProductVariantUpdate>({
    mutationFn: async (input) => {
      productVariantUpdateSchema.parse(input);
      const res = await api.patch(`/products/${productId}/variants/${variantId}`, input);
      return productVariantSchema.parse(res.data.variant);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: PRODUCTS_KEY }),
  });
}

export function useDeleteVariant(productId: string, variantId: string) {
  const qc = useQueryClient();
  return useMutation<void, Error, void>({
    mutationFn: async () => {
      await api.delete(`/products/${productId}/variants/${variantId}`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: PRODUCTS_KEY }),
  });
}