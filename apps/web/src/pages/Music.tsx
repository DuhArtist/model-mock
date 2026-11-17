import { Link } from 'react-router-dom';
import { useMusicReleases } from '@/lib/queries/music';

export default function Music() {
  const { data, isLoading, error } = useMusicReleases({ page: 1, limit: 50 });

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <h1 className="mb-8 text-3xl font-semibold">Music</h1>

      {isLoading && <p className="text-muted-foreground">Loading…</p>}
      {error && (
        <p className="text-destructive">
          Error loading releases. Please try again.
        </p>
      )}

      {data && data.items.length === 0 && (
        <p className="text-muted-foreground">No releases yet. Check back soon.</p>
      )}

      {data && data.items.length > 0 && (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {data.items.map((r) => (
            <Link
              key={r.id}
              to={`/music/${r.slug}`}
              className="group block overflow-hidden rounded-lg border transition-shadow hover:shadow-lg"
            >
              <div className="aspect-square overflow-hidden bg-muted">
                <img
                  src={r.coverImage}
                  alt={r.title}
                  className="h-full w-full object-cover transition-transform group-hover:scale-105"
                />
              </div>
              <div className="p-4">
                <h2 className="font-medium">{r.title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {r.type} · {new Date(r.releaseDate).getFullYear()}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}