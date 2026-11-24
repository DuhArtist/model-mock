import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import {
  createCollectionSchema,
  type CreateCollectionInput,
} from '@duhartist/shared';
import {
  useCollections,
  useCreateCollection,
  useUpdateCollection,
} from '@/lib/queries/collections';

interface Props {
  collection: { id: string; title: string } | null;
  onClose: () => void;
}

const inputClass =
  'flex h-9 w-full rounded-md border border-border bg-transparent px-3 py-1 type-body shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring';

export function CollectionFormModal({ collection, onClose }: Props) {
  const isEdit = !!collection;
  const { data } = useCollections();
  const full = data?.collections.find((c) => c.id === collection?.id);

  const createMutation = useCreateCollection();
  const updateMutation = useUpdateCollection(collection?.id ?? '');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateCollectionInput>({
    resolver: zodResolver(createCollectionSchema),
    defaultValues: {
      title: '',
      slug: '',
      description: null,
      coverImage: null,
      sortOrder: 0,
    },
  });

  useEffect(() => {
    if (full) {
      reset({
        title: full.title,
        slug: full.slug,
        description: full.description ?? null,
        coverImage: full.coverImage ?? null,
        sortOrder: full.sortOrder,
      });
    }
  }, [full, reset]);

  async function onSubmit(input: CreateCollectionInput) {
    try {
      if (isEdit) await updateMutation.mutateAsync(input);
      else await createMutation.mutateAsync(input);
      toast.success(isEdit ? 'Collection updated' : 'Collection created');
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed');
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <form
        onSubmit={handleSubmit(onSubmit)}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg space-y-4 rounded-lg border border-border bg-background p-6 shadow-xl"
      >
        <h2 className="type-h3">{isEdit ? 'Edit collection' : 'New collection'}</h2>

        <div>
          <label className="type-caption mb-1 block">Title</label>
          <input {...register('title')} className={inputClass} aria-invalid={!!errors.title} />
          {errors.title && <p className="type-caption mt-1 text-destructive">{errors.title.message}</p>}
        </div>

        <div>
          <label className="type-caption mb-1 block">Slug</label>
          <input {...register('slug')} className={inputClass} aria-invalid={!!errors.slug} />
          {errors.slug && <p className="type-caption mt-1 text-destructive">{errors.slug.message}</p>}
        </div>

        <div>
          <label className="type-caption mb-1 block">Description</label>
          <textarea {...register('description')} rows={3} className={inputClass} />
        </div>

        <div>
          <label className="type-caption mb-1 block">Sort order</label>
          <input
            type="number"
            {...register('sortOrder', { valueAsNumber: true })}
            className={inputClass}
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="rounded-md border border-border px-4 py-2 type-body hover:bg-muted">
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-md bg-primary px-4 py-2 type-body font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            {isSubmitting ? 'Saving…' : 'Save'}
          </button>
        </div>
      </form>
    </div>
  );
}