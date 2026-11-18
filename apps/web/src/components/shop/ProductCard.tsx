import { Link } from 'react-router-dom';
import type { ProductWithVariants } from '@duhartist/shared';

interface Props {
  product: ProductWithVariants;
}

export function ProductCard({ product }: Props) {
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
      className="group block overflow-hidden rounded-lg border border-border bg-card transition hover:border-foreground/20"
    >
      <div className="aspect-square overflow-hidden bg-muted">
        {product.images[0] ? (
          <img
            src={product.images[0]}
            alt={product.name}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
            No image
          </div>
        )}
      </div>
      <div className="p-4">
        <h3 className="text-sm font-medium">{product.name}</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          ${(price / 100).toFixed(2)}
          {variantCount > 1 && (
            <span className="ml-2 text-xs">· {variantCount} options</span>
          )}
        </p>
      </div>
    </Link>
  );
}