import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createContactMessageSchema,
  contactListResponseSchema,
  contactMessageResponseSchema,
  contactUpdateSchema,
  type CreateContactMessageInput,
  type ContactListQuery,
  type ContactListResponse,
  type ContactMessage,
  type ContactUpdate,
} from '@duhartist/shared';
import { api } from '@/lib/api';

const CONTACT_KEY = ['contact'] as const;

export function useSubmitContactMessage() {
  return useMutation<{ id: string; createdAt: string }, Error, CreateContactMessageInput>({
    mutationFn: async (input) => {
      const payload = createContactMessageSchema.parse(input);
      const res = await api.post('/contact', payload);
      return res.data.message;
    },
  });
}

export function useContactMessages(query: Partial<ContactListQuery> = {}) {
  const params = {
    read: query.read ?? 'all',
    page: query.page ?? 1,
    limit: query.limit ?? 20,
    ...(query.search ? { search: query.search } : {}),
  };

  return useQuery<ContactListResponse>({
    queryKey: [...CONTACT_KEY, 'list', params],
    queryFn: async () => {
      const res = await api.get('/contact', { params });
      return contactListResponseSchema.parse(res.data);
    },
  });
}

export function useUpdateContactMessage(id: string) {
  const qc = useQueryClient();
  return useMutation<ContactMessage, Error, ContactUpdate>({
    mutationFn: async (input) => {
      const payload = contactUpdateSchema.parse(input);
      const res = await api.patch(`/contact/${id}`, payload);
      return contactMessageResponseSchema.parse(res.data).message;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: CONTACT_KEY }),
  });
}

export function useDeleteContactMessage() {
  const qc = useQueryClient();
  return useMutation<void, Error, string>({
    mutationFn: async (id) => {
      await api.delete(`/contact/${id}`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: CONTACT_KEY }),
  });
}
