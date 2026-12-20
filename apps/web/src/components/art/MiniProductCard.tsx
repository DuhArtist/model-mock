import { Link } from 'react-router-dom';
import { useProductBySlug } from '@/lib/queries/products-admin';
import { useCartStore } from '@/stores/cart.store';
import { toast } from 'sonner';
import { computeSalePriceCents, type ProductWithVariants } from '@duhartist/shared';
import { FadeInImage } from '@/components/ui/FadeInImage';

interface ConnectedProduct {
  id: string;
  name: string;
  slug: string;
  category: 'APPAREL' | 'PRINT' | 'CANVAS' | 'DIGITAL' | 'NOVELTY';
  basePrice: number;
  images: string[];
  etsyUrl?: string | null;
  gumroadUrl?: string | null;
}

interface Props {
  /** Slim connected-product shape (from ArtDetail Mini-Store). */
  product: ConnectedProduct;
  /** Optional — full product data when already loaded (e.g. Home grid).
   *  When provided, skips the fetch. */
  fullProduct?: ProductWithVariants;
  priority?: boolean;
}

export function MiniProductCard({ product, fullProduct: fullProductProp, priority = false }: Props) {
  const { data: fetchedFull } = useProductBySlug(fullProductProp ? undefined : product.slug);
  const fullProduct = fullProductProp ?? fetchedFull?.product;

  const addItem = useCartStore((s) => s.addItem);

  const firstInStock = fullProduct?.variants.find(
    (v) => v.active && v.inventory > 0,
  );

  // Sale price — applies when the variant has no own price
  const salePrice = fullProduct ? computeSalePriceCents(fullProduct) : null;
  const hasSale = salePrice != null && firstInStock?.price == null;
  const displayPrice = hasSale
    ? salePrice!
    : firstInStock?.price ?? product.basePrice;

  function handleAdd() {
    if (!firstInStock || !fullProduct) return;
    addItem({
      variantId: firstInStock.id,
      productId: fullProduct.id,
      quantity: 1,
    });
    toast.success(`Added ${fullProduct.name} to cart`);
  }

  return (
    <div className="group flex flex-col overflow-hidden rounded-sm border border-border bg-card transition-colors hover:border-foreground/20">
      <Link to={`/shop/${product.slug}`} className="block">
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
            <div className="type-caption flex h-full items-center justify-center text-muted-foreground">
              No image
            </div>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-3">
        <Link to={`/shop/${product.slug}`} className="">
          <h4 className="type-h4 line-clamp-2">{product.name}</h4>
        </Link>
        <p className="type-body text-muted-foreground">
          {hasSale ? (
            <>
              <span className="line-through opacity-60">
                ${(product.basePrice / 100).toFixed(2)}
              </span>{' '}
              <span className="font-medium text-foreground">
                ${(displayPrice / 100).toFixed(2)}
              </span>
            </>
          ) : (
            <>${(displayPrice / 100).toFixed(2)}</>
          )}
        </p>

        <div className="mt-auto flex flex-col gap-2 pt-3">
          {!fullProduct && !fullProductProp ? (
            <button
              type="button"
              disabled
              className="type-caption w-full rounded-md border border-border px-3 py-1.5 text-muted-foreground"
            >
              Loading…
            </button>
          ) : firstInStock ? (
            <button
              type="button"
              onClick={handleAdd}
              className="type-caption w-full rounded-md border border-foreground/20 bg-brand-accent px-3 py-1.5 text-background"
            >
              Add to cart
            </button>
          ) : (
            <Link
              to={`/shop/${product.slug}`}
              className="type-caption block w-full rounded-md border border-border px-3 py-1.5 text-center"
            >
              View
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

export type { ConnectedProduct };