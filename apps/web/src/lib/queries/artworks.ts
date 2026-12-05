import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import {
  artworkSchema,
  createArtworkSchema,
  updateArtworkSchema,
  paginatedMetaSchema,
  reorderSchema,
  type Artwork,
  type ArtworkListQuery,
  type CreateArtworkInput,
  type UpdateArtworkInput,
} from '@duhartist/shared';
import { api } from '../api';
import { artworkWithRelationsSchema, type ArtworkWithRelations } from '@duhartist/shared';


// Response shapes — server returns { artwork } or { items, meta }
const artworkResponseSchema = z.object({ artwork: artworkSchema });
const artworkWithRelationsResponseSchema = z.object({ artwork: artworkWithRelationsSchema });
const artworkListResponseSchema = z.object({
  items: z.array(artworkSchema),
  meta: paginatedMetaSchema,
});

export type ArtworkListResponse = z.infer<typeof artworkListResponseSchema>;

// ─── Query keys ────────────────────────────────────────────
// Centralized so invalidation is consistent across mutations.
export const artworkKeys = {
  all: ['artworks'] as const,
  list: (query: ArtworkListQuery) => ['artworks', 'list', query] as const,
  detail: (id: string) => ['artworks', 'detail', id] as const,
};

export const artworkKeysBySlug = {
  detail: (slug: string) => ['artworks', 'by-slug', slug] as const,
};


// ─── Reads ─────────────────────────────────────────────────
export function useArtworks(query: ArtworkListQuery = { page: 1, limit: 20 }) {
  return useQuery({
    queryKey: artworkKeys.list(query),
    queryFn: async () => {
      const res = await api.get('/artworks', { params: query });
      return artworkListResponseSchema.parse(res.data);
    },
  });
}

export function useArtwork(id: string | undefined) {
  return useQuery({
    queryKey: id ? artworkKeys.detail(id) : ['artworks', 'detail', 'none'],
    queryFn: async () => {
      if (!id) throw new Error('No artwork id');
      const res = await api.get(`/artworks/${id}`);
      return artworkResponseSchema.parse(res.data).artwork;
    },
    enabled: !!id,
  });
}

export function useArtworkBySlug(slug: string | undefined) {
  return useQuery({
    queryKey: slug ? artworkKeysBySlug.detail(slug) : ['artworks', 'by-slug', 'none'],
    queryFn: async () => {
      if (!slug) throw new Error('No artwork slug');
      const res = await api.get(`/artworks/by-slug/${slug}`);
      console.log('[useArtworkBySlug] raw response:', res.data);
      return artworkWithRelationsResponseSchema.parse(res.data).artwork;
    },
    enabled: !!slug,
  });
}

// ─── Writes ────────────────────────────────────────────────
export function useCreateArtwork() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateArtworkInput) => {
      // Validate client-side before sending — surfaces form errors early.
      const payload = createArtworkSchema.parse(input);
      const res = await api.post('/artworks', payload);
      return artworkResponseSchema.parse(res.data).artwork;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: artworkKeys.all });
    },
  });
}

export function useUpdateArtwork(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: UpdateArtworkInput) => {
      const payload = updateArtworkSchema.parse(input);
      const res = await api.patch(`/artworks/${id}`, payload);
      return artworkResponseSchema.parse(res.data).artwork;
    },
    onSuccess: (artwork) => {
      qc.setQueryData(artworkKeys.detail(id), artwork);
      qc.invalidateQueries({ queryKey: artworkKeys.all });
    },
  });
}

export function useDeleteArtwork() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/artworks/${id}`);
      return id;
    },
    onSuccess: (id) => {
      qc.removeQueries({ queryKey: artworkKeys.detail(id) });
      qc.invalidateQueries({ queryKey: artworkKeys.all });
    },
  });
}

export function useReorderArtworks() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (ids: string[]) => {
      const payload = reorderSchema.parse({ ids });
      await api.post('/artworks/reorder', payload);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: artworkKeys.all });
    },
  });
}

// Re-export types for convenience in components
export type { Artwork, CreateArtworkInput, UpdateArtworkInput };