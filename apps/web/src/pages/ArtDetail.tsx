import { Link, useParams } from 'react-router-dom';
import { useArtworkBySlug } from '@/lib/queries/artworks';
import { Container } from '@/components/layout/Container';

export default function ArtDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { data: artwork, isLoading, error } = useArtworkBySlug(slug);

  if (isLoading) {
    return (
      <Container size="default" className="py-12">
        <p className="type-body text-muted-foreground">Loading…</p>
      </Container>
    );
  }

  if (error) {
  return (
    <Container size="default" className="py-12">
      <h1 className="type-h1 mb-4">Error loading artwork</h1>
      <pre className="type-caption mb-6 whitespace-pre-wrap rounded bg-muted p-4 text-destructive">
        {error instanceof Error ? error.message : String(error)}
      </pre>
      <Link to="/art" className="type-body underline">
        ← Back to all art
      </Link>
    </Container>
  );
}

if (!artwork) {
  return (
    <Container size="default" className="py-12">
      <h1 className="type-h1 mb-4">Artwork not found</h1>
      <Link to="/art" className="type-body underline">
        ← Back to all art
      </Link>
    </Container>
  );
}

  return (
    <Container size="default" className="py-12">
      <Link to="/art" className="type-body mb-6 inline-block underline">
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
          <h1 className="type-h1">{artwork.title}</h1>
          <div className="type-body mt-2 space-y-1 text-muted-foreground">
            {artwork.medium && <p>{artwork.medium}</p>}
            {artwork.dimensions && <p>{artwork.dimensions}</p>}
            {artwork.year && <p>{artwork.year}</p>}
          </div>

          {artwork.description && (
            <p className="type-body mt-6 whitespace-pre-line">
              {artwork.description}
            </p>
          )}

          {artwork.available && artwork.price !== null && (
            <p className="type-body-lg mt-6 font-medium">
              ${(artwork.price / 100).toFixed(2)}
            </p>
          )}

          {artwork.soundsLike && (
            <div className="mt-8 rounded-lg border bg-muted/30 p-4">
              <p className="type-caption mb-2 text-muted-foreground">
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
                  <p className="type-body font-medium">{artwork.soundsLike.title}</p>
                  <p className="type-caption text-muted-foreground">
                    {artwork.soundsLike.type} ·{' '}
                    {new Date(artwork.soundsLike.releaseDate).getFullYear()}
                  </p>
                </div>
              </Link>
            </div>
          )}
        </div>
      </div>
    </Container>
  );
}