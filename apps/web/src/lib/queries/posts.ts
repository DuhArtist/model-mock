import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import {
  postListResponseSchema,
  postSchema,
  createPostSchema,
  updatePostSchema,
  type Post,
  type PublicPost,
  type CreatePostInput,
  type UpdatePostInput,
  type PostListQuery,
} from '@duhartist/shared';
import { api } from '../api';
import { fanApi } from '../fan-api';
import { useFanAuthStore } from '@/stores/fan-auth.store';

const postResponseSchema = z.object({ post: postSchema });

export const postKeys = {
  all: ['posts'] as const,
  list: (query: PostListQuery) => ['posts', 'list', query] as const,
};

// ── Reads ──────────────────────────────────────────────────
// The feed uses fanApi when a fan token exists (so the server can gate
// by the viewer's subscription), and falls back to api (anonymous) —
// both hit the same /api/posts endpoint; fanApi just attaches the fan JWT.
export function usePosts(query: PostListQuery = { page: 1, limit: 20 }) {
  const fanToken = useFanAuthStore((s) => s.token);
  return useQuery({
    queryKey: [...postKeys.list(query), { authed: !!fanToken }] as const,
    queryFn: async () => {
      const client = fanToken ? fanApi : api;
      const res = await client.get('/posts', { params: query });
      return postListResponseSchema.parse(res.data);
    },
  });
}

// ── Writes (admin) ─────────────────────────────────────────
export function useCreatePost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreatePostInput) => {
      const payload = createPostSchema.parse(input);
      const res = await api.post('/posts', payload);
      return postResponseSchema.parse(res.data).post;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: postKeys.all });
    },
  });
}

export function useAdminPost(id: string | undefined) {
  return useQuery({
    queryKey: ['posts', 'admin', id] as const,
    queryFn: async () => {
      if (!id) throw new Error('No post id');
      const res = await api.get(`/posts/${id}`);
      return postResponseSchema.parse(res.data).post;
    },
    enabled: !!id,
  });
}

export function useUpdatePost(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: UpdatePostInput) => {
      const payload = updatePostSchema.parse(input);
      const res = await api.patch(`/posts/${id}`, payload);
      return postResponseSchema.parse(res.data).post;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: postKeys.all });
    },
  });
}

export function useDeletePost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/posts/${id}`);
      return id;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: postKeys.all });
    },
  });
}

export type { Post, PublicPost, CreatePostInput, UpdatePostInput, PostListQuery };