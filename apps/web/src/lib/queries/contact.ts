import { useMutation } from '@tanstack/react-query';
import { z } from 'zod';
import {
  createContactMessageSchema,
  type CreateContactMessageInput,
} from '@duhartist/shared';
import { api } from '../api';

const contactResponseSchema = z.object({
  message: z.object({
    id: z.string(),
    createdAt: z.string().datetime(),
  }),
});

export function useSubmitContactMessage() {
  return useMutation({
    mutationFn: async (input: CreateContactMessageInput) => {
      const payload = createContactMessageSchema.parse(input);
      const res = await api.post('/contact', payload);
      return contactResponseSchema.parse(res.data).message;
    },
  });
}