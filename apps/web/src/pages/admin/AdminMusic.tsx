import { useState } from 'react';
import { toast } from 'sonner';
import type { MusicRelease } from '@duhartist/shared';
import { useMusicReleases, useDeleteMusicRelease } from '@/lib/queries/music';
import { MusicReleaseFormModal } from './MusicReleaseFormModal';

export function AdminMusic() {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRelease, setEditingRelease] = useState<MusicRelease | null>(null);
  const [pendingDelete, setPendingDelete] = useState<MusicRelease | null>(null);

  const { data, isLoading, error } = useMusicReleases({ page: 1, limit: 100 });
  const deleteMutation = useDeleteMusicRelease();

  function openCreate() {
    setEditingRelease(null);
    setModalOpen(true);
  }

  function openEdit(release: MusicRelease) {
    setEditingRelease(release);
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setEditingRelease(null);
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    try {
      await deleteMutation.mutateAsync(pendingDelete.id);
      toast.success('Release deleted');
      setPendingDelete(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed');
    }
  }

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="type-h1">Music Releases</h1>
        <button
          onClick={openCreate}
          className="rounded-md bg-primary px-4 py-2 type-body font-medium text-primary-foreground hover:bg-primary/90"
        >
          New Release
        </button>
      </div>

      {isLoading && <p className="type-body text-muted-foreground">Loading…</p>}

      {error && (
        <p className="type-body text-destructive">
          Error: {error instanceof Error ? error.message : 'Unknown error'}
        </p>
      )}

      {data && data.items.length === 0 && (
        <div className="rounded-lg border border-dashed border-border p-12 text-center">
          <p className="type-body text-muted-foreground">
            No releases yet. Create the first one.
          </p>
        </div>
      )}

      {data && data.items.length > 0 && (
        <div className="overflow-hidden rounded-lg border border-border">
          <table className="w-full text-left">
            <thead className="bg-muted">
              <tr>
                <th className="px-4 py-2 type-caption text-muted-foreground">Cover</th>
                <th className="px-4 py-2 type-caption text-muted-foreground">Title</th>
                <th className="px-4 py-2 type-caption text-muted-foreground">Type</th>
                <th className="px-4 py-2 type-caption text-muted-foreground">Released</th>
                <th className="px-4 py-2 type-caption text-muted-foreground">Tracks</th>
                <th className="px-4 py-2 type-caption text-muted-foreground">Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((r) => (
                <tr key={r.id} className="border-t border-border">
                  <td className="px-4 py-2">
                    <img
                      src={r.coverImage}
                      alt={r.title}
                      className="h-12 w-12 rounded object-cover"
                    />
                  </td>
                  <td className="px-4 py-2 type-body font-medium">{r.title}</td>
                  <td className="px-4 py-2 type-body">{r.type}</td>
                  <td className="px-4 py-2 type-body">{r.releaseDate.slice(0, 10)}</td>
                  <td className="px-4 py-2 type-body">{r._count?.tracks ?? 0}</td>
                  <td className="px-4 py-2">
                    <div className="flex gap-2">
                      <button
                        onClick={() => openEdit(r)}
                        className="rounded border border-border px-3 py-1 type-caption hover:bg-muted"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => setPendingDelete(r)}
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
        <MusicReleaseFormModal
          release={editingRelease}
          onClose={closeModal}
        />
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
            <h2 className="type-h3 mb-2">Delete release?</h2>
            <p className="type-body mb-6 text-muted-foreground">
              &ldquo;{pendingDelete.title}&rdquo; and all its tracks will be
              permanently deleted.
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