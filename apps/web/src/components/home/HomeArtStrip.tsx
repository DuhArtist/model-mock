import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useArtworks } from '@/lib/queries/artworks';
import { cloudinaryGrid } from '@/lib/cloudinary';
import { Container } from '@/components/layout/Container';
import { HueBar } from '@/components/layout/HueBar';
import { useHueBar } from '@/components/layout/HueBarProvider';
import { FilterButtons } from './FilterButtons';
import { HorizontalStrip } from './HorizontalStrip';
import { COLLECTIONS, type CollectionSlug } from '@/lib/collections';
import { imagePriority } from '@/lib/imagePriority';

const FILTER_OPTIONS = COLLECTIONS.map((c) => ({
  value: c.value,
  label: c.label,
}));

export function HomeArtStrip() {
  const hueBar = useHueBar('art');
  const [collection, setCollection] = useState<CollectionSlug>('pin-ups');
  const { data, isLoading } = useArtworks({ page: 1, limit: 50 });

  const artworks = useMemo(() => {
    const all = data?.items ?? [];
    return all.filter((a) => a.collection?.slug === collection);
  }, [data, collection]);

  return (
    <section className="border-b border-border pt-10 pb-section">
      <Container size="default">
        <div className="mb-2 flex items-end justify-between gap-4">
          <div>
            <h2 className="type-h3">Art</h2>
          </div>
          <Link
            to="/art"
            className="type-caption-accent transition-colors hover:text-foreground"
          >
            View full gallery →
          </Link>
        </div>

        <HueBar src={hueBar} size="md" className="mb-6 mt-2" />

        <div className="mb-6 flex justify-right">
          <FilterButtons
            options={FILTER_OPTIONS}
            value={collection}
            onChange={(v) => v && setCollection(v as CollectionSlug)}
            aria-label="Filter art by collection"
          />
        </div>

        {isLoading && (
          <p className="type-body text-muted-foreground">Loading…</p>
        )}

        {!isLoading && artworks.length === 0 && (
          <p className="type-body text-muted-foreground">
            No artworks{collection ? ' in this collection' : ''} yet.
          </p>
        )}

        {artworks.length > 0 && (
          <HorizontalStrip>
            {artworks.map((a, i) => (
              <Link
                key={a.id}
                to={`/art/${a.slug}`}
                className="group block w-[260px]"
              >
                <div className="overflow-hidden rounded-sm bg-muted">
                  <img
                    src={cloudinaryGrid(a.imageUrl)}
                    alt={a.title}
                    {...imagePriority(i)}
                    className="h-full w-full"
                  />
                </div>
                <h3 className="type-h4 mt-3">{a.title}</h3>
                {a.medium && (
                  <p className="type-caption mt-1 text-muted-foreground">
                    {a.medium}
                    {a.year && ` · ${a.year}`}
                  </p>
                )}
              </Link>
            ))}
          </HorizontalStrip>
        )}
      </Container>
    </section>
  );
}