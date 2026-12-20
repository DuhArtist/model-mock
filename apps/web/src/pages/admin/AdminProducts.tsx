import { useState, useMemo } from 'react';
import { toast } from 'sonner';
import {
  productCategorySchema,
  type ProductCategory,
  type ProductWithVariants,
} from '@duhartist/shared';
import { useProducts } from '@/lib/queries/products';
import { useDeleteProduct, useReorderProducts } from '@/lib/queries/products-admin';
import { ProductFormModal } from '@/components/admin/ProductFormModal';
import { DragSortableTable } from '@/components/admin/DragSortableTable';
import { computeSalePriceCents } from '@duhartist/shared';
import { cn } from '@/lib/utils';

export default function AdminProducts() {
  const [category, setCategory] = useState<ProductCategory | undefined>();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductWithVariants | null>(null);
  const [pendingDelete, setPendingDelete] = useState<ProductWithVariants | null>(null);

  const { data, isLoading, error } = useProducts({
    category,
    search: search || undefined,
    limit: 100,
    active: undefined, // admin sees all
  });
  const deleteMutation = useDeleteProduct();
  const reorderMutation = useReorderProducts();

  const products = data?.products ?? [];

  const [ordered, setOrdered] = useState<ProductWithVariants[] | null>(null);
  const displayItems = useMemo(() => ordered ?? products, [ordered, products]);

  function openCreate() {
    setEditingProduct(null);
    setModalOpen(true);
  }

  function openEdit(p: ProductWithVariants) {
    setEditingProduct(p);
    setModalOpen(true);
  }

  function isOnSale(p: ProductWithVariants): boolean {
  return computeSalePriceCents(p) != null;
}

/** The percentage off — for display. */
function salePctOff(p: ProductWithVariants): number {
  const salePrice = computeSalePriceCents(p);
  if (salePrice == null) return 0;
  return Math.round(((p.basePrice - salePrice) / p.basePrice) * 100);
}

  function closeModal() {
    setModalOpen(false);
    setEditingProduct(null);
    setOrdered(null);
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    try {
      await deleteMutation.mutateAsync(pendingDelete.id);
      toast.success('Product deleted');
      setPendingDelete(null);
      setOrdered(null);
    } catch (err) {
      const msg =
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error ??
        (err instanceof Error ? err.message : 'Delete failed');
      toast.error(msg);
      setPendingDelete(null);
    }
  }

  async function handleReorder(ids: string[]) {
    const newOrder = ids
      .map((id) => displayItems.find((p) => p.id === id))
      .filter((p): p is ProductWithVariants => !!p);
    setOrdered(newOrder);
    try {
      await reorderMutation.mutateAsync(ids);
      toast.success('Order saved');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Reorder failed');
      setOrdered(null);
    }
  }

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="type-h1">Products</h1>
        <button
          onClick={openCreate}
          className="rounded-md bg-primary px-4 py-2 type-body font-medium text-primary-foreground hover:bg-primary/90"
        >
          New Product
        </button>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        <button
          onClick={() => { setCategory(undefined); setOrdered(null); }}
          className={cn(
            'rounded-full border px-3 py-1 type-caption transition-colors',
            category === undefined
              ? 'border-primary bg-primary text-primary-foreground'
              : 'border-border hover:bg-muted',
          )}
        >
          All
        </button>
        {productCategorySchema.options.map((c) => (
          <button
            key={c}
            onClick={() => { setCategory(c); setOrdered(null); }}
            className={cn(
              'rounded-full border px-3 py-1 type-caption transition-colors',
              category === c
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border hover:bg-muted',
            )}
          >
            {c.charAt(0) + c.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      <div className="mb-4">
        <input
          type="search"
          placeholder="Search products…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full max-w-md rounded-md border border-border bg-background px-3 py-2 type-body"
        />
      </div>

      {isLoading && <p className="type-body text-muted-foreground">Loading…</p>}

      {error && (
        <p className="type-body text-destructive">
          Error: {error instanceof Error ? error.message : 'Unknown error'}
        </p>
      )}

      {data && displayItems.length === 0 && (
        <div className="rounded-lg border border-dashed border-border p-12 text-center">
          <p className="type-body text-muted-foreground">No products yet.</p>
        </div>
      )}

      {displayItems.length > 0 && (
        <div className="overflow-hidden rounded-lg border border-border">
          <div className="grid grid-cols-[auto_80px_1fr_100px_100px_120px_120px_180px] items-center gap-2 bg-muted px-4 py-2 type-caption text-muted-foreground">
            <span />
            <span>Image</span>
            <span>Name</span>
            <span>Category</span>
            <span>Price</span>
            <span>Stock</span>
            <span>Active</span>
            <span>Actions</span>
          </div>
          <DragSortableTable
            items={displayItems}
            onReorder={handleReorder}
            renderRow={(p, _i, handle) => (
              <div className="grid grid-cols-[auto_80px_1fr_100px_100px_120px_120px_180px] items-center gap-2 border-t border-border px-4 py-2">
                {handle}
                {p.images[0] ? (
                  <img
                    src={p.images[0]}
                    alt={p.name}
                    className="h-12 w-12 rounded object-cover"
                  />
                ) : (
                  <div className="h-12 w-12 rounded bg-muted" />
                )}
                <span className="type-body font-medium">
                  {p.name}
                  {p.isFeatured && (
                    <span className="ml-2 rounded bg-primary/10 px-1.5 py-0.5 type-caption-sm text-primary">
                      Featured
                    </span>
                  )}
                  {isOnSale(p) && (
                    <span className="ml-2 rounded bg-destructive/10 px-1.5 py-0.5 type-caption-sm text-destructive">
                      Sale −{salePctOff(p)}%
                    </span>
                    )}
                </span>
                <span className="type-body">{p.category}</span>
                <span className="type-body">
  {isOnSale(p) ? (
    <>
      <span className="line-through opacity-60">${(p.basePrice / 100).toFixed(2)}</span>{' '}
      ${(computeSalePriceCents(p)! / 100).toFixed(2)}
    </>
  ) : (
    <>${(p.basePrice / 100).toFixed(2)}</>
  )}
</span>
                <span className="type-body">
                  {p.category === 'PRINT'
                    ? (p.inventoryCount ?? '—')
                    : p.variants.length > 0
                      ? p.variants.reduce((s, v) => s + v.inventory, 0)
                      : p.category === 'DIGITAL'
                        ? '∞'
                        : '—'}
                </span>
                <span className={p.active ? 'type-body text-green-600' : 'type-body text-muted-foreground'}>
                  {p.active ? 'Yes' : 'No'}
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => openEdit(p)}
                    className="rounded border border-border px-3 py-1 type-caption hover:bg-muted"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => setPendingDelete(p)}
                    className="rounded border border-destructive/40 px-3 py-1 type-caption text-destructive hover:bg-destructive/10"
                  >
                    Delete
                  </button>
                </div>
              </div>
            )}
          />
        </div>
      )}

      {modalOpen && (
        <ProductFormModal product={editingProduct} onClose={closeModal} />
      )}

      {pendingDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setPendingDelete(null)}
        >
          <div
            className="w-full max-w-md rounded-lg border border-border bg-background p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="type-h3 mb-2">Delete product?</h2>
            <p className="type-body mb-6 text-muted-foreground">
              &ldquo;{pendingDelete.name}&rdquo; will be permanently deleted.
              Orders that reference it will keep a snapshot of the product info.
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setPendingDelete(null)}
                className="rounded-md border border-border px-4 py-2 type-body hover:bg-muted"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                disabled={deleteMutation.isPending}
                className="rounded-md bg-destructive px-4 py-2 type-body font-medium text-destructive-foreground hover:bg-destructive/90 disabled:opacity-50"
              >
                {deleteMutation.isPending ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}