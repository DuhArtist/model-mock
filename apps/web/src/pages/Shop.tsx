import { useMemo, useState } from 'react';
import { productCategorySchema, type ProductCategory } from '@duhartist/shared';
import { useShopInfinite } from '@/lib/queries/shop-infinite';
import { Container } from '@/components/layout/Container';
import { ProductCard } from '@/components/shop/ProductCard';
import { FilterButtons } from '@/components/home/FilterButtons';

const FILTER_OPTIONS = [
  { value: null, label: 'All' },
  ...productCategorySchema.options.map((c) => ({
    value: c,
    label: c.charAt(0) + c.slice(1).toLowerCase(),
  })),
];

export default function Shop() {
  const [category, setCategory] = useState<ProductCategory | null>(null);

  const {
    data,
    isLoading,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useShopInfinite({ category: category ?? undefined });

  const products = useMemo(
    () => data?.pages.flatMap((p) => p.products) ?? [],
    [data],
  );

  const activeLabel = category
    ? category.charAt(0) + category.slice(1).toLowerCase()
    : 'All';

  return (
    <Container size="default" className="py-section">
      <h1 className="type-h2">Shop</h1>
      <p className="type-caption mb-4 text-muted-foreground">{activeLabel}</p>
      <p className="type-body-lg mb-8 text-muted-foreground">
        Prints, apparel, and small goods.
      </p>

      <div className="mb-8">
        <FilterButtons
          options={FILTER_OPTIONS}
          value={category}
          onChange={(v) => setCategory(v as ProductCategory | null)}
          aria-label="Filter shop by category"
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
          Nothing here yet{category ? ` in ${category.toLowerCase()}` : ''}.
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