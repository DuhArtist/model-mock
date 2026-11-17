import { Link, useParams } from 'react-router-dom';
import { useArtworkBySlug } from '@/lib/queries/artworks';

export default function ArtDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { data: artwork, isLoading, error } = useArtworkBySlug(slug);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <p className="text-muted-foreground">Loading…</p>
      </div>
    );
  }

  if (error || !artwork) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <h1 className="mb-4 text-2xl font-semibold">Artwork not found</h1>
        <Link to="/art" className="text-sm underline">
          ← Back to all art
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <Link to="/art" className="mb-6 inline-block text-sm underline">
        ← Back to all art
      </Link>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        <div className="overflow-hidden rounded-lg bg-muted">
          <img
            src={artwork.imageUrl}
            alt={artwork.title}
            className="h-full w-full object-contain"
          />
        </div>

        <div>
          <h1 className="text-3xl font-semibold">{artwork.title}</h1>
          <div className="mt-2 space-y-1 text-sm text-muted-foreground">
            {artwork.medium && <p>{artwork.medium}</p>}
            {artwork.dimensions && <p>{artwork.dimensions}</p>}
            {artwork.year && <p>{artwork.year}</p>}
          </div>

          {artwork.description && (
            <p className="mt-6 whitespace-pre-line text-sm">
              {artwork.description}
            </p>
          )}

          {artwork.available && artwork.price !== null && (
            <p className="mt-6 text-lg font-medium">
              ${(artwork.price / 100).toFixed(2)}
            </p>
          )}

          {artwork.soundsLike && (
            <div className="mt-8 rounded-lg border bg-muted/30 p-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Sounds like
              </p>
              <Link
                to={`/music/${artwork.soundsLike.slug}`}
                className="flex items-center gap-3 hover:opacity-80"
              >
                <img
                  src={artwork.soundsLike.coverImage}
                  alt={artwork.soundsLike.title}
                  className="h-16 w-16 rounded object-cover"
                />
                <div>
                  <p className="font-medium">{artwork.soundsLike.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {artwork.soundsLike.type} ·{' '}
                    {new Date(artwork.soundsLike.releaseDate).getFullYear()}
                  </p>
                </div>
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}