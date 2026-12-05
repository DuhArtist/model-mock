import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import type { MusicRelease } from '@duhartist/shared';
import {
  useMusicReleases,
  useDeleteMusicRelease,
  useReorderMusicReleases,
} from '@/lib/queries/music';
import { MusicReleaseFormModal } from './MusicReleaseFormModal';
import { DragSortableTable } from '@/components/admin/DragSortableTable';
import { cn } from '@/lib/utils';

const TYPE_LABELS: Record<string, string> = {
  SINGLE: 'Single',
  EP: 'EP',
  ALBUM: 'Album',
  MIXTAPE: 'Mixtape',
  FEATURE: 'Feature',
  APPEARANCE: 'Appearance',
};

export function AdminMusic() {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRelease, setEditingRelease] = useState<MusicRelease | null>(null);
  const [pendingDelete, setPendingDelete] = useState<MusicRelease | null>(null);
  const [typeFilter, setTypeFilter] = useState<string | null>(null);

  const { data, isLoading, error } = useMusicReleases({ page: 1, limit: 100 });
  const deleteMutation = useDeleteMusicRelease();
  const reorderMutation = useReorderMusicReleases();

  const allReleases = data?.items ?? [];

  const displayItems = useMemo(() => {
    if (!typeFilter) return allReleases;
    return allReleases.filter((r) => r.type === typeFilter);
  }, [allReleases, typeFilter]);

  const [ordered, setOrdered] = useState<MusicRelease[] | null>(null);
  const visible = ordered ?? displayItems;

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
    setOrdered(null);
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    try {
      await deleteMutation.mutateAsync(pendingDelete.id);
      toast.success('Release deleted');
      setPendingDelete(null);
      setOrdered(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed');
    }
  }

  async function handleReorder(ids: string[]) {
    const newOrder = ids
      .map((id) => visible.find((r) => r.id === id))
      .filter((r): r is MusicRelease => !!r);
    setOrdered(newOrder);

    try {
      await reorderMutation.mutateAsync(ids);
      toast.success('Order saved');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Reorder failed');
      setOrdered(null);
    }
  }

  const typeOptions = Object.keys(TYPE_LABELS);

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

      {/* Type filter pills */}
      <div className="mb-4 flex flex-wrap gap-2">
        <button
          onClick={() => { setTypeFilter(null); setOrdered(null); }}
          className={cn(
            'rounded-full border px-3 py-1 type-caption transition-colors',
            typeFilter === null
              ? 'border-primary bg-primary text-primary-foreground'
              : 'border-border hover:bg-muted',
          )}
        >
          All
        </button>
        {typeOptions.map((t) => (
          <button
            key={t}
            onClick={() => { setTypeFilter(t); setOrdered(null); }}
            className={cn(
              'rounded-full border px-3 py-1 type-caption transition-colors',
              typeFilter === t
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border hover:bg-muted',
            )}
          >
            {TYPE_LABELS[t]}
          </button>
        ))}
      </div>

      {isLoading && <p className="type-body text-muted-foreground">Loading…</p>}

      {error && (
        <p className="type-body text-destructive">
          Error: {error instanceof Error ? error.message : 'Unknown error'}
        </p>
      )}

      {data && visible.length === 0 && (
        <div className="rounded-lg border border-dashed border-border p-12 text-center">
          <p className="type-body text-muted-foreground">
            No releases{typeFilter ? ` of type ${TYPE_LABELS[typeFilter]}` : ''} yet.
          </p>
        </div>
      )}

      {visible.length > 0 && (
        <div className="overflow-hidden rounded-lg border border-border">
          <div className="grid grid-cols-[auto_80px_1fr_100px_120px_80px_180px] items-center gap-2 bg-muted px-4 py-2 type-caption text-muted-foreground">
            <span />
            <span>Cover</span>
            <span>Title</span>
            <span>Type</span>
            <span>Released</span>
            <span>Tracks</span>
            <span>Actions</span>
          </div>
          <DragSortableTable
            items={visible}
            onReorder={handleReorder}
            renderRow={(r, _i, handle) => (
              <div className="grid grid-cols-[auto_80px_1fr_100px_120px_80px_180px] items-center gap-2 border-t border-border px-4 py-2">
                {handle}
                <img
                  src={r.coverImage}
                  alt={r.title}
                  className="h-12 w-12 rounded object-cover"
                />
                <span className="type-body font-medium">{r.title}</span>
                <span className="type-body">{TYPE_LABELS[r.type] ?? r.type}</span>
                <span className="type-body">{r.releaseDate.slice(0, 10)}</span>
                <span className="type-body">{r._count?.tracks ?? 0}</span>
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
              </div>
            )}
          />
        </div>
      )}

      {modalOpen && (
        <MusicReleaseFormModal release={editingRelease} onClose={closeModal} />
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