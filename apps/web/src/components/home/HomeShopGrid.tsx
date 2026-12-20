import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { productCategorySchema, type ProductCategory } from '@duhartist/shared';
import { useProducts } from '@/lib/queries/products';
import { Container } from '@/components/layout/Container';
import { HueBar } from '@/components/layout/HueBar';
import { useHueBar } from '@/components/layout/HueBarProvider';
import { ProductCard } from '@/components/shop/ProductCard';
import { FilterButtons } from './FilterButtons';
import { MiniProductCard } from '@/components/art/MiniProductCard';

const FILTER_OPTIONS = [
  { value: null, label: 'All' },
  ...productCategorySchema.options.map((c) => ({
    value: c,
    label: c.charAt(0) + c.slice(1).toLowerCase(),
  })),
];

const ITEMS_PER_PAGE = 6;

export function HomeShopGrid() {
  const hueBar = useHueBar('shop');
  const [category, setCategory] = useState<ProductCategory | null>(null);
  const [page, setPage] = useState(1);

  const { data } = useProducts({ limit: 100 });
  const allProducts = data?.products ?? [];

  const filtered = useMemo(
    () =>
      category ? allProducts.filter((p) => p.category === category) : allProducts,
    [allProducts, category],
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE,
  );

  function handleCategory(next: ProductCategory | null) {
    setCategory(next);
    setPage(1);
  }

  return (
    <section className="border-b border-border pt-10 pb-section">
      <Container size="default">
        <div className="mb-2 flex items-end justify-between gap-4">
          <div>
            <h2 className="type-h3">Shop</h2>
            <p className="type-caption mb-1 text-muted-foreground">Take something home</p>
          </div>
          <Link
            to="/shop"
            className="type-body text-muted-foreground transition-colors hover:text-foreground"
          >
            Browse shop →
          </Link>
        </div>

        <HueBar src={hueBar} size="md" className="mb-6 mt-2" />

        <div className="mb-6 flex justify-center">
          <FilterButtons
            options={FILTER_OPTIONS}
            value={category}
            onChange={(v) => handleCategory(v as ProductCategory | null)}
            aria-label="Filter shop by category"
          />
        </div>

        {paginated.length === 0 ? (
          <p className="type-body text-muted-foreground">
            No products in this category yet.
          </p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-4 sm:gap-4 md:grid-cols-3">
  {paginated.map((p) => (
    <MiniProductCard
      key={p.id}
      product={p}
      fullProduct={p}
    />
  ))}
</div>


            {totalPages > 1 && (
              <div className="mt-10 flex items-center justify-center gap-1">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={safePage === 1}
                  className="type-caption rounded-md border border-border px-3 py-1.5 transition-colors hover:bg-muted disabled:opacity-40 disabled:hover:bg-transparent"
                  aria-label="Previous page"
                >
                  ← Prev
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPage(p)}
                    aria-label={`Page ${p}`}
                    aria-current={p === safePage ? 'page' : undefined}
                    className={`type-caption min-w-[2rem] rounded-md border px-2 py-1.5 transition-colors ${
                      p === safePage
                        ? 'border-foreground bg-foreground text-background'
                        : 'border-border hover:bg-muted'
                    }`}
                  >
                    {p}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={safePage === totalPages}
                  className="type-caption rounded-md border border-border px-3 py-1.5 transition-colors hover:bg-muted disabled:opacity-40 disabled:hover:bg-transparent"
                  aria-label="Next page"
                >
                  Next →
                </button>
              </div>
            )}
          </>
        )}
      </Container>
    </section>
  );
}