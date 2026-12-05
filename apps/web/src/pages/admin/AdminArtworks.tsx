import { useState, useMemo } from 'react';
import { useSearchParams, Navigate } from 'react-router-dom';
import { toast } from 'sonner';
import type { Artwork } from '@duhartist/shared';
import {
  useArtworks,
  useDeleteArtwork,
} from '@/lib/queries/artworks';
import { useCollections } from '@/lib/queries/collections';
import { ArtworkFormModal } from './ArtworkFormModal';
import { AdminCollections } from './AdminCollections';
import { DragSortableTable } from '@/components/admin/DragSortableTable';
import { useReorderArtworks } from '@/lib/queries/artworks';
import { cn } from '@/lib/utils';

type Tab = 'artworks' | 'collections';

export function AdminArtworks() {
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') as Tab) ?? 'artworks';
  const collectionFilter = params.get('collection');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingArtwork, setEditingArtwork] = useState<Artwork | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Artwork | null>(null);

  const { data: collectionsData } = useCollections();
  const { data, isLoading, error } = useArtworks({
    page: 1,
    limit: 100,
    collection: collectionFilter ?? undefined,
    available: undefined, // admin sees all
  });
  const deleteMutation = useDeleteArtwork();
  const reorderMutation = useReorderArtworks();

  // Stable ordered array for the drag list
  const [ordered, setOrdered] = useState<Artwork[] | null>(null);
  const displayItems = ordered ?? data?.items ?? [];

  function setTab(next: Tab) {
    const newParams = new URLSearchParams(params);
    if (next === 'artworks') newParams.delete('tab');
    else newParams.set('tab', next);
    setParams(newParams);
    setOrdered(null); // reset local order when switching tabs
  }

  function setCollection(slug: string | null) {
    const newParams = new URLSearchParams(params);
    if (slug) newParams.set('collection', slug);
    else newParams.delete('collection');
    setParams(newParams);
    setOrdered(null);
  }

  function openCreate() {
    setEditingArtwork(null);
    setModalOpen(true);
  }

  function openEdit(artwork: Artwork) {
    setEditingArtwork(artwork);
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setEditingArtwork(null);
    setOrdered(null); // force refetch after save
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    try {
      await deleteMutation.mutateAsync(pendingDelete.id);
      toast.success('Artwork deleted');
      setPendingDelete(null);
      setOrdered(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed');
    }
  }

  async function handleReorder(ids: string[]) {
    // Optimistic update
    const newOrder = ids
      .map((id) => displayItems.find((a) => a.id === id))
      .filter((a): a is Artwork => !!a);
    setOrdered(newOrder);

    try {
      await reorderMutation.mutateAsync(ids);
      toast.success('Order saved');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Reorder failed');
      setOrdered(null); // revert
    }
  }

  const collections = collectionsData?.collections ?? [];
  const activeCollection = collectionFilter
    ? collections.find((c) => c.slug === collectionFilter)
    : undefined;

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="type-h1">Artworks</h1>
        {tab === 'artworks' && (
          <button
            onClick={openCreate}
            className="rounded-md bg-primary px-4 py-2 type-body font-medium text-primary-foreground hover:bg-primary/90"
          >
            New Artwork
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="mb-4 flex gap-1 border-b border-border">
        <button
          onClick={() => setTab('artworks')}
          className={cn(
            'type-body px-4 py-2 transition-colors',
            tab === 'artworks'
              ? 'border-b-2 border-foreground font-medium text-foreground'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          Artworks
        </button>
        <button
          onClick={() => setTab('collections')}
          className={cn(
            'type-body px-4 py-2 transition-colors',
            tab === 'collections'
              ? 'border-b-2 border-foreground font-medium text-foreground'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          Collections
        </button>
      </div>

      {tab === 'collections' ? (
        <AdminCollections />
      ) : (
        <>
          {/* Collection filter pills */}
          <div className="mb-4 flex flex-wrap gap-2">
            <button
              onClick={() => setCollection(null)}
              className={cn(
                'rounded-full border px-3 py-1 type-caption transition-colors',
                !activeCollection
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border hover:bg-muted',
              )}
            >
              All
            </button>
            {collections.map((c) => (
              <button
                key={c.id}
                onClick={() => setCollection(c.slug)}
                className={cn(
                  'rounded-full border px-3 py-1 type-caption transition-colors',
                  activeCollection?.id === c.id
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border hover:bg-muted',
                )}
              >
                {c.title}
              </button>
            ))}
          </div>

          {isLoading && (
            <p className="type-body text-muted-foreground">Loading…</p>
          )}

          {error && (
            <p className="type-body text-destructive">
              Error: {error instanceof Error ? error.message : 'Unknown error'}
            </p>
          )}

          {data && displayItems.length === 0 && (
            <div className="rounded-lg border border-dashed border-border p-12 text-center">
              <p className="type-body text-muted-foreground">
                No artworks{activeCollection ? ` in ${activeCollection.title}` : ''} yet.
              </p>
            </div>
          )}

          {displayItems.length > 0 && (
            <div className="overflow-hidden rounded-lg border border-border">
              <div className="grid grid-cols-[auto_80px_1fr_100px_120px_180px] items-center gap-2 bg-muted px-4 py-2 type-caption text-muted-foreground">
                <span />
                <span>Image</span>
                <span>Title</span>
                <span>Available</span>
                <span>Price</span>
                <span>Actions</span>
              </div>
              <DragSortableTable
                items={displayItems}
                onReorder={handleReorder}
                renderRow={(a, _i, handle) => (
                  <div className="grid grid-cols-[auto_80px_1fr_100px_120px_180px] items-center gap-2 border-t border-border px-4 py-2">
                    {handle}
                    <img
                      src={a.imageUrl}
                      alt={a.title}
                      className="h-12 w-12 rounded object-cover"
                    />
                    <span className="type-body font-medium">{a.title}</span>
                    <span
                      className={
                        a.available
                          ? 'type-body text-green-600'
                          : 'type-body text-muted-foreground'
                      }
                    >
                      {a.available ? 'Yes' : 'No'}
                    </span>
                    <span className="type-body">
                      {a.price === null ? '—' : `$${(a.price / 100).toFixed(2)}`}
                    </span>
                    <div className="flex gap-2">
                      <button
                        onClick={() => openEdit(a)}
                        className="rounded border border-border px-3 py-1 type-caption hover:bg-muted"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => setPendingDelete(a)}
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
        </>
      )}

      {modalOpen && (
        <ArtworkFormModal artwork={editingArtwork} onClose={closeModal} />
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
            <h2 className="type-h3 mb-2">Delete artwork?</h2>
            <p className="type-body mb-6 text-muted-foreground">
              &ldquo;{pendingDelete.title}&rdquo; will be permanently deleted.
              This can&rsquo;t be undone.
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

/** Re-export alias so App.tsx lazy route resolves consistently. */
export default AdminArtworks;