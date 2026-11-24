import { useState } from 'react';
import { toast } from 'sonner';
import { useCollections, useDeleteCollection } from '@/lib/queries/collections';
import { CollectionFormModal } from './CollectionFormModal';

export function AdminCollections() {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<{ id: string; title: string } | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{
    id: string;
    title: string;
    artworkCount: number;
  } | null>(null);

  const { data, isLoading, error } = useCollections();
  const deleteMutation = useDeleteCollection();

  async function confirmDelete() {
    if (!pendingDelete) return;
    try {
      await deleteMutation.mutateAsync(pendingDelete.id);
      toast.success('Collection deleted');
      setPendingDelete(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed');
    }
  }

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Collections</h1>
        <button
          onClick={() => { setEditing(null); setModalOpen(true); }}
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          New Collection
        </button>
      </div>

      {isLoading && <p className="text-sm text-muted-foreground">Loading…</p>}
      {error && (
        <p className="text-sm text-destructive">
          Error: {error instanceof Error ? error.message : 'Unknown error'}
        </p>
      )}

      {data && data.collections.length === 0 && (
        <div className="rounded-lg border border-dashed p-12 text-center">
          <p className="text-sm text-muted-foreground">No collections yet.</p>
        </div>
      )}

      {data && data.collections.length > 0 && (
        <div className="overflow-hidden rounded-lg border">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted">
              <tr>
                <th className="px-4 py-2 font-medium">Title</th>
                <th className="px-4 py-2 font-medium">Slug</th>
                <th className="px-4 py-2 font-medium">Artworks</th>
                <th className="px-4 py-2 font-medium">Order</th>
                <th className="px-4 py-2 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.collections.map((c) => (
                <tr key={c.id} className="border-t">
                  <td className="px-4 py-2 font-medium">{c.title}</td>
                  <td className="px-4 py-2 font-mono text-xs">{c.slug}</td>
                  <td className="px-4 py-2">{c._count?.artworks ?? 0}</td>
                  <td className="px-4 py-2">{c.sortOrder}</td>
                  <td className="px-4 py-2">
                    <div className="flex gap-2">
                      <button
                        onClick={() => { setEditing({ id: c.id, title: c.title }); setModalOpen(true); }}
                        className="rounded border px-3 py-1 text-xs hover:bg-muted"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() =>
                          setPendingDelete({ id: c.id, title: c.title, artworkCount: c._count?.artworks ?? 0 })
                        }
                        className="rounded border border-destructive/40 px-3 py-1 text-xs text-destructive hover:bg-destructive/10"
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
        <CollectionFormModal
          collection={editing}
          onClose={() => { setModalOpen(false); setEditing(null); }}
        />
      )}

      {pendingDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setPendingDelete(null)}
        >
          <div className="w-full max-w-md rounded-lg bg-background p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="mb-2 text-lg font-semibold">Delete collection?</h2>
            {pendingDelete.artworkCount > 0 ? (
              <p className="mb-6 text-sm text-destructive">
                This collection has {pendingDelete.artworkCount} artwork(s). Reassign them first — delete is blocked.
              </p>
            ) : (
              <p className="mb-6 text-sm text-muted-foreground">
                &ldquo;{pendingDelete.title}&rdquo; will be permanently deleted.
              </p>
            )}
            <div className="flex justify-end gap-2">
              <button onClick={() => setPendingDelete(null)} className="rounded-md border px-4 py-2 text-sm hover:bg-muted">
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                disabled={deleteMutation.isPending || pendingDelete.artworkCount > 0}
                className="rounded-md bg-destructive px-4 py-2 text-sm font-medium text-destructive-foreground hover:bg-destructive/90 disabled:opacity-50"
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