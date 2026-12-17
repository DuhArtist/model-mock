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

/**
 * Downscale an image File in the browser so it fits under Cloudinary's
 * 10 MB free-tier limit and loads fast on the public site.
 *
 * - Non-images and already-small files (< 3 MB) pass through unchanged.
 * - Larger images are drawn to a canvas at max 2400px on the long edge
 *   and re-encoded as JPEG at 0.9 quality. A 12 MB PNG screenshot
 *   typically becomes ~1 MB.
 * - Returns the original File on any failure (e.g. createImageBitmap
 *   unsupported) so the upload still attempts — the server will reject
 *   it with a readable 413 if it's still too big.
 */
async function downscaleImage(file: File, maxDim = 2400): Promise<File> {
  if (!file.type.startsWith('image/')) return file;
  if (file.size < 3 * 1024 * 1024) return file;

  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, w, h);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', 0.9),
    );
    if (!blob) return file;

    return new File([blob], file.name.replace(/\.[^.]+$/, '.jpg'), {
      type: 'image/jpeg',
    });
  } catch {
    // If downscaling fails for any reason, upload the original and let
    // the server's size check produce a clear error.
    return file;
  }
}

export function useUploadFile() {
  return useMutation({
    mutationFn: async ({ file, kind }: { file: File; kind: UploadKind }) => {
      // Shrink large images before upload — Cloudinary caps images at 10 MB.
      const uploadFile = kind === 'image' ? await downscaleImage(file) : file;

      const form = new FormData();
      form.append('kind', kind);
      form.append('file', uploadFile);

      // Don't set Content-Type — browser sets multipart boundary automatically.
      const res = await api.post('/uploads', form);
      return uploadResponseSchema.parse(res.data);
    },
  });
}