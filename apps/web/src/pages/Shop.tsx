import { useMemo, useState } from 'react';
import { productCategorySchema, type ProductCategory } from '@duhartist/shared';
import { useProducts } from '@/lib/queries/products';
import { ProductCard } from '@/components/shop/ProductCard';

export default function Shop() {
  const [category, setCategory] = useState<ProductCategory | undefined>();
  const { data, isLoading, error } = useProducts({ category });

  const categories = useMemo(() => productCategorySchema.options, []);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <h1 className="text-2xl font-semibold">Shop</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Prints, apparel, and small goods.
      </p>

      <div className="mt-6 flex flex-wrap gap-2">
        <button
          onClick={() => setCategory(undefined)}
          className={`rounded-full border px-3 py-1 text-xs ${
            category === undefined
              ? 'border-foreground bg-foreground text-background'
              : 'border-border text-muted-foreground hover:border-foreground/40'
          }`}
        >
          All
        </button>
        {categories.map((c) => (
          <button
            key={c}
            onClick={() => setCategory(c)}
            className={`rounded-full border px-3 py-1 text-xs ${
              category === c
                ? 'border-foreground bg-foreground text-background'
                : 'border-border text-muted-foreground hover:border-foreground/40'
            }`}
          >
            {c.charAt(0) + c.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      {isLoading && <p className="mt-12 text-sm text-muted-foreground">Loading…</p>}

      {error && (
        <p className="mt-12 text-sm text-destructive">
          Failed to load products. Please refresh.
        </p>
      )}

      {data && data.products.length === 0 && (
        <p className="mt-12 text-sm text-muted-foreground">
          Nothing here yet{category ? ` in ${category.toLowerCase()}` : ''}.
        </p>
      )}

      {data && data.products.length > 0 && (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {data.products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}