import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import {
  musicReleaseSchema,
  trackSchema,
  createMusicReleaseSchema,
  createTrackSchema,
  updateMusicReleaseSchema,
  paginatedMetaSchema,
  musicReleaseWithRelationsSchema,
  reorderSchema,
  type MusicRelease,
  type Track,
  type MusicListQuery,
  type CreateMusicReleaseInput,
  type CreateTrackInput,
  type UpdateMusicReleaseInput,
} from '@duhartist/shared';
import { api } from '../api';

// Response shapes
const releaseResponseSchema = z.object({ release: musicReleaseSchema });
const releaseListResponseSchema = z.object({
  items: z.array(
    musicReleaseSchema.omit({ tracks: true }).extend({
      _count: z.object({ tracks: z.number().int() }).optional(),
    }),
  ),
  meta: paginatedMetaSchema,
});
const trackResponseSchema = z.object({ track: trackSchema });
const releaseWithRelationsResponseSchema = z.object({
  release: musicReleaseWithRelationsSchema,
});
const musicReleaseWithRelationsResponseSchema = z.object({
  release: musicReleaseWithRelationsSchema,
});

export type MusicReleaseListResponse = z.infer<typeof releaseListResponseSchema>;

// ─── Query keys ────────────────────────────────────────────
export const musicKeys = {
  all: ['music'] as const,
  list: (query: MusicListQuery) => ['music', 'list', query] as const,
  detail: (id: string) => ['music', 'detail', id] as const,
};

export const musicKeysBySlug = {
  detail: (slug: string) => ['music', 'by-slug', slug] as const,
};

// ─── Releases ──────────────────────────────────────────────
export function useMusicReleases(
  query: MusicListQuery = { page: 1, limit: 20 },
) {
  return useQuery({
    queryKey: musicKeys.list(query),
    queryFn: async () => {
      const res = await api.get('/music-releases', { params: query });
      return releaseListResponseSchema.parse(res.data);
    },
  });
}

export function useMusicRelease(id: string | undefined) {
  return useQuery({
    queryKey: ['music-releases', 'detail', id],
    queryFn: async () => {
      if (!id) throw new Error('No release id');
      const res = await api.get(`/music-releases/${id}`);
      return musicReleaseWithRelationsResponseSchema.parse(res.data).release;
    },
    enabled: !!id,
  });
}

export function useMusicReleaseBySlug(slug: string | undefined) {
  return useQuery({
    queryKey: slug ? musicKeysBySlug.detail(slug) : ['music', 'by-slug', 'none'],
    queryFn: async () => {
      if (!slug) throw new Error('No release slug');
      const res = await api.get(`/music-releases/by-slug/${slug}`);
      return releaseWithRelationsResponseSchema.parse(res.data).release;
    },
    enabled: !!slug,
  });
}

export function useCreateMusicRelease() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateMusicReleaseInput) => {
      const payload = createMusicReleaseSchema.parse(input);
      const res = await api.post('/music-releases', payload);
      return releaseResponseSchema.parse(res.data).release;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: musicKeys.all });
    },
  });
}

export function useUpdateMusicRelease(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: UpdateMusicReleaseInput) => {
      const payload = updateMusicReleaseSchema.parse(input);
      const res = await api.patch(`/music-releases/${id}`, payload);
      return releaseResponseSchema.parse(res.data).release;
    },
    onSuccess: (release) => {
      qc.setQueryData(musicKeys.detail(id), release);
      qc.invalidateQueries({ queryKey: musicKeys.all });
    },
  });
}

export function useDeleteMusicRelease() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/music-releases/${id}`);
      return id;
    },
    onSuccess: (id) => {
      qc.removeQueries({ queryKey: musicKeys.detail(id) });
      qc.invalidateQueries({ queryKey: musicKeys.all });
    },
  });
}

// ─── Tracks ────────────────────────────────────────────────
export function useCreateTrack(releaseId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateTrackInput) => {
      const payload = createTrackSchema.parse(input);
      const res = await api.post(`/music-releases/${releaseId}/tracks`, payload);
      return trackResponseSchema.parse(res.data).track;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: musicKeys.detail(releaseId) });
    },
  });
}

export function useUpdateTrack(releaseId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      trackId,
      input,
    }: {
      trackId: string;
      input: Partial<CreateTrackInput>;
    }) => {
      const payload = createTrackSchema.partial().parse(input);
      const res = await api.patch(
        `/music-releases/${releaseId}/tracks/${trackId}`,
        payload,
      );
      return trackResponseSchema.parse(res.data).track;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: musicKeys.detail(releaseId) });
    },
  });
}

export function useDeleteTrack(releaseId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (trackId: string) => {
      await api.delete(`/music-releases/${releaseId}/tracks/${trackId}`);
      return trackId;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: musicKeys.detail(releaseId) });
    },
  });
}

export function useReorderMusicReleases() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (ids: string[]) => {
      const payload = reorderSchema.parse({ ids });
      await api.post('/music-releases/reorder', payload);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: musicKeys.all });
    },
  });
}

// Re-export types
export type {
  MusicRelease,
  Track,
  CreateMusicReleaseInput,
  CreateTrackInput,
  UpdateMusicReleaseInput,
};