import axios from 'axios';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { useProduct } from '@/lib/queries/products';
import {
  productCategorySchema,
  computeSalePriceCents,
  type ProductWithVariants,
  type ProductVariant,
  type ProductCategory,
} from '@duhartist/shared';
import { useCreateProduct, useUpdateProduct } from '@/lib/queries/products-admin';
import { useUploadFile } from '@/lib/queries/uploads';
import { api } from '@/lib/api';
import { z } from 'zod';
import { VariantSubForm, type VariantDraft } from './VariantSubForm';
import { RelatedProductsPicker } from './RelatedProductsPicker';
import { ProductImagesEditor } from './ProductImagesEditor';
import { RichTextEditor } from '@/components/ui/RichTextEditor';

const inputClass =
  'flex h-10 w-full rounded-md border border-border bg-background px-3 py-2 type-body ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50';

const USES_VARIANTS: ProductCategory[] = ['APPAREL', 'CANVAS', 'NOVELTY'];

const formSchema = z
  .object({
    name: z.string().min(1, 'Name is required'),
    slug: z
      .string()
      .min(1)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be kebab-case'),
    description: z.string().nullable().optional(),
    category: productCategorySchema,
    basePriceDollars: z
      .string()
      .min(1, 'Price is required')
      .refine((v) => !isNaN(Number(v)) && Number(v) >= 0, 'Price must be >= 0'),
    images: z.array(z.string()),
    active: z.boolean(),
    isFeatured: z.boolean(),
    digitalFiles: z.array(z.string()),
    inventoryCount: z.number().int().nonnegative().nullable().optional(),
    etsyUrl: z.string().url().nullable().optional().or(z.literal('')),
    gumroadUrl: z.string().url().nullable().optional().or(z.literal('')),

    // Sale pricing
    onSale: z.boolean(),
    saleMode: z.enum(['price', 'percent']),
    salePriceDollars: z.string(),
    salePercent: z.string(),
    saleStartAt: z.string(),
    saleEndAt: z.string(),
  })
  .superRefine((v, ctx) => {
    if (!v.onSale) return;
    const baseCents = Math.round(Number(v.basePriceDollars || '0') * 100);

    if (v.saleMode === 'price') {
      const sp = Number(v.salePriceDollars);
      if (!v.salePriceDollars || isNaN(sp) || sp <= 0) {
        ctx.addIssue({
          code: 'custom',
          message: 'Sale price is required and must be > 0',
          path: ['salePriceDollars'],
        });
      } else if (Math.round(sp * 100) >= baseCents) {
        ctx.addIssue({
          code: 'custom',
          message: 'Sale price must be less than base price',
          path: ['salePriceDollars'],
        });
      }
    } else {
      const p = Number(v.salePercent);
      if (!v.salePercent || isNaN(p) || p < 1 || p > 99) {
        ctx.addIssue({
          code: 'custom',
          message: 'Percent must be 1–99',
          path: ['salePercent'],
        });
      }
    }

    if (!v.saleStartAt) {
      ctx.addIssue({ code: 'custom', message: 'Start date required', path: ['saleStartAt'] });
    }
    if (!v.saleEndAt) {
      ctx.addIssue({ code: 'custom', message: 'End date required', path: ['saleEndAt'] });
    }
    if (v.saleStartAt && v.saleEndAt && new Date(v.saleEndAt) <= new Date(v.saleStartAt)) {
      ctx.addIssue({
        code: 'custom',
        message: 'End must be after start',
        path: ['saleEndAt'],
      });
    }
  });

type FormValues = z.infer<typeof formSchema>;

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

/** Convert an ISO datetime to YYYY-MM-DD for <input type="date">. */
function isoToDateInput(iso: string | null): string {
  if (!iso) return '';
  return iso.slice(0, 10);
}

/** Convert a YYYY-MM-DD date input to ISO datetime (start of day UTC). */
function dateInputToIso(d: string): string | null {
  if (!d) return null;
  // Treat as midnight UTC so the sale is active all day.
  return new Date(`${d}T00:00:00.000Z`).toISOString();
}

/** For sale end date — end of day (23:59:59) so the sale covers the whole end date. */
function dateInputToIsoEnd(d: string): string | null {
  if (!d) return null;
  return new Date(`${d}T23:59:59.999Z`).toISOString();
}

function formDefaults(p: ProductWithVariants | null): FormValues {
  if (!p) {
    return {
      name: '',
      slug: '',
      description: null,
      category: 'APPAREL',
      basePriceDollars: '',
      images: [],
      active: true,
      isFeatured: false,
      digitalFiles: [],
      inventoryCount: null,
      etsyUrl: '',
      gumroadUrl: '',
      onSale: false,
      saleMode: 'price',
      salePriceDollars: '',
      salePercent: '',
      saleStartAt: '',
      saleEndAt: '',
    };
  }
  const hasSale = p.salePriceCents != null || p.salePercent != null;
  const saleMode: 'price' | 'percent' = p.salePriceCents != null ? 'price' : 'percent';
  return {
    name: p.name,
    slug: p.slug,
    description: p.description,
    category: p.category,
    basePriceDollars: (p.basePrice / 100).toFixed(2),
    images: p.images,
    active: p.active,
    isFeatured: p.isFeatured ?? false,
    digitalFiles: p.digitalFiles ?? [],
    inventoryCount: p.inventoryCount ?? null,
    etsyUrl: p.etsyUrl ?? '',
    gumroadUrl: p.gumroadUrl ?? '',
    onSale: hasSale,
    saleMode,
    salePriceDollars:
      p.salePriceCents != null ? (p.salePriceCents / 100).toFixed(2) : '',
    salePercent: p.salePercent != null ? String(p.salePercent) : '',
    saleStartAt: isoToDateInput(p.saleStartAt),
    saleEndAt: isoToDateInput(p.saleEndAt),
  };
}

const DIGITAL_INVENTORY = 999999;
const PRINT_DEFAULT_SKU_SUFFIX = '-default';

async function ensureDefaultVariant(
  productId: string,
  category: ProductCategory,
  inventoryCount: number | null,
  variants: ProductVariant[],
) {
  if (category !== 'PRINT' && category !== 'DIGITAL') return;

  const existingDefault = variants.find((v) =>
    v.sku.endsWith(PRINT_DEFAULT_SKU_SUFFIX),
  );

  const inventory =
    category === 'DIGITAL' ? DIGITAL_INVENTORY : inventoryCount ?? 0;

  if (existingDefault) {
    if (category === 'PRINT' && existingDefault.inventory !== inventory) {
      await api.patch(`/products/${productId}/variants/${existingDefault.id}`, {
        inventory,
      });
    }
    return;
  }

  await api.post(`/products/${productId}/variants`, {
    sku: `${productId}${PRINT_DEFAULT_SKU_SUFFIX}`,
    size: null,
    color: null,
    price: null,
    inventory,
    active: true,
  });
}

export function ProductFormModal({ product, onClose }: Props) {
  const isEdit = !!product;
  const create = useCreateProduct();
  const update = useUpdateProduct(product?.id ?? '');
  const upload = useUploadFile();

  const { data: fullProductData } = useProduct(product?.slug);
  const fullProduct = fullProductData?.product ?? product;

  const [variantDrafts, setVariantDrafts] = useState<VariantDraft[]>([]);
  const [originalVariants, setOriginalVariants] = useState<VariantDraft[]>([]);
  const [relatedProductIds, setRelatedProductIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: formDefaults(product),
  });

  const category = form.watch('category');
  const usesVariants = USES_VARIANTS.includes(category);
  const onSale = form.watch('onSale');
  const saleMode = form.watch('saleMode');
  const basePriceDollars = form.watch('basePriceDollars');
  const salePriceDollars = form.watch('salePriceDollars');
  const salePercent = form.watch('salePercent');

  // Sale price preview
  const salePreview = useMemo(() => {
    const baseCents = Math.round(Number(basePriceDollars || '0') * 100);
    if (!onSale || baseCents <= 0) return null;
    let saleCents: number | null = null;
    if (saleMode === 'price') {
      const sp = Number(salePriceDollars);
      if (sp > 0 && Math.round(sp * 100) < baseCents) {
        saleCents = Math.round(sp * 100);
      }
    } else {
      const p = Number(salePercent);
      if (p >= 1 && p <= 99) {
        saleCents = Math.round(baseCents * (1 - p / 100));
      }
    }
    if (saleCents == null) return null;
    const pctOff = Math.round(((baseCents - saleCents) / baseCents) * 100);
    return { baseCents, saleCents, pctOff };
  }, [onSale, saleMode, basePriceDollars, salePriceDollars, salePercent]);

  useEffect(() => {
    const source = fullProduct ?? product;
    const drafts = (source?.variants ?? []).map(variantToDraft);
    setVariantDrafts(drafts);
    setOriginalVariants(drafts);
    setRelatedProductIds(
      (source as { relatedTo?: { id: string }[] } | null)?.relatedTo?.map(
        (r) => r.id,
      ) ?? [],
    );
    form.reset(formDefaults(source));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product?.id, fullProductData !== undefined]);

  async function handleImageUpload(url: string) {
    const current = form.getValues('images') ?? [];
    form.setValue('images', [...current, url], { shouldValidate: true });
    toast.success('Image added');
  }

  async function handleDigitalFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    try {
      const current = form.getValues('digitalFiles') ?? [];
      const urls: string[] = [];
      for (const file of Array.from(files)) {
        const { url } = await upload.mutateAsync({ file, kind: 'image' });
        urls.push(url);
      }
      form.setValue('digitalFiles', [...current, ...urls], { shouldValidate: true });
      toast.success(`${urls.length} file${urls.length === 1 ? '' : 's'} uploaded`);
    } catch (err) {
      toast.error(errorMessage(err, 'Upload failed'));
    } finally {
      e.target.value = '';
    }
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
    if (usesVariants) {
      const skus = variantDrafts.map((v) => v.sku.trim()).filter(Boolean);
      if (new Set(skus).size !== skus.length) {
        toast.error('Duplicate SKUs — fix before saving');
        return;
      }
      if (variantDrafts.some((v) => !v.sku.trim())) {
        toast.error('Every variant needs an SKU');
        return;
      }
    }

    setSaving(true);
    try {
      const basePriceCents = Math.round(Number(values.basePriceDollars) * 100);

      // Sale pricing — nulls when off
      let salePriceCents: number | null = null;
      let salePercent: number | null = null;
      let saleStartAt: string | null = null;
      let saleEndAt: string | null = null;
      if (values.onSale) {
        if (values.saleMode === 'price') {
          salePriceCents = Math.round(Number(values.salePriceDollars) * 100);
        } else {
          salePercent = Number(values.salePercent);
        }
        saleStartAt = dateInputToIso(values.saleStartAt);
        saleEndAt = dateInputToIsoEnd(values.saleEndAt);
      }

      const scalarPayload = {
        name: values.name,
        slug: values.slug,
        description: values.description ?? null,
        category: values.category,
        basePrice: basePriceCents,
        images: values.images,
        active: values.active,
        isFeatured: values.isFeatured,
        digitalFiles: values.digitalFiles,
        inventoryCount: values.inventoryCount ?? null,
        etsyUrl: values.etsyUrl || null,
        gumroadUrl: values.gumroadUrl || null,
        relatedProductIds,
        salePriceCents,
        salePercent,
        saleStartAt,
        saleEndAt,
      };

      const variantPayloads = usesVariants
        ? variantDrafts.map((v) => ({
            sku: v.sku.trim(),
            size: v.size,
            color: v.color,
            price: v.priceDollars === '' ? null : Math.round(Number(v.priceDollars) * 100),
            inventory: v.inventory,
            active: v.active,
          }))
        : [];

      if (!isEdit) {
        const created = await create.mutateAsync({
          ...scalarPayload,
          variants: variantPayloads,
        });
        await ensureDefaultVariant(
          created.id,
          created.category,
          created.inventoryCount ?? null,
          created.variants ?? [],
        );
        toast.success(`Product created`);
        onClose();
        return;
      }

      const productId = product!.id;

      const updated = await update.mutateAsync(scalarPayload);

      if (usesVariants) {
        const currentIds = new Set(variantDrafts.filter((v) => v.id).map((v) => v.id!));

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
            await api.patch(`/products/${productId}/variants/${draft.id}`, payload);
          }
        }
      } else {
        await ensureDefaultVariant(
          productId,
          updated.category,
          updated.inventoryCount ?? null,
          updated.variants ?? [],
        );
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
  const digitalFiles = form.watch('digitalFiles') ?? [];
  const description = form.watch('description') ?? '';
  const isBusy = saving;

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
              <RichTextEditor
                value={description}
                onChange={(v) => form.setValue('description', v, { shouldValidate: true })}
                placeholder="Product description…"
                minHeight="100px"
              />
            </div>

            <div>
              <label className="type-caption mb-1 block">Base Price (USD) *</label>
              <input
                type="text"
                inputMode="decimal"
                {...form.register('basePriceDollars')}
                className={inputClass}
                placeholder="0.00"
              />
              {form.formState.errors.basePriceDollars && (
                <p className="type-caption mt-1 text-destructive">
                  {form.formState.errors.basePriceDollars.message}
                </p>
              )}
            </div>

            {category === 'PRINT' && (
              <div>
                <label className="type-caption mb-1 block">Inventory Count</label>
                <input
                  type="number"
                  min={0}
                  {...form.register('inventoryCount', {
                    setValueAs: (v) => (v === '' ? null : Number(v)),
                  })}
                  className={inputClass}
                />
              </div>
            )}

            {/* ─── Sale pricing ─────────────────────────────── */}
            <div className="col-span-2 rounded-md border border-border bg-muted/30 p-4">
              <label className="flex items-center gap-2 type-caption mb-3">
                <input
                  type="checkbox"
                  {...form.register('onSale')}
                  className="h-4 w-4"
                />
                On sale
              </label>

              {onSale && (
                <div className="space-y-3">
                  <div className="flex gap-2">
                    <label className="flex items-center gap-2 type-caption">
                      <input
                        type="radio"
                        value="price"
                        {...form.register('saleMode')}
                        className="h-4 w-4"
                      />
                      Fixed sale price
                    </label>
                    <label className="flex items-center gap-2 type-caption">
                      <input
                        type="radio"
                        value="percent"
                        {...form.register('saleMode')}
                        className="h-4 w-4"
                      />
                      Percentage off
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    {saleMode === 'price' ? (
                      <div>
                        <label className="type-caption-sm mb-1 block">
                          Sale price (USD)
                        </label>
                        <input
                          type="text"
                          inputMode="decimal"
                          {...form.register('salePriceDollars')}
                          className={inputClass}
                          placeholder="0.00"
                        />
                        {form.formState.errors.salePriceDollars && (
                          <p className="type-caption-sm mt-1 text-destructive">
                            {form.formState.errors.salePriceDollars.message}
                          </p>
                        )}
                      </div>
                    ) : (
                      <div>
                        <label className="type-caption-sm mb-1 block">
                          Percent off (1–99)
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={99}
                          {...form.register('salePercent')}
                          className={inputClass}
                          placeholder="20"
                        />
                        {form.formState.errors.salePercent && (
                          <p className="type-caption-sm mt-1 text-destructive">
                            {form.formState.errors.salePercent.message}
                          </p>
                        )}
                      </div>
                    )}

                    <div className="col-span-2 grid grid-cols-2 gap-3">
                      <div>
                        <label className="type-caption-sm mb-1 block">Starts</label>
                        <input
                          type="date"
                          {...form.register('saleStartAt')}
                          className={inputClass}
                        />
                        {form.formState.errors.saleStartAt && (
                          <p className="type-caption-sm mt-1 text-destructive">
                            {form.formState.errors.saleStartAt.message}
                          </p>
                        )}
                      </div>
                      <div>
                        <label className="type-caption-sm mb-1 block">Ends</label>
                        <input
                          type="date"
                          {...form.register('saleEndAt')}
                          className={inputClass}
                        />
                        {form.formState.errors.saleEndAt && (
                          <p className="type-caption-sm mt-1 text-destructive">
                            {form.formState.errors.saleEndAt.message}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {salePreview && (
                    <p className="type-caption-sm text-muted-foreground">
                      Preview:{' '}
                      <span className="line-through">
                        ${(salePreview.baseCents / 100).toFixed(2)}
                      </span>{' '}
                      → <strong>${(salePreview.saleCents / 100).toFixed(2)}</strong>{' '}
                      ({salePreview.pctOff}% off)
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="col-span-2 flex flex-wrap gap-4">
              <label className="flex items-center gap-2 type-caption">
                <input type="checkbox" {...form.register('active')} className="h-4 w-4" />
                Active (visible on shop)
              </label>
              <label className="flex items-center gap-2 type-caption">
                <input
                  type="checkbox"
                  {...form.register('isFeatured')}
                  className="h-4 w-4"
                />
                Featured (shown in default Shop filter)
              </label>
            </div>

            <div className="col-span-2">
              <label className="type-caption mb-1 block">Images</label>
              <ProductImagesEditor
                images={images}
                onChange={(next) => form.setValue('images', next, { shouldValidate: true })}
                onUpload={handleImageUpload}
                disabled={isBusy}
              />
            </div>

            {category === 'DIGITAL' && (
              <div className="col-span-2 rounded-md border border-border bg-muted/30 p-3">
                <label className="type-caption mb-2 block">
                  Digital Files (customer receives download links on purchase)
                </label>
                <input
                  type="file"
                  multiple
                  onChange={handleDigitalFileUpload}
                  className="block w-full type-body"
                />
                {digitalFiles.length > 0 && (
                  <ul className="mt-2 space-y-1">
                    {digitalFiles.map((url) => (
                      <li
                        key={url}
                        className="flex items-center justify-between gap-2 rounded border border-border bg-background px-2 py-1 type-caption-sm"
                      >
                        <span className="truncate">{url.split('/').pop()}</span>
                        <button
                          type="button"
                          onClick={() =>
                            form.setValue(
                              'digitalFiles',
                              digitalFiles.filter((u) => u !== url),
                            )
                          }
                          className="text-destructive hover:underline"
                        >
                          Remove
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {digitalFiles.length === 0 && (
                  <p className="type-caption-sm mt-1 text-muted-foreground">
                    No files uploaded yet.
                  </p>
                )}
              </div>
            )}

            <div>
              <label className="type-caption mb-1 block">Etsy URL</label>
              <input
                {...form.register('etsyUrl')}
                className={inputClass}
                placeholder="https://etsy.com/…"
              />
            </div>

            <div>
              <label className="type-caption mb-1 block">GumRoad URL</label>
              <input
                {...form.register('gumroadUrl')}
                className={inputClass}
                placeholder="https://gumroad.com/…"
              />
            </div>

            <div className="col-span-2">
              <label className="type-caption mb-1 block">Related Products</label>
              <RelatedProductsPicker
                value={relatedProductIds}
                excludeId={product?.id}
                onChange={setRelatedProductIds}
              />
            </div>
          </div>

          {usesVariants && (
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
          )}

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