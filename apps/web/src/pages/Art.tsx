import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useArtworksInfinite } from '@/lib/queries/artworks-infinite';
import { cloudinaryGrid } from '@/lib/cloudinary';
import { Container } from '@/components/layout/Container';
import { FilterButtons } from '@/components/home/FilterButtons';
import { COLLECTIONS, type CollectionSlug } from '@/lib/collections';
import { RevealImage } from '@/components/motion/RevealImage';
import { imagePriority } from '@/lib/imagePriority';

const FILTER_OPTIONS = COLLECTIONS.map((c) => ({
  value: c.value,
  label: c.label,
}));

export default function Art() {
  const [params, setParams] = useSearchParams();
  const paramCollection = params.get('collection');
  const activeCollection: CollectionSlug =
    (COLLECTIONS.find((c) => c.value === paramCollection)?.value) ?? 'pin-ups';

  const {
    data,
    isLoading,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useArtworksInfinite({ collectionSlug: activeCollection });

  const artworks = useMemo(
    () => data?.pages.flatMap((p) => p.items) ?? [],
    [data],
  );

  const activeLabel =
    COLLECTIONS.find((c) => c.value === activeCollection)?.label ?? 'Pin-ups';

  const onChange = (v: string | null) => {
    if (v) setParams({ collection: v });
  };

  return (
    <Container size="wide" className="pt-(--spacing-section-top-mobile) sm:pt-(--spacing-section-top-desktop) pb-section">
      <h1 className="type-h2">DuhGallery</h1>
      <p className="type-caption mb-4 text-muted-foreground">{activeLabel}</p>

        <FilterButtons
          options={FILTER_OPTIONS}
          value={activeCollection}
          onChange={onChange}
          aria-label="Filter art by collection"
          className="mb-8 justify-center sm:justify-start"
        />

      {isLoading && <p className="type-body text-muted-foreground">Loading…</p>}

      {error && (
        <p className="type-body text-destructive">
          Error loading artworks. Please try again.
        </p>
      )}

      {!isLoading && !error && artworks.length === 0 && (
        <p className="type-body text-muted-foreground">
          No artworks in this collection yet.
        </p>
      )}

      {artworks.length > 0 && (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">

            {artworks.map((a, i) => (
              <Link key={a.id} to={`/art/${a.slug}`} className="block">
                <div className="overflow-hidden bg-muted">
                  <RevealImage
                    src={cloudinaryGrid(a.imageUrl)}
                    alt={a.title}
                    {...imagePriority(i)}
                    className="h-auto w-full rounded-xs"                  
                  />
                </div>
                <h3 className="type-h4 mt-1">{a.title}</h3>
                {a.medium && (
                  <p className="type-caption-sm mb-4 text-muted-foreground">
                    {a.medium}
                    {a.year && ` · ${a.year}`}
                  </p>
                )}
              </Link>
            ))}
          </div>

          {hasNextPage && (
            <div className="mt-12 text-center">
              <button
                type="button"
                onClick={() => fetchNextPage()}
                disabled={isFetchingNextPage}
                className="type-body rounded-md border border-border px-6 py-2 transition-colors hover:border-foreground/40 disabled:opacity-50"
              >
                {isFetchingNextPage ? 'Loading…' : 'Load more'}
              </button>
            </div>
          )}
        </>
      )}
    </Container>
  );
}