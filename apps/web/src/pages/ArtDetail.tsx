import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useArtworkBySlug } from '@/lib/queries/artworks';
import { Container } from '@/components/layout/Container';
import { HueBar } from '@/components/layout/HueBar';
import { RichTextView } from '@/components/ui/RichTextView';
import { MiniStore } from '@/components/art/MiniStore';
import { cloudinaryGrid } from '@/lib/cloudinary';
import { HorizontalStrip } from '@/components/home/HorizontalStrip';
import { FadeInImage } from '@/components/ui/FadeInImage';


/** Heuristic: does this string contain HTML tags? */
function looksLikeHtml(s: string): boolean {
  return /<[a-z][\s\S]*>/i.test(s);
}

const DEFAULT_HUE_BAR = '/images/hue-bars/default-bar.png';

export default function ArtDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { data: artwork, isLoading, error } = useArtworkBySlug(slug);
  const [activeIndex, setActiveIndex] = useState(0);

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
  const hueBarSrc = artwork.hueBarUrl ?? DEFAULT_HUE_BAR;

  // Images — prefer imageUrls (multi-image), fall back to imageUrl
  const images =
    artwork.imageUrls && artwork.imageUrls.length > 0
      ? artwork.imageUrls
      : artwork.imageUrl
        ? [artwork.imageUrl]
        : [];
  const safeIndex = Math.min(activeIndex, Math.max(0, images.length - 1));
  const activeImage = images[safeIndex] ?? artwork.imageUrl;

  return (
    <Container size="default" className="py-12">
      <Link to="/art" className="type-body mb-6 inline-block underline">
        ← Back to all art
      </Link>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2 md:items-start">
        {/* Image gallery */}
        <div>
          <div className="overflow-hidden rounded-lg bg-muted">
            <FadeInImage
              src={activeImage}
              alt={artwork.title}
              className="h-auto max-w-full"
            />
          </div>

          {images.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto">
              {images.map((url, index) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => setActiveIndex(index)}
                  aria-label={`View image ${index + 1}`}
                  aria-pressed={index === safeIndex}
                  className={`aspect-square w-16 shrink-0 overflow-hidden rounded bg-muted ring-1 transition-all ${
                    index === safeIndex
                      ? 'ring-foreground'
                      : 'ring-transparent hover:ring-border'
                  }`}
                >
                  <FadeInImage
                    src={cloudinaryGrid(url)}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info column */}
        <div>
          {/* Title */}
          <h1 className="type-h1">{artwork.title}</h1>

          {/* Hue bar under the title */}
          <HueBar src={hueBarSrc} size="sm" className="mb-4 mt-3" />

          <div className="type-body">
            {artwork.medium && <p>{artwork.medium}</p>}
            {artwork.dimensions && <p>{artwork.dimensions}</p>}
            {artwork.year && <p>{artwork.year}</p>}
          </div>

          {/* DuhStory — description as HTML or plain text */}
          {artwork.description && (
            <section className="mt-4">
              <h2 className="type-h3 mb-1">DuhStory</h2>
              <RichTextView html={artwork.description} className="type-body" />
            </section>
          )}

          {/* Word Spoken — poetry, rich text (bold + line breaks preserved) */}
          {artwork.wordSpoken && (
            <section className="mt-8">
              <h2 className="type-h3 mb-1">Spoken Word</h2>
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
                  <FadeInImage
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

      {/* Related Artworks */}
{artwork.relatedArtworks && artwork.relatedArtworks.length > 0 && (
  <section className="mt-16 border-t border-border pt-8">
    <div className="mb-6 flex items-end justify-between gap-4">
      <h2 className="type-h3">Related Artworks</h2>
      <Link
        to="/art"
        className="type-caption-accent transition-colors hover:text-foreground"
      >
        View all art →
      </Link>
    </div>
    <HorizontalStrip>
      {artwork.relatedArtworks.map((a) => (
        <Link
          key={a.id}
          to={`/art/${a.slug}`}
          className="group block w-[260px]"
        >
          <div className="overflow-hidden bg-muted">
            <FadeInImage
              src={cloudinaryGrid(a.imageUrl)}
              alt={a.title}
              loading="lazy"
              className="h-auto w-full rounded-xs"
            />
          </div>
          <h3 className="type-h4">{a.title}</h3>
          {a.medium && (
            <p className="type-caption text-muted-foreground">{a.medium}</p>
          )}
        </Link>
      ))}
    </HorizontalStrip>
  </section>
)}
    </Container>
  );
}