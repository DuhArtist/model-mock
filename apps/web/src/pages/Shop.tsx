import { useMemo, useState } from 'react';
import { productCategorySchema, type ProductCategory } from '@duhartist/shared';
import { useShopInfinite } from '@/lib/queries/shop-infinite';
import { useCollections } from '@/lib/queries/collections';
import { Container } from '@/components/layout/Container';
import { MiniProductCard } from '@/components/art/MiniProductCard';
import { FilterButtons } from '@/components/home/FilterButtons';

type ShopFilter = 'featured' | ProductCategory | null;

const FILTER_OPTIONS = [
  { value: null, label: 'All' },
  { value: 'featured', label: 'Featured' },
  ...productCategorySchema.options.map((c) => ({
    value: c,
    label: c.charAt(0) + c.slice(1).toLowerCase(),
  })),
];

export default function Shop() {
  const [filter, setFilter] = useState<ShopFilter>('featured');
  const [collection, setCollection] = useState<string | null>(null);

  const { data: collectionsData } = useCollections();

  const collectionOptions = useMemo(
    () => [
      { value: null, label: 'All collections' },
      ...(collectionsData?.collections ?? []).map((c) => ({
        value: c.slug,
        label: c.title,
      })),
    ],
    [collectionsData],
  );

  const query = useMemo(() => {
    const base =
      filter === 'featured'
        ? { featured: true as const }
        : filter === null
          ? {}
          : { category: filter };
    return collection ? { ...base, collection } : base;
  }, [filter, collection]);

  const {
    data,
    isLoading,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useShopInfinite(query);

  const products = useMemo(
    () => data?.pages.flatMap((p) => p.products) ?? [],
    [data],
  );

  const activeLabel =
    filter === 'featured'
      ? 'Featured'
      : filter
        ? filter.charAt(0) + filter.slice(1).toLowerCase()
        : 'All';

  const activeCollection = collection
    ? collectionsData?.collections.find((c) => c.slug === collection)?.title ?? collection
    : null;

  return (
    <Container
      size="default"
      className="pt-(--spacing-section-top-mobile) sm:pt-(--spacing-section-top-desktop) pb-section"
    >
      <h1 className="type-h2 mb-1">Shop</h1>
      <p className="type-caption mb-3 text-muted-foreground">
        {activeLabel}
        {activeCollection ? ` · ${activeCollection}` : ''}
      </p>

      <div className="mb-4">
        <FilterButtons
          options={FILTER_OPTIONS}
          value={filter}
          onChange={(v) => setFilter(v as ShopFilter)}
          aria-label="Filter shop"
        />
      </div>

      <div className="mb-7">
        <FilterButtons
          options={collectionOptions}
          value={collection}
          onChange={(v) => setCollection(v)}
          aria-label="Filter shop by collection"
        />
      </div>

      {isLoading && <p className="type-body text-muted-foreground">Loading…</p>}

      {error && (
        <p className="type-body text-destructive">
          Failed to load products. Please refresh.
        </p>
      )}

      {!isLoading && !error && products.length === 0 && (
        <p className="type-body text-muted-foreground">
          Nothing here yet{filter ? ` in ${activeLabel.toLowerCase()}` : ''}.
        </p>
      )}

      {products.length > 0 && (
        <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((p, i) => (
              <MiniProductCard key={p.id} product={p} fullProduct={p} priority={i < 3} />
            ))}
          </div>

          {hasNextPage && (
            <div className="mt-12 text-center">
              <button
                type="button"
                onClick={() => fetchNextPage()}
                disabled={isFetchingNextPage}
                className="type-body rounded-md border border-border px-6 py-2 disabled:opacity-50"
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