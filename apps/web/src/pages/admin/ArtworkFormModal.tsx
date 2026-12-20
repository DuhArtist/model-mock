import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { useHueBars } from '@/lib/queries/hue-bars';
import { HueBar } from '@/components/layout/HueBar';
import {
  createArtworkSchema,
  type CreateArtworkInput,
  type Artwork,
} from '@duhartist/shared';
import axios from 'axios';
import {
  useCreateArtwork,
  useUpdateArtwork,
  useArtworkBySlug,
} from '@/lib/queries/artworks';
import { useCollections } from '@/lib/queries/collections';
import { RichTextEditor } from '@/components/ui/RichTextEditor';
import { UploadButton } from '@/components/admin/UploadButton';
import { TrackPicker } from '@/components/admin/TrackPicker';
import { ConnectedProductsPicker } from '@/components/admin/ConnectedProductsPicker';
import { RelatedArtworksPicker } from '@/components/admin/RelatedArtworksPicker';
import { ProductImagesEditor } from '@/components/admin/ProductImagesEditor';

const inputClass =
  'flex h-10 w-full rounded-md border border-border bg-background px-3 py-2 type-body ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50';

type Props = {
  artwork: Artwork | null;
  onClose: () => void;
};

const CREATE_DEFAULTS: Partial<CreateArtworkInput> = {
  title: '',
  slug: '',
  description: null,
  imageUrl: '',
  imageUrls: [],
  cloudinaryPublicId: null,
  dimensions: '11 x 17in',
  medium: 'Sketch & Charcoal w/ Digital Color',
  year: null,
  available: false,
  price: 21.47,
  sortOrder: undefined,
  collectionId: null,
  audioCompanionId: null,
  soundsLikeId: null,
  muse: null,
  wordSpoken: null,
  hueBarUrl: null,
  connectedProductIds: [],
  relatedArtworkIds: [],
};

function artworkToForm(a: Artwork | null): Partial<CreateArtworkInput> {
  if (!a) return CREATE_DEFAULTS;
  // imageUrls array — fall back to [imageUrl] if imageUrls empty
  const urls =
    a.imageUrls && a.imageUrls.length > 0
      ? a.imageUrls
      : a.imageUrl
        ? [a.imageUrl]
        : [];
  return {
    title: a.title,
    slug: a.slug,
    description: a.description,
    imageUrl: a.imageUrl,
    imageUrls: urls,
    cloudinaryPublicId: a.cloudinaryPublicId,
    dimensions: a.dimensions,
    medium: a.medium,
    year: a.year,
    available: a.available,
    price: a.price === null ? null : a.price / 100,
    collectionId: a.collectionId,
    audioCompanionId: a.audioCompanionId,
    soundsLikeId: a.soundsLikeId,
    muse: a.muse,
    wordSpoken: a.wordSpoken,
    hueBarUrl: a.hueBarUrl,
    connectedProductIds:
      (a as { connectedProducts?: { id: string }[] }).connectedProducts?.map(
        (p) => p.id,
      ) ?? [],
    relatedArtworkIds: [],
  };
}

function connectedIdsFrom(a: Artwork | null): string[] {
  return (
    (a as { connectedProducts?: { id: string }[] } | null)?.connectedProducts?.map(
      (p) => p.id,
    ) ?? []
  );
}

function relatedIdsFrom(a: Artwork | null): string[] {
  if (!a) return [];
  const explicit = (a as { relatedArtworkIds?: string[] }).relatedArtworkIds;
  if (explicit && explicit.length > 0) return explicit;
  const related = (a as { relatedArtworks?: { id: string }[] }).relatedArtworks;
  return related?.map((r) => r.id) ?? [];
}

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
  const update = useUpdateArtwork(artwork?.id ?? '');
  const { data: collectionsData } = useCollections();
  const { data: hueBars } = useHueBars();

  const { data: fullArtwork } = useArtworkBySlug(artwork?.slug);
  const source = fullArtwork ?? artwork;

  const [connectedProductIds, setConnectedProductIds] = useState<string[]>(
    () => connectedIdsFrom(artwork),
  );
  const [relatedArtworkIds, setRelatedArtworkIds] = useState<string[]>(
    () => relatedIdsFrom(artwork),
  );

  const form = useForm<CreateArtworkInput>({
    resolver: zodResolver(createArtworkSchema),
    defaultValues: artworkToForm(artwork),
  });

  useEffect(() => {
    const next = fullArtwork ?? artwork;
    form.reset(artworkToForm(next));
    setConnectedProductIds(connectedIdsFrom(next));
    setRelatedArtworkIds(relatedIdsFrom(next));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [artwork?.id, fullArtwork !== undefined]);

  async function handleImageUpload(url: string) {
    const current = form.getValues('imageUrls') ?? [];
    const next = [...current, url];
    form.setValue('imageUrls', next, { shouldValidate: true });
    // First image becomes the primary imageUrl (backwards compat)
    const first = next[0];
    if (first && !form.getValues('imageUrl')) {
      form.setValue('imageUrl', first, { shouldValidate: true });
    }
  }

  const onSubmit = form.handleSubmit(async (values) => {
    const imageUrls = values.imageUrls ?? [];
    const primaryImageUrl = imageUrls[0];
    if (!primaryImageUrl) {
      toast.error('At least one image is required');
      return;
    }

    const payload: CreateArtworkInput = {
      ...values,
      imageUrl: primaryImageUrl,
      imageUrls,
      price:
        values.price === null || values.price === undefined
          ? null
          : Math.round(values.price * 100),
      connectedProductIds,
      relatedArtworkIds,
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
  const description = form.watch('description') ?? '';
  const muse = form.watch('muse') ?? '';
  const wordSpoken = form.watch('wordSpoken') ?? '';
  const imageUrls = form.watch('imageUrls') ?? [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-lg bg-background p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="type-h3 mb-4">
          {isEdit ? 'Edit Artwork' : 'New Artwork'}
        </h2>
        <form onSubmit={onSubmit} className="space-y-5">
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
              <RichTextEditor
                value={description}
                onChange={(v) => form.setValue('description', v, { shouldValidate: true })}
                placeholder="The story behind this piece…"
                minHeight="140px"
              />
            </div>

            <div className="col-span-2">
              <label className="type-caption mb-1 block">Muse</label>
              <RichTextEditor
                value={muse}
                onChange={(v) => form.setValue('muse', v, { shouldValidate: true })}
                placeholder="Who or what inspired this piece…"
                minHeight="80px"
              />
            </div>

            <div className="col-span-2">
              <label className="type-caption mb-1 block">Word Spoken</label>
              <RichTextEditor
                value={wordSpoken}
                onChange={(v) => form.setValue('wordSpoken', v, { shouldValidate: true })}
                placeholder="Poem or short verse…"
                minHeight="120px"
              />
              <p className="type-caption-sm mt-1 text-muted-foreground">
                Line breaks are preserved.
              </p>
            </div>

            <div className="col-span-2">
              <label className="type-caption mb-1 block">Images *</label>
              <ProductImagesEditor
                images={imageUrls}
                onChange={(next) =>
                  form.setValue('imageUrls', next, { shouldValidate: true })
                }
                onUpload={handleImageUpload}
                disabled={isSaving}
              />
              {form.formState.errors.imageUrls && (
                <p className="type-caption mt-1 text-destructive">
                  {form.formState.errors.imageUrls.message}
                </p>
              )}
            </div>

            <div>
              <label className="type-caption mb-1 block">Dimensions</label>
              <input
                {...form.register('dimensions')}
                className={inputClass}
                placeholder="11 x 17in"
              />
            </div>

            <div>
              <label className="type-caption mb-1 block">Medium</label>
              <input
                {...form.register('medium')}
                className={inputClass}
                placeholder="Sketch & Charcoal w/ Digital Color"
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
                placeholder="21.47"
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

            <div className="col-span-2">
              <label className="type-caption mb-1 block">Hue Bar</label>
              <select
                {...form.register('hueBarUrl', {
                  setValueAs: (v) => (v === '' ? null : v),
                })}
                className={inputClass}
              >
                <option value="">Default (default-bar.png)</option>
                {hueBars?.bars.map((filename) => (
                  <option key={filename} value={`/images/hue-bars/${filename}`}>
                    {filename}
                  </option>
                ))}
              </select>
              {form.watch('hueBarUrl') && (
                <div className="mt-2">
                  <HueBar src={form.watch('hueBarUrl')} size="sm" />
                </div>
              )}
            </div>

            <div className="col-span-2">
              <label className="type-caption mb-1 block">Audio Companion</label>
              <TrackPicker
                value={form.watch('audioCompanionId') ?? null}
                onChange={(id) => form.setValue('audioCompanionId', id)}
              />
            </div>

            <div className="col-span-2">
              <label className="type-caption mb-1 block">Connected Products</label>
              <ConnectedProductsPicker
                value={connectedProductIds}
                onChange={setConnectedProductIds}
              />
            </div>

            <div className="col-span-2">
              <label className="type-caption mb-1 block">Related Artworks</label>
              <RelatedArtworksPicker
                value={relatedArtworkIds}
                excludeId={artwork?.id}
                onChange={setRelatedArtworkIds}
              />
            </div>

            <div className="col-span-2 flex items-center gap-2">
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
              disabled={isSaving || imageUrls.length === 0}
              className="rounded-md bg-primary px-4 py-2 type-body font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              {isSaving ? 'Saving…' : isEdit ? 'Save Changes' : 'Create Artwork'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}