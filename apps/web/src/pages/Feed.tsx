import { usePosts } from '@/lib/queries/posts';
import { PostCard } from '@/components/feed/PostCard';
import { Container } from '@/components/layout/Container';

export default function Feed() {
  const { data, isLoading, isError } = usePosts({ page: 1, limit: 20 });

  return (
    <Container size="narrow" className="py-section">
      <h1 className="type-h2 mb-2">Feed</h1>
      <p className="type-caption mb-8">Latest posts</p>

      {isLoading && (
        <p className="type-body text-muted-foreground">Loading…</p>
      )}

      {isError && (
        <p className="type-body text-muted-foreground">Couldn't load the feed.</p>
      )}

      {data && data.items.length === 0 && (
        <p className="type-body text-muted-foreground">No posts yet.</p>
      )}

      <div className="space-y-4">
        {data?.items.map((post) => (
          <PostCard key={post.id} post={post} />
        ))}
      </div>
    </Container>
  );
}