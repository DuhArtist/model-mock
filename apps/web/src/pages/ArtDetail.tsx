import { Link, useParams } from 'react-router-dom';
import { useArtworkBySlug } from '@/lib/queries/artworks';
import { Container } from '@/components/layout/Container';
import { HueBar } from '@/components/layout/HueBar';
import { RichTextView } from '@/components/ui/RichTextView';
import { MiniStore } from '@/components/art/MiniStore';

/** Heuristic: does this string contain HTML tags? */
function looksLikeHtml(s: string): boolean {
  return /<[a-z][\s\S]*>/i.test(s);
}

const DEFAULT_HUE_BAR = '/images/hue-bars/default-bar.png';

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

  // Q1=A: strictly the artwork's own hue bar; default when null.
  // No random fallback on Art Detail — each artwork's bar is its own.
  const hueBarSrc = artwork.hueBarUrl ?? DEFAULT_HUE_BAR;

  return (
    <Container size="default" className="py-12">
      <Link to="/art" className="type-body mb-6 inline-block underline">
        ← Back to all art
      </Link>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2 md:items-start">
        {/* Image */}
        <div className="overflow-hidden rounded-lg bg-muted">
          <img
            src={artwork.imageUrl}
            alt={artwork.title}
            className="h-auto"
          />
        </div>

        {/* Info column */}
        <div>
          {/* Title */}
          <h1 className="type-h1">{artwork.title}</h1>

          {/* Hue bar under the title */}
          <HueBar src={hueBarSrc} size="sm" className="mb-4 mt-3" />

          <div className="type-body text-muted-foreground">
            {artwork.medium && <p>{artwork.medium}</p>}
            {artwork.dimensions && <p>{artwork.dimensions}</p>}
            {artwork.year && <p>{artwork.year}</p>}
          </div>

          {/* DuhStory — description as HTML or plain text */}
          {artwork.description && (
            <section className="mt-4">
              <h2 className="type-h3 mb-2">DuhStory</h2>
              <RichTextView html={artwork.description} className="type-body" />
            </section>
          )}

          {/* Word Spoken — poetry, rich text (bold + line breaks preserved) */}
          {artwork.wordSpoken && (
            <section className="mt-8">
              <h2 className="type-h3 mb-2">Spoken Word</h2>
              <RichTextView
                html={artwork.wordSpoken}
                className="type-body"
                tight
              />
            </section>
          )}

          {/* Muse — short prose, rich text */}
          {artwork.muse && (
            <section className="mt-8">
              <h2 className="type-h3 mb-1">Muse</h2>
              <RichTextView html={artwork.muse} className="type-caption" />
            </section>
          )}

          {/* Audio Companion — linked Track */}
          {artwork.audioCompanion && (
            <section className="mt-8">
              <h2 className="type-h3 mb-3">Audio Companion</h2>
              <div className="rounded-lg border bg-muted/30 p-4">
                <Link
                  to={`/music/${artwork.audioCompanion.release.slug}`}
                  className="flex items-center gap-3 hover:opacity-80"
                >
                  <img
                    src={artwork.audioCompanion.release.coverImage}
                    alt={artwork.audioCompanion.release.title}
                    className="h-16 w-16 rounded object-cover"
                  />
                  <div>
                    <p className="type-body font-medium">
                      {artwork.audioCompanion.title}
                    </p>
                    <p className="type-caption text-muted-foreground">
                      {artwork.audioCompanion.release.title} ·{' '}
                      {artwork.audioCompanion.release.type} ·{' '}
                      {new Date(
                        artwork.audioCompanion.release.releaseDate,
                      ).getFullYear()}
                    </p>
                  </div>
                </Link>
              </div>
            </section>
          )}
        </div>
      </div>

      {/* Mini-Store — connected products */}
      {artwork.connectedProducts && artwork.connectedProducts.length > 0 && (
        <MiniStore products={artwork.connectedProducts} />
      )}
    </Container>
  );
}