import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  collectionListResponseSchema,
  collectionResponseSchema,
  createCollectionSchema,
  updateCollectionSchema,
  type Collection,
  type CollectionListResponse,
  type CreateCollectionInput,
  type UpdateCollectionInput,
} from '@duhartist/shared';
import { api } from '../api';

export const collectionKeys = {
  all: ['collections'] as const,
  list: () => ['collections', 'list'] as const,
  detail: (id: string) => ['collections', 'detail', id] as const,
};

export function useCollections() {
  return useQuery<CollectionListResponse>({
    queryKey: collectionKeys.list(),
    queryFn: async () => {
      const res = await api.get('/collections');
      return collectionListResponseSchema.parse(res.data);
    },
  });
}

export function useCreateCollection() {
  const qc = useQueryClient();
  return useMutation<Collection, Error, CreateCollectionInput>({
    mutationFn: async (input) => {
      const payload = createCollectionSchema.parse(input);
      const res = await api.post('/collections', payload);
      return collectionResponseSchema.parse(res.data).collection;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: collectionKeys.all }),
  });
}

export function useUpdateCollection(id: string) {
  const qc = useQueryClient();
  return useMutation<Collection, Error, UpdateCollectionInput>({
    mutationFn: async (input) => {
      const payload = updateCollectionSchema.parse(input);
      const res = await api.patch(`/collections/${id}`, payload);
      return collectionResponseSchema.parse(res.data).collection;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: collectionKeys.all }),
  });
}

export function useDeleteCollection() {
  const qc = useQueryClient();
  return useMutation<void, Error, string>({
    mutationFn: async (id) => {
      await api.delete(`/collections/${id}`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: collectionKeys.all }),
  });
}

export type { Collection };