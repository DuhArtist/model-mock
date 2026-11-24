import axios from 'axios';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import {
  createArtworkSchema,
  type CreateArtworkInput,
  type Artwork,
} from '@duhartist/shared';
import { useCreateArtwork, useUpdateArtwork } from '@/lib/queries/artworks';
import { useUploadFile } from '@/lib/queries/uploads';
import { useCollections } from '@/lib/queries/collections';

// Reuse the shadcn styling strings without importing the buggy components.
const inputClass =
  'flex h-10 w-full rounded-md border border-border bg-background px-3 py-2 type-body ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50';
const textareaClass =
  'flex min-h-[80px] w-full rounded-md border border-border bg-background px-3 py-2 type-body ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50';

type Props = {
  artwork: Artwork | null; // null = create mode
  onClose: () => void;
};

// Convert the API shape (cents) to the form shape (dollars) for edit mode.
function artworkToForm(a: Artwork | null): Partial<CreateArtworkInput> {
  if (!a) {
    return {
      title: '',
      slug: '',
      description: null,
      imageUrl: '',
      cloudinaryPublicId: null,
      dimensions: null,
      medium: null,
      year: null,
      available: false,
      price: null,
      sortOrder: 0,
      collectionId: null,
      soundsLikeId: null,
    };
  }
  return {
    ...a,
    price: a.price === null ? null : a.price / 100,
  };
}

// Extract the human-readable error message from an axios or generic error.
function errorMessage(err: unknown, fallback: string): string {
  if (axios.isAxiosError(err) && err.response?.data?.error) {
    return err.response.data.error;
  }
  if (err instanceof Error) return err.message;
  return fallback;
}

export function ArtworkFormModal({ artwork, onClose }: Props) {
  const isEdit = !!artwork;
  const create = useCreateArtwork();
  const { data: collectionsData } = useCollections();
  const update = useUpdateArtwork(artwork?.id ?? '');
  const upload = useUploadFile();
  const [uploading, setUploading] = useState(false);

  const form = useForm<CreateArtworkInput>({
    resolver: zodResolver(createArtworkSchema),
    defaultValues: artworkToForm(artwork),
  });

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { url, publicId } = await upload.mutateAsync({ file, kind: 'image' });
      form.setValue('imageUrl', url, { shouldValidate: true });
      form.setValue('cloudinaryPublicId', publicId);
      toast.success('Image uploaded');
    } catch (err) {
      toast.error(errorMessage(err, 'Upload failed'));
    } finally {
      setUploading(false);
    }
  }

  const onSubmit = form.handleSubmit(async (values) => {
    // Convert dollars back to cents for the wire.
    const payload: CreateArtworkInput = {
      ...values,
      price:
        values.price === null || values.price === undefined
          ? null
          : Math.round(values.price * 100),
    };

    try {
      if (isEdit) {
        await update.mutateAsync(payload);
        toast.success('Artwork updated');
      } else {
        await create.mutateAsync(payload);
        toast.success('Artwork created');
      }
      onClose();
    } catch (err) {
      toast.error(errorMessage(err, 'Save failed'));
    }
  });

  const isSaving = create.isPending || update.isPending;
  const currentImageUrl = form.watch('imageUrl');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-lg bg-background p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="type-h3 mb-4">
          {isEdit ? 'Edit Artwork' : 'New Artwork'}
        </h2>
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="type-caption mb-1 block">Title *</label>
              <input {...form.register('title')} className={inputClass} />
              {form.formState.errors.title && (
                <p className="type-caption mt-1 text-destructive">
                  {form.formState.errors.title.message}
                </p>
              )}
            </div>

            <div className="col-span-2">
              <label className="type-caption mb-1 block">Slug *</label>
              <input {...form.register('slug')} className={inputClass} />
              {form.formState.errors.slug && (
                <p className="type-caption mt-1 text-destructive">
                  {form.formState.errors.slug.message}
                </p>
              )}
            </div>

            <div className="col-span-2">
              <label className="type-caption mb-1 block">Description</label>
              <textarea
                {...form.register('description')}
                className={textareaClass}
                rows={3}
              />
            </div>

            <div className="col-span-2">
              <label className="type-caption mb-1 block">Image *</label>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                disabled={uploading}
                className="block w-full text-sm"
              />
              {uploading && <p className="mt-1 text-sm text-muted-foreground">Uploading…</p>}
              {currentImageUrl && (
                <img
                  src={currentImageUrl}
                  alt="Preview"
                  className="mt-2 h-40 w-auto rounded border object-cover"
                />
              )}
              {form.formState.errors.imageUrl && (
                <p className="type-caption mt-1 text-destructive">
                  {form.formState.errors.imageUrl.message}
                </p>
              )}
            </div>

            <div>
              <label className="type-caption mb-1 block">Dimensions</label>
              <input
                {...form.register('dimensions')}
                className={inputClass}
                placeholder="24x36 in"
              />
            </div>

            <div>
              <label className="type-caption mb-1 block">Medium</label>
              <input
                {...form.register('medium')}
                className={inputClass}
                placeholder="Acrylic on canvas"
              />
            </div>

            <div>
              <label className="type-caption mb-1 block">Year</label>
              <input
                type="number"
                {...form.register('year', {
                  setValueAs: (v) => (v === '' ? null : Number(v)),
                })}
                className={inputClass}
              />
            </div>

            <div>
              <label className="type-caption mb-1 block">Price (USD)</label>
              <input
                type="number"
                step="0.01"
                {...form.register('price', {
                  setValueAs: (v) => (v === '' ? null : Number(v)),
                })}
                className={inputClass}
                placeholder="450.00"
              />
            </div>

            <div className="col-span-2">
              <label className="type-caption mb-1 block">Collection</label>
              <select
                {...form.register('collectionId', {
                  setValueAs: (v) => (v === '' ? null : v),
                })}
                className={inputClass}
              >
                <option value="">— None —</option>
                {collectionsData?.collections.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="type-caption mb-1 block">Sort Order</label>
              <input
                type="number"
                {...form.register('sortOrder', {
                  setValueAs: (v) => (v === '' ? 0 : Number(v)),
                })}
                className={inputClass}
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="available"
                {...form.register('available')}
                className="h-4 w-4"
              />
              <label htmlFor="available" className="type-caption">
                Available for sale
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="rounded-md border px-4 py-2 type-body hover:bg-muted disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving || uploading || !currentImageUrl}
              className="rounded-md bg-primary px-4 py-2 type-body font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"            >
              {isSaving ? 'Saving…' : isEdit ? 'Save Changes' : 'Create Artwork'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}