import { Link } from 'react-router-dom';
import { useArtworks } from '@/lib/queries/artworks';

export default function Art() {
  const { data, isLoading, error } = useArtworks({ page: 1, limit: 50 });

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <h1 className="mb-8 text-3xl font-semibold">Art</h1>

      {isLoading && <p className="text-muted-foreground">Loading…</p>}
      {error && (
        <p className="text-destructive">
          Error loading artworks. Please try again.
        </p>
      )}

      {data && data.items.length === 0 && (
        <p className="text-muted-foreground">No artworks yet. Check back soon.</p>
      )}

      {data && data.items.length > 0 && (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {data.items.map((a) => (
            <Link
              key={a.id}
              to={`/art/${a.slug}`}
              className="group block overflow-hidden rounded-lg border transition-shadow hover:shadow-lg"
            >
              <div className="aspect-square overflow-hidden bg-muted">
                <img
                  src={a.imageUrl}
                  alt={a.title}
                  className="h-full w-full object-cover transition-transform group-hover:scale-105"
                />
              </div>
              <div className="p-4">
                <h2 className="font-medium">{a.title}</h2>
                {a.medium && (
                  <p className="mt-1 text-sm text-muted-foreground">
                    {a.medium}
                    {a.year && ` · ${a.year}`}
                  </p>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}