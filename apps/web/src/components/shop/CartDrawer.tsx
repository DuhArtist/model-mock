import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  useCartStore,
  selectItemCount,
  MAX_QUANTITY,
} from '@/stores/cart.store';
import { useProducts } from '@/lib/queries/products';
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
}

export function CartDrawer({ open, onClose }: Props) {
  const items = useCartStore((s) => s.items);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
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
      return [
        {
          variantId: item.variantId,
          productId: item.productId,
          quantity: item.quantity,
          product,
          variant,
          unitPriceCents: variant.price ?? product.basePrice,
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
        className="fixed inset-0 z-40 bg-black/40"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className="fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col border-l border-border bg-background shadow-xl"
        role="dialog"
        aria-label="Cart"
      >
        <header className="flex items-center justify-between border-b border-border px-4 py-3">
          <h2 className="text-base font-medium">
            Cart{' '}
            {itemCount > 0 && (
              <span className="text-muted-foreground">({itemCount})</span>
            )}
          </h2>
          <button
            onClick={onClose}
            className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label="Close cart"
          >
            ✕
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-4 py-3">
          {items.length === 0 && (
            <p className="mt-6 text-sm text-muted-foreground">Your cart is empty.</p>
          )}

          {isLoading && items.length > 0 && (
            <p className="mt-6 text-sm text-muted-foreground">Loading…</p>
          )}

          <ul className="space-y-4">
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
                      <p className="text-sm font-medium">{line.product.name}</p>
                      {(line.variant.size || line.variant.color) && (
                        <p className="text-xs text-muted-foreground">
                          {[line.variant.size, line.variant.color]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      )}
                    </div>
                    <button
                      onClick={() => removeItem(line.variantId)}
                      className="text-xs text-muted-foreground hover:text-foreground"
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
                        className="px-2 py-1 text-sm hover:bg-muted"
                        aria-label="Decrease quantity"
                      >
                        −
                      </button>
                      <span className="min-w-[2ch] px-2 text-center text-sm">
                        {line.quantity}
                      </span>
                      <button
                        onClick={() =>
                          updateQuantity(line.variantId, line.quantity + 1)
                        }
                        disabled={line.quantity >= MAX_QUANTITY}
                        className="px-2 py-1 text-sm hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
                        aria-label="Increase quantity"
                      >
                        +
                      </button>
                    </div>
                    <p className="text-sm font-medium">
                      ${((line.unitPriceCents * line.quantity) / 100).toFixed(2)}
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          {missingCount > 0 && (
            <p className="mt-4 text-xs text-destructive">
              {missingCount} item{missingCount === 1 ? '' : 's'} in your cart are
              no longer available.
            </p>
          )}
        </div>

        <footer className="border-t border-border p-4">
          <div className="mb-3 flex justify-between text-sm">
            <span>Subtotal</span>
            <span className="font-medium">${(subtotalCents / 100).toFixed(2)}</span>
          </div>
          <Link
            to="/checkout"
            onClick={onClose}
            className={`block w-full rounded bg-foreground py-2 text-center text-sm font-medium text-background ${
              lines.length === 0 ? 'pointer-events-none opacity-50' : ''
            }`}
          >
            Checkout
          </Link>
          <p className="mt-2 text-center text-xs text-muted-foreground">
            Shipping & taxes calculated at checkout.
          </p>
        </footer>
      </aside>
    </>
  );
}