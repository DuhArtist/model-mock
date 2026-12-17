import { useMemo, useState } from 'react';
import { productCategorySchema, type ProductCategory } from '@duhartist/shared';
import { useShopInfinite } from '@/lib/queries/shop-infinite';
import { Container } from '@/components/layout/Container';
import { ProductCard } from '@/components/shop/ProductCard';
import { FilterButtons } from '@/components/home/FilterButtons';

/**
 * Featured is a pseudo-category — filters on `isFeatured === true`
 * (not a value in productCategorySchema). It's the default on page load.
 */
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

  const query = useMemo(() => {
    if (filter === 'featured') return { featured: true as const };
    if (filter === null) return {};
    return { category: filter };
  }, [filter]);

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

  return (
    <Container
      size="default"
      className="pt-(--spacing-section-top-mobile) sm:pt-(--spacing-section-top-desktop) pb-section"
    >
      <h1 className="type-h2">Shop</h1>
      <p className="type-caption mb-4 text-muted-foreground">{activeLabel}</p>
      <p className="type-body-lg mb-8 text-muted-foreground">
        Prints, apparel, and small goods.
      </p>

      <div className="mb-8">
        <FilterButtons
          options={FILTER_OPTIONS}
          value={filter}
          onChange={(v) => setFilter(v as ShopFilter)}
          aria-label="Filter shop"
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
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((p, i) => (
              <ProductCard key={p.id} product={p} priority={i < 3} />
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