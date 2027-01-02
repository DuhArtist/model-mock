import { useState } from 'react';
import { toast } from 'sonner';
import type { PublicPost, CreatePostInput, UpdatePostInput } from '@duhartist/shared';
import { useCreatePost, useUpdatePost } from '@/lib/queries/posts';

const inputClass =
  'flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 md:text-sm';

const textareaClass =
  'flex min-h-[120px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-base shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 md:text-sm';

type TierOption = 'free' | 'free_tier' | 'paid_999';

function tierFromPost(post?: PublicPost): TierOption {
  if (!post || !post.isPaywalled || post.minTierPriceCents === null) return 'free';
  if (post.minTierPriceCents === 0) return 'free_tier';
  return 'paid_999';
}

function minTierFromOption(opt: TierOption): number | null {
  if (opt === 'free') return null;
  if (opt === 'free_tier') return 0;
  return 999;
}

export function PostComposer({
  post,
  onDone,
}: {
  post?: PublicPost;
  onDone: () => void;
}) {
  const [body, setBody] = useState(post?.body ?? '');
  const [mediaType, setMediaType] = useState<'IMAGE' | 'VIDEO' | 'AUDIO' | 'TEXT'>(post?.mediaType ?? 'IMAGE');
  const [mediaUrls, setMediaUrls] = useState((post?.mediaUrls ?? []).join('\n'));
  const [previewUrl, setPreviewUrl] = useState(post?.previewUrl ?? '');
  const [tier, setTier] = useState<TierOption>(tierFromPost(post));

  const create = useCreatePost();
  const update = useUpdatePost(post?.id ?? '');
  const isEdit = !!post;
  const pending = create.isPending || update.isPending;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const urls = mediaUrls.split('\n').map((s) => s.trim()).filter(Boolean);
    const isPaywalled = tier !== 'free';
    const minTierPriceCents = minTierFromOption(tier);

    const payload: CreatePostInput = {
      body: body || undefined,
      mediaUrls: urls,
      mediaType,
      isPaywalled,
      minTierPriceCents,
      previewUrl: previewUrl || null,
    };

    try {
      if (isEdit) {
        await update.mutateAsync(payload as UpdatePostInput);
        toast.success('Post updated.');
      } else {
        await create.mutateAsync(payload);
        toast.success('Post created.');
      }
      onDone();
    } catch {
      toast.error(isEdit ? 'Could not update post.' : 'Could not create post.');
    }
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label className="type-caption mb-1 block">Body</label>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          className={textareaClass}
          placeholder="Write the post text…"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="type-caption mb-1 block">Media type</label>
          <select
            value={mediaType}
            onChange={(e) => setMediaType(e.target.value as typeof mediaType)}
            className={inputClass}
          >
            <option value="IMAGE">Image</option>
            <option value="VIDEO">Video</option>
            <option value="AUDIO">Audio</option>
            <option value="TEXT">Text</option>
          </select>
        </div>
        <div>
          <label className="type-caption mb-1 block">Access</label>
          <select
            value={tier}
            onChange={(e) => setTier(e.target.value as TierOption)}
            className={inputClass}
          >
            <option value="free">Free (no gate)</option>
            <option value="free_tier">Free tier+ (any subscriber)</option>
            <option value="paid_999">Paid (Monthly $9.99+)</option>
          </select>
        </div>
      </div>

      <div>
        <label className="type-caption mb-1 block">Media URLs (one per line)</label>
        <textarea
          value={mediaUrls}
          onChange={(e) => setMediaUrls(e.target.value)}
          className={textareaClass}
          placeholder="https://…"
        />
      </div>

      {tier !== 'free' && (
        <div>
          <label className="type-caption mb-1 block">Preview URL (shown blurred to non-subscribers)</label>
          <input
            type="url"
            value={previewUrl}
            onChange={(e) => setPreviewUrl(e.target.value)}
            className={inputClass}
            placeholder="https://…"
          />
        </div>
      )}

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onDone}
          className="rounded border border-border px-4 py-2 text-sm"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={pending}
          className="rounded bg-foreground px-4 py-2 text-sm font-medium text-background disabled:opacity-50"
        >
          {pending ? 'Saving…' : isEdit ? 'Save changes' : 'Create post'}
        </button>
      </div>
    </form>
  );
}