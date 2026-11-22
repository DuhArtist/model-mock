import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { productCategorySchema, type ProductCategory } from '@duhartist/shared';
import { useProducts } from '@/lib/queries/products';
import { Container } from '@/components/layout/Container';
import { ProductCard } from '@/components/shop/ProductCard';
import { FilterButtons } from './FilterButtons';

const FILTER_OPTIONS = [
  { value: null, label: 'All' },
  ...productCategorySchema.options.map((c) => ({
    value: c,
    label: c.charAt(0) + c.slice(1).toLowerCase(),
  })),
];

export function HomeShopStrip() {
  const [category, setCategory] = useState<ProductCategory | null>(null);
  const { data } = useProducts({});
  const allProducts = data?.products ?? [];

  const filtered = useMemo(
    () => (category ? allProducts.filter((p) => p.category === category) : allProducts),
    [allProducts, category],
  );

  return (
    <section className="py-section">
      <Container size="default">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="type-caption mb-2 text-muted-foreground">Shop</p>
            <h2 className="type-h2">Take something home</h2>
          </div>
          <Link
            to="/shop"
            className="type-body text-muted-foreground transition-colors hover:text-foreground"
          >
            Browse shop →
          </Link>
        </div>

        <div className="mb-6">
          <FilterButtons
            options={FILTER_OPTIONS}
            value={category}
            onChange={(v) => setCategory(v as ProductCategory | null)}
            aria-label="Filter shop by category"
          />
        </div>

        {filtered.length === 0 ? (
          <p className="type-body text-muted-foreground">
            No products in this category yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </Container>
    </section>
  );
}