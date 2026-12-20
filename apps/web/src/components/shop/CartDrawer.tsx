import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import {
  useCartStore,
  selectItemCount,
  MAX_QUANTITY,
} from '@/stores/cart.store';
import { useProducts } from '@/lib/queries/products';
import { ButtonLink } from '@/components/primitives/ButtonLink';
import { computeSalePriceCents } from '@duhartist/shared';
import type { ProductWithVariants, ProductVariant } from '@duhartist/shared';

interface Props {
  open: boolean;
  onClose: () => void;
}

interface ResolvedLine {
  variantId: string;
  productId: string;
  quantity: number;
  product: ProductWithVariants;
  variant: ProductVariant;
  unitPriceCents: number;
  regularUnitPriceCents: number;
}

export function CartDrawer({ open, onClose }: Props) {
  const items = useCartStore((s) => s.items);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const removeUnavailable = useCartStore((s) => s.removeUnavailable);
  const itemCount = useCartStore(selectItemCount);
  const { data, isLoading } = useProducts({ limit: 100 });

  const lines: ResolvedLine[] = useMemo(() => {
    if (!data) return [];
    const productById = new Map(data.products.map((p) => [p.id, p]));
    return items.flatMap((item) => {
      const product = productById.get(item.productId);
      if (!product) return [];
      const variant = product.variants.find((v) => v.id === item.variantId);
      if (!variant) return [];
      // Effective price: variant's own price wins; else sale on basePrice; else basePrice
      const regularUnitPriceCents = variant.price ?? product.basePrice;
      let unitPriceCents: number;
      if (variant.price != null) {
        unitPriceCents = variant.price;
      } else {
        const salePrice = computeSalePriceCents(product);
        unitPriceCents = salePrice ?? product.basePrice;
      }
      return [
        {
          variantId: item.variantId,
          productId: item.productId,
          quantity: item.quantity,
          product,
          variant,
          unitPriceCents,
          regularUnitPriceCents,
        },
      ];
    });
  }, [items, data]);

  const subtotalCents = lines.reduce(
    (sum, line) => sum + line.unitPriceCents * line.quantity,
    0,
  );
  const missingCount = items.length - lines.length;

  if (!open) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-black/40 overlay-enter"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className="fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col border-l border-border bg-background shadow-(--shadow-drawer) drawer-enter"
        role="dialog"
        aria-label="Cart"
      >
        <header className="flex items-center justify-between border-b border-border px-4 py-3">
          <h2 className="type-h4">
            Cart{itemCount > 0 && (
              <span className="type-caption ml-2 text-muted-foreground">
                ({itemCount})
              </span>
            )}
          </h2>
          <button
            onClick={onClose}
            className="rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            aria-label="Close cart"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-4 py-4">
          {items.length === 0 && (
            <div className="mt-8 text-center">
              <p className="type-body mb-4 text-muted-foreground">
                Your cart is empty.
              </p>
              <ButtonLink to="/shop" variant="outline" size="sm" onClick={onClose}>
                Browse shop
              </ButtonLink>
            </div>
          )}

          {isLoading && items.length > 0 && (
            <p className="type-body text-muted-foreground">Loading…</p>
          )}

          <ul className="space-y-5">
            {lines.map((line) => (
              <li key={line.variantId} className="flex gap-3">
                <div className="h-16 w-16 flex-shrink-0 overflow-hidden rounded bg-muted">
                  {line.product.images[0] && (
                    <img
                      src={line.product.images[0]}
                      alt={line.product.name}
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>
                <div className="flex flex-1 flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="type-h4">{line.product.name}</p>
                      {(line.variant.size || line.variant.color) && (
                        <p className="type-caption mt-0.5 text-muted-foreground">
                          {[line.variant.size, line.variant.color]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      )}
                    </div>
                    <button
                      onClick={() => removeItem(line.variantId)}
                      className="type-caption text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    >
                      Remove
                    </button>
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <div className="flex items-center rounded border border-border">
                      <button
                        onClick={() =>
                          updateQuantity(line.variantId, line.quantity - 1)
                        }
                        className="px-2 py-1 text-sm transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                        aria-label="Decrease quantity"
                      >
                        −
                      </button>
                      <span className="type-body min-w-[2ch] px-2 text-center">
                        {line.quantity}
                      </span>
                      <button
                        onClick={() =>
                          updateQuantity(line.variantId, line.quantity + 1)
                        }
                        disabled={line.quantity >= MAX_QUANTITY}
                        className="px-2 py-1 text-sm transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                        aria-label="Increase quantity"
                      >
                        +
                      </button>
                    </div>
                    <p className="type-body font-medium">
                      {line.regularUnitPriceCents !== line.unitPriceCents ? (
                        <>
                          <span className="line-through opacity-60">
                            ${((line.regularUnitPriceCents * line.quantity) / 100).toFixed(2)}
                          </span>{' '}
                          <span className="text-foreground">
                            ${((line.unitPriceCents * line.quantity) / 100).toFixed(2)}
                          </span>
                        </>
                      ) : (
                        <>${((line.unitPriceCents * line.quantity) / 100).toFixed(2)}</>
                      )}
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          {missingCount > 0 && (
            <div className="mt-4 rounded border border-destructive/40 bg-destructive/5 p-3">
              <p className="type-caption text-destructive">
                {missingCount} item{missingCount === 1 ? '' : 's'} in your cart are no longer available.
              </p>
              <button
                onClick={() => removeUnavailable(lines.map((l) => l.variantId))}
                className="type-caption mt-2 rounded border border-destructive/40 px-3 py-1 text-destructive transition-colors hover:bg-destructive/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Remove unavailable
              </button>
            </div>
          )}
        </div>

        <footer className="border-t border-border p-4">
          <div className="mb-3 flex justify-between">
            <span className="type-body">Subtotal</span>
            <span className="type-body font-medium">
              ${(subtotalCents / 100).toFixed(2)}
            </span>
          </div>
          {lines.length === 0 ? (
            <span className="type-body block w-full cursor-not-allowed rounded bg-foreground py-2 text-center font-medium text-background opacity-50">
              Checkout
            </span>
          ) : (
            <ButtonLink
              to="/checkout"
              onClick={onClose}
              className="w-full justify-center"
            >
              Checkout
            </ButtonLink>
          )}
          <p className="type-caption mt-2 text-center text-muted-foreground">
            Shipping & taxes calculated at checkout.
          </p>
        </footer>
      </aside>
    </>
  );
}