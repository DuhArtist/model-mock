import type { PublicPost } from '@duhartist/shared';
import { PaywallOverlay } from './PaywallOverlay';

export function PostCard({ post }: { post: PublicPost }) {
  const hasMedia = !!post.mediaUrls && post.mediaUrls.length > 0;

  return (
    <article className="rounded border border-border bg-card p-4">
      {post.body && (
        <p className="type-body whitespace-pre-wrap mb-3">{post.body}</p>
      )}

      {post.locked ? (
        <div className="relative overflow-hidden rounded">
          {post.previewUrl && (
            <img
              src={post.previewUrl}
              alt=""
              className="w-full h-auto object-cover"
              loading="lazy"
            />
          )}
          <PaywallOverlay />
        </div>
      ) : (
        <>
          {post.mediaType === 'IMAGE' && hasMedia && (
            <div className="grid gap-2">
              {post.mediaUrls!.map((url, i) => (
                <img
                  key={i}
                  src={url}
                  alt=""
                  className="w-full h-auto rounded object-cover"
                  loading="lazy"
                />
              ))}
            </div>
          )}
          {post.mediaType === 'VIDEO' && hasMedia && (
            <video
              src={post.mediaUrls![0]}
              controls
              className="w-full rounded"
            />
          )}
          {post.mediaType === 'AUDIO' && hasMedia && (
            <audio src={post.mediaUrls![0]} controls className="w-full" />
          )}
        </>
      )}

      <p className="type-caption mt-3 text-muted-foreground">
        {new Date(post.publishedAt).toLocaleDateString()}
      </p>
    </article>
  );
}