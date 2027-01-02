import { useState } from 'react';
import { toast } from 'sonner';
import { usePosts, useDeletePost, useAdminPost } from '@/lib/queries/posts';
import { PostComposer } from '@/components/admin/PostComposer';
import { Container } from '@/components/layout/Container';
import type { PublicPost } from '@duhartist/shared';

export function AdminPosts() {
  const { data, isLoading } = usePosts({ page: 1, limit: 50 });
  const del = useDeletePost();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const posts = data?.items ?? [];
  const closeModal = () => {
    setCreating(false);
    setEditingId(null);
  };

  return (
    <Container size="default" className="py-section">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="type-h2">Posts</h1>
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="rounded bg-foreground px-4 py-2 text-sm font-medium text-background"
        >
          New post
        </button>
      </div>

      {isLoading && <p className="type-body text-muted-foreground">Loading…</p>}

      {!isLoading && posts.length === 0 && (
        <p className="type-body text-muted-foreground">No posts yet.</p>
      )}

      <ul className="space-y-3">
        {posts.map((p) => (
          <li key={p.id} className="rounded border border-border p-4 flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="type-body truncate">{p.body || '(no body)'}</p>
              <p className="type-caption mt-1 text-muted-foreground">
                {p.mediaType} · {p.isPaywalled ? `Paid (≥ ${p.minTierPriceCents ?? '—'})` : 'Free'} ·{' '}
                {new Date(p.publishedAt).toLocaleDateString()}
              </p>
            </div>
            <div className="flex shrink-0 gap-2">
              <button
                type="button"
                onClick={() => setEditingId(p.id)}
                className="rounded border border-border px-3 py-1 text-sm"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!confirm('Delete this post?')) return;
                  del.mutate(p.id, {
                    onSuccess: () => toast.success('Post deleted.'),
                    onError: () => toast.error('Could not delete post.'),
                  });
                }}
                className="rounded border border-border px-3 py-1 text-sm"
              >
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>

      {(creating || editingId) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={closeModal}
        >
          <div
            className="w-full max-w-lg rounded bg-background p-6 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="type-h3 mb-4">{editingId ? 'Edit post' : 'New post'}</h2>
            {editingId ? (
              <EditPostLoader id={editingId} onDone={closeModal} />
            ) : (
              <PostComposer onDone={closeModal} />
            )}
          </div>
        </div>
      )}
    </Container>
  );
}

function EditPostLoader({ id, onDone }: { id: string; onDone: () => void }) {
  const { data: full, isLoading } = useAdminPost(id);
  if (isLoading || !full) {
    return <p className="type-body text-muted-foreground">Loading…</p>;
  }
  return <PostComposer post={full as unknown as PublicPost} onDone={onDone} />;
}