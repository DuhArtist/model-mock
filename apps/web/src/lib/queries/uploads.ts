import { useMutation } from '@tanstack/react-query';
import { z } from 'zod';
import { api } from '../api';

const uploadResponseSchema = z.object({
  url: z.string().url(),
  publicId: z.string(),
  resourceType: z.string(),
  kind: z.enum(['image', 'audio']),
});

export type UploadResponse = z.infer<typeof uploadResponseSchema>;

export type UploadKind = 'image' | 'audio';

export function useUploadFile() {
  return useMutation({
    mutationFn: async ({ file, kind }: { file: File; kind: UploadKind }) => {
      const form = new FormData();
      form.append('kind', kind);
      form.append('file', file);

      // Don't set Content-Type — browser sets multipart boundary automatically.
      const res = await api.post('/uploads', form);
      return uploadResponseSchema.parse(res.data);
    },
  });
}