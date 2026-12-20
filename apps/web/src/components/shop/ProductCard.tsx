import { Link } from 'react-router-dom';
import {
  computeSalePriceCents,
  type ProductWithVariants,
} from '@duhartist/shared';
import { FadeInImage } from '@/components/ui/FadeInImage';

interface Props {
  product: ProductWithVariants;
  priority?: boolean;
}

export function ProductCard({ product, priority = false }: Props) {
  const anyVariantHasOwnPrice = product.variants.some((v) => v.price != null);
  const lowestPrice = product.variants.reduce<number | null>((min, v) => {
    const p = v.price ?? product.basePrice;
    if (min === null || p < min) return p;
    return min;
  }, null);
  const regularPrice = lowestPrice ?? product.basePrice;
  const variantCount = product.variants.length;

  const saleBasePrice = computeSalePriceCents(product);
  const hasSale = saleBasePrice != null && !anyVariantHasOwnPrice;

  const displayPrice = hasSale ? saleBasePrice! : regularPrice;
  const pctOff = hasSale
    ? Math.round(((regularPrice - displayPrice) / regularPrice) * 100)
    : 0;

  return (
    <Link to={`/shop/${product.slug}`} className="group block">
      <div className="overflow-hidden bg-muted">
        {product.images[0] ? (
          <FadeInImage
            src={product.images[0]}
            alt={product.name}
            loading={priority ? 'eager' : 'lazy'}
            {...(priority ? { fetchpriority: 'high' } : {})}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="type-caption flex aspect-square items-center justify-center text-muted-foreground">
            No image
          </div>
        )}
      </div>
      <div className="mt-3 text-left">
        <h3 className="type-h4">{product.name}</h3>
        <p className="type-body mt-1 text-muted-foreground">
          {hasSale ? (
            <>
              <span className="line-through opacity-60">
                ${(regularPrice / 100).toFixed(2)}
              </span>{' '}
              <span className="font-medium text-foreground">
                ${(displayPrice / 100).toFixed(2)}
              </span>
              <span className="type-caption-sm ml-1 text-destructive">
                −{pctOff}%
              </span>
            </>
          ) : (
            <>${(regularPrice / 100).toFixed(2)}</>
          )}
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