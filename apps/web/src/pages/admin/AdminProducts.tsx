import { useState } from 'react';
import { toast } from 'sonner';
import {
  productCategorySchema,
  type ProductCategory,
  type ProductWithVariants,
} from '@duhartist/shared';
import { useProducts } from '@/lib/queries/products';
import { useDeleteProduct } from '@/lib/queries/products-admin';
import { ProductFormModal } from '@/components/admin/ProductFormModal';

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
  });
  const deleteMutation = useDeleteProduct();

  function openCreate() {
    setEditingProduct(null);
    setModalOpen(true);
  }

  function openEdit(p: ProductWithVariants) {
    setEditingProduct(p);
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setEditingProduct(null);
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    try {
      await deleteMutation.mutateAsync(pendingDelete.id);
      toast.success('Product deleted');
      setPendingDelete(null);
    } catch (err) {
      const msg =
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error ??
        (err instanceof Error ? err.message : 'Delete failed');
      toast.error(msg);
      setPendingDelete(null);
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
          onClick={() => setCategory(undefined)}
          className={`rounded-full border px-3 py-1 type-caption ${
            category === undefined
              ? 'border-primary bg-primary text-primary-foreground'
              : 'border-border hover:bg-muted'
          }`}
        >
          All
        </button>
        {productCategorySchema.options.map((c) => (
          <button
            key={c}
            onClick={() => setCategory(c)}
            className={`rounded-full border px-3 py-1 type-caption ${
              category === c
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border hover:bg-muted'
            }`}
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

      {data && data.products.length === 0 && (
        <div className="rounded-lg border border-dashed border-border p-12 text-center">
          <p className="type-body text-muted-foreground">No products yet.</p>
        </div>
      )}

      {data && data.products.length > 0 && (
        <div className="overflow-hidden rounded-lg border border-border">
          <table className="w-full text-left">
            <thead className="bg-muted">
              <tr>
                <th className="px-4 py-2 type-caption text-muted-foreground">Image</th>
                <th className="px-4 py-2 type-caption text-muted-foreground">Name</th>
                <th className="px-4 py-2 type-caption text-muted-foreground">Category</th>
                <th className="px-4 py-2 type-caption text-muted-foreground">Price</th>
                <th className="px-4 py-2 type-caption text-muted-foreground">Variants</th>
                <th className="px-4 py-2 type-caption text-muted-foreground">Active</th>
                <th className="px-4 py-2 type-caption text-muted-foreground">Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.products.map((p) => (
                <tr key={p.id} className="border-t border-border">
                  <td className="px-4 py-2">
                    {p.images[0] ? (
                      <img
                        src={p.images[0]}
                        alt={p.name}
                        className="h-12 w-12 rounded object-cover"
                      />
                    ) : (
                      <div className="h-12 w-12 rounded bg-muted" />
                    )}
                  </td>
                  <td className="px-4 py-2 type-body font-medium">{p.name}</td>
                  <td className="px-4 py-2 type-body">{p.category}</td>
                  <td className="px-4 py-2 type-body">${(p.basePrice / 100).toFixed(2)}</td>
                  <td className="px-4 py-2 type-body">{p.variants.length}</td>
                  <td className="px-4 py-2">
                    <span className={p.active ? 'type-body text-green-600' : 'type-body text-muted-foreground'}>
                      {p.active ? 'Yes' : 'No'}
                    </span>
                  </td>
                  <td className="px-4 py-2">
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
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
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
              &ldquo;{pendingDelete.name}&rdquo; and all its variants will be
              permanently deleted. If this product has orders, the server will
              refuse — set Active to off instead.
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