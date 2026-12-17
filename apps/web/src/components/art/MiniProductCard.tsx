import { Link } from 'react-router-dom';
import { useProductBySlug } from '@/lib/queries/products-admin';
import { useCartStore } from '@/stores/cart.store';
import { toast } from 'sonner';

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
  product: ConnectedProduct;
  priority?: boolean;
}

/**
 * Mini product card for the Art Detail Mini-Store.
 *
 * Fetches the full product to find its first in-stock variant (the artwork
 * endpoint returns a slim product shape with no variants). Quick-add adds
 * that variant to the cart; if no variant is in stock, shows "View" instead.
 */
export function MiniProductCard({ product, priority = false }: Props) {
  const { data: fullProduct, isLoading } = useProductBySlug(product.slug);
  const addItem = useCartStore((s) => s.addItem);

  const firstInStock = fullProduct?.variants.find(
    (v) => v.active && v.inventory > 0,
  );

  const displayPrice = fullProduct
    ? (firstInStock?.price ?? product.basePrice)
    : product.basePrice;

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
        <div className="aspect-square overflow-hidden bg-muted">
          {product.images[0] ? (
            <img
              src={product.images[0]}
              alt={product.name}
              loading={priority ? 'eager' : 'lazy'}
              {...(priority ? { fetchpriority: 'high' } : {})}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="type-caption flex h-full items-center justify-center text-muted-foreground">
              No image
            </div>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-3">
        <Link to={`/shop/${product.slug}`} className="hover:underline">
          <h4 className="type-h4">{product.name}</h4>
        </Link>
        <p className="type-body mt-1 text-muted-foreground">
          ${(displayPrice / 100).toFixed(2)}
        </p>

        <div className="mt-3 flex flex-col gap-2">
          {isLoading ? (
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
              className="type-caption w-full rounded-md border border-foreground/20 bg-foreground px-3 py-1.5 text-background transition-colors hover:bg-foreground/90"
            >
              Add to cart
            </button>
          ) : (
            <Link
              to={`/shop/${product.slug}`}
              className="type-caption block w-full rounded-md border border-border px-3 py-1.5 text-center transition-colors hover:bg-muted"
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