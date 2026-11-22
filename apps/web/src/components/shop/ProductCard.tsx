import { Link } from 'react-router-dom';
import type { ProductWithVariants } from '@duhartist/shared';

interface Props {
  product: ProductWithVariants;
  priority?: boolean;
}

export function ProductCard({ product, priority = false }: Props) {
  const lowestPrice = product.variants.reduce<number | null>((min, v) => {
    const p = v.price ?? product.basePrice;
    if (min === null || p < min) return p;
    return min;
  }, null);
  const price = lowestPrice ?? product.basePrice;
  const variantCount = product.variants.length;

  return (
    <Link
      to={`/shop/${product.slug}`}
      className="group block overflow-hidden rounded-lg border border-border bg-card transition-colors hover:border-foreground/20 lift-on-hover"
    >
      <div className="aspect-square overflow-hidden bg-muted">
        {product.images[0] ? (
          <img
            src={product.images[0]}
            alt={product.name}
            loading={priority ? 'eager' : 'lazy'}
            {...(priority ? { fetchpriority: 'high' } : {})}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="type-caption flex h-full items-center justify-center text-muted-foreground">
            No image
          </div>
        )}
      </div>
      <div className="p-4">
        <h3 className="type-h4">{product.name}</h3>
        <p className="type-body mt-1 text-muted-foreground">
          ${(price / 100).toFixed(2)}
          {variantCount > 1 && (
            <span className="type-caption ml-2">
              · {variantCount} options
            </span>
          )}
        </p>
      </div>
    </Link>
  );
}