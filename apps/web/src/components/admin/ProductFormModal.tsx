import axios from 'axios';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import {
  productCategorySchema,
  productCreateSchema,
  type ProductWithVariants,
  type ProductVariant,
} from '@duhartist/shared';
import { useCreateProduct, useUpdateProduct } from '@/lib/queries/products-admin';
import { useUploadFile } from '@/lib/queries/uploads';
import { api } from '@/lib/api';
import { VariantSubForm, type VariantDraft } from './VariantSubForm';
import { z } from 'zod';

const inputClass =
  'flex h-10 w-full rounded-md border border-border bg-background px-3 py-2 type-body ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50';
const textareaClass =
  'flex min-h-[80px] w-full rounded-md border border-border bg-background px-3 py-2 type-body focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50';

// Schema's input type (all fields optional after .default()) is what RHF manages.
// The output type (defaults applied) is what goes to the API.
const productScalarSchema = productCreateSchema.omit({ variants: true });
type ProductFormValues = z.input<typeof productScalarSchema>;

type Props = {
  product: ProductWithVariants | null;
  onClose: () => void;
};

function errorMessage(err: unknown, fallback: string): string {
  if (axios.isAxiosError(err) && err.response?.data?.error) {
    return err.response.data.error;
  }
  if (err instanceof Error) return err.message;
  return fallback;
}

function variantToDraft(v: ProductVariant): VariantDraft {
  return {
    key: v.id,
    id: v.id,
    sku: v.sku,
    size: v.size,
    color: v.color,
    priceDollars: v.price === null ? '' : (v.price / 100).toFixed(2),
    inventory: v.inventory,
    active: v.active,
    _dirty: false,
  };
}

function formDefaults(p: ProductWithVariants | null): ProductFormValues {
  if (!p) {
    return {
      name: '',
      slug: '',
      description: null,
      category: 'APPAREL',
      basePrice: 0,
      images: [],
      active: true,
      sortOrder: 0,
    };
  }
  return {
    name: p.name,
    slug: p.slug,
    description: p.description,
    category: p.category,
    basePrice: p.basePrice,
    images: p.images,
    active: p.active,
    sortOrder: p.sortOrder,
  };
}

export function ProductFormModal({ product, onClose }: Props) {
  const isEdit = !!product;
  const create = useCreateProduct();
  const update = useUpdateProduct(product?.id ?? '');
  const upload = useUploadFile();

  const [variantDrafts, setVariantDrafts] = useState<VariantDraft[]>([]);
  const [originalVariants, setOriginalVariants] = useState<VariantDraft[]>([]);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productScalarSchema),
    defaultValues: formDefaults(product),
  });

  useEffect(() => {
    const drafts = (product?.variants ?? []).map(variantToDraft);
    setVariantDrafts(drafts);
    setOriginalVariants(drafts);
    form.reset(formDefaults(product));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product?.id]);

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const currentImages = form.getValues('images') ?? [];
      const urls: string[] = [];
      for (const file of Array.from(files)) {
        const { url } = await upload.mutateAsync({ file, kind: 'image' });
        urls.push(url);
      }
      form.setValue('images', [...currentImages, ...urls], { shouldValidate: true });
      toast.success(`${urls.length} image${urls.length === 1 ? '' : 's'} uploaded`);
    } catch (err) {
      toast.error(errorMessage(err, 'Image upload failed'));
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  function removeImage(url: string) {
    const current = form.getValues('images') ?? [];
    form.setValue(
      'images',
      current.filter((i: string) => i !== url),
      { shouldValidate: true },
    );
  }

  function addVariant() {
    setVariantDrafts([
      ...variantDrafts,
      {
        key: `new:${Date.now()}:${Math.random()}`,
        id: null,
        sku: '',
        size: null,
        color: null,
        priceDollars: '',
        inventory: 0,
        active: true,
        _dirty: true,
      },
    ]);
  }

  function updateVariantDraft(index: number, updated: VariantDraft) {
    const next = [...variantDrafts];
    next[index] = updated;
    setVariantDrafts(next);
  }

  function removeVariantDraft(index: number) {
    setVariantDrafts(variantDrafts.filter((_, i) => i !== index));
  }

  const onSubmit = form.handleSubmit(async (values) => {
    const skus = variantDrafts.map((v) => v.sku.trim()).filter(Boolean);
    if (new Set(skus).size !== skus.length) {
      toast.error('Duplicate SKUs — fix before saving');
      return;
    }
    if (variantDrafts.some((v) => !v.sku.trim())) {
      toast.error('Every variant needs an SKU');
      return;
    }

    setSaving(true);
    try {
      // Parse through the schema once — `parsed` has defaults applied, matching
      // the mutation's expected ProductCreate shape (minus variants).
      const parsed = productScalarSchema.parse(values);

      const variantPayloads = variantDrafts.map((v) => ({
        sku: v.sku.trim(),
        size: v.size,
        color: v.color,
        price:
          v.priceDollars === ''
            ? null
            : Math.round(Number(v.priceDollars) * 100),
        inventory: v.inventory,
        active: v.active,
      }));

      if (!isEdit) {
        const created = await create.mutateAsync({
          ...parsed,
          variants: variantPayloads,
        });
        toast.success(`Product created (${created.variants.length} variants)`);
        onClose();
        return;
      }

      const productId = product!.id;

      // 1. Update product scalars
      await update.mutateAsync(parsed);

      // 2. Diff variants via raw API calls (Rules of Hooks: mutations cannot
      //    be invoked inside a loop; direct api calls are correct here).
      const currentIds = new Set(
        variantDrafts.filter((v) => v.id).map((v) => v.id!),
      );

      for (const original of originalVariants) {
        if (original.id && !currentIds.has(original.id)) {
          await api.delete(`/products/${productId}/variants/${original.id}`);
        }
      }

      for (let i = 0; i < variantDrafts.length; i++) {
        const draft = variantDrafts[i];
        const payload = variantPayloads[i];
        if (!draft || !payload) continue;

        if (!draft.id) {
          await api.post(`/products/${productId}/variants`, payload);
        } else if (draft._dirty) {
          await api.patch(
            `/products/${productId}/variants/${draft.id}`,
            payload,
          );
        }
      }

      toast.success('Product updated');
      onClose();
    } catch (err) {
      toast.error(errorMessage(err, 'Save failed'));
    } finally {
      setSaving(false);
    }
  });

  const images = form.watch('images') ?? [];
  const isBusy = saving || uploading;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-lg border border-border bg-background p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="type-h3 mb-4">
          {isEdit ? 'Edit Product' : 'New Product'}
        </h2>
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="type-caption mb-1 block">Name *</label>
              <input {...form.register('name')} className={inputClass} />
              {form.formState.errors.name && (
                <p className="type-caption mt-1 text-destructive">
                  {form.formState.errors.name.message}
                </p>
              )}
            </div>

            <div>
              <label className="type-caption mb-1 block">Slug *</label>
              <input {...form.register('slug')} className={inputClass} />
              {form.formState.errors.slug && (
                <p className="type-caption mt-1 text-destructive">
                  {form.formState.errors.slug.message}
                </p>
              )}
            </div>

            <div>
              <label className="type-caption mb-1 block">Category *</label>
              <select {...form.register('category')} className={inputClass}>
                {productCategorySchema.options.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-span-2">
              <label className="type-caption mb-1 block">Description</label>
              <textarea
                {...form.register('description')}
                className={textareaClass}
                rows={3}
              />
            </div>

            <div>
              <label className="type-caption mb-1 block">Base Price (USD) *</label>
              <input
                type="number"
                step="0.01"
                min={0}
                {...form.register('basePrice', {
                  setValueAs: (v) => (v === '' ? 0 : Math.round(Number(v) * 100)),
                })}
                defaultValue={product ? (product.basePrice / 100).toFixed(2) : ''}
                className={inputClass}
              />
              {form.formState.errors.basePrice && (
                <p className="type-caption mt-1 text-destructive">
                  {form.formState.errors.basePrice.message}
                </p>
              )}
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

            <div className="col-span-2 flex items-center gap-2">
              <input
                type="checkbox"
                id="active"
                {...form.register('active')}
                className="h-4 w-4"
              />
              <label htmlFor="active" className="type-caption">
                Active (visible on shop)
              </label>
            </div>

            <div className="col-span-2">
              <label className="type-caption mb-1 block">Images</label>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleImageUpload}
                disabled={uploading}
                className="block w-full type-body"
              />
              {uploading && (
                <p className="type-body mt-1 text-muted-foreground">Uploading…</p>
              )}
              {images.length > 0 && (
                <div className="mt-3 grid grid-cols-4 gap-2">
                  {images.map((url: string) => (
                    <div key={url} className="group relative">
                      <img
                        src={url}
                        alt=""
                        className="h-24 w-full rounded border border-border object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => removeImage(url)}
                        className="absolute right-1 top-1 rounded bg-black/70 px-1.5 py-0.5 type-caption text-white opacity-0 group-hover:opacity-100"
                        aria-label="Remove image"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="border-t border-border pt-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="type-caption">
                Variants ({variantDrafts.length})
              </h3>
              <button
                type="button"
                onClick={addVariant}
                className="rounded border border-border px-3 py-1 type-caption hover:bg-muted"
              >
                + Add Variant
              </button>
            </div>

            {variantDrafts.length === 0 && (
              <p className="type-body text-muted-foreground">
                No variants yet. A product with no variants can't be added to cart.
              </p>
            )}

            <div className="space-y-2">
              {variantDrafts.map((v, i) => (
                <VariantSubForm
                  key={v.key}
                  variant={v}
                  index={i}
                  onChange={(updated) => updateVariantDraft(i, updated)}
                  onRemove={() => removeVariantDraft(i)}
                />
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isBusy}
              className="rounded-md border border-border px-4 py-2 type-body hover:bg-muted disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isBusy}
              className="rounded-md bg-primary px-4 py-2 type-body font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              {saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Create Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}