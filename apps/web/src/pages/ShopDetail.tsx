import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { useProduct } from '@/lib/queries/products';
import {
  useCartStore,
  MAX_QUANTITY,
  selectQuantityFor,
} from '@/stores/cart.store';
import type { ProductVariant } from '@duhartist/shared';

function variantLabel(v: ProductVariant): string {
  return [v.size, v.color].filter(Boolean).join(' · ') || 'One size';
}

export default function ShopDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { data, isLoading, error } = useProduct(slug);
  const product = data?.product;

  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
  const addItem = useCartStore((s) => s.addItem);

  useEffect(() => {
    if (!product || selectedVariantId) return;
    const firstAvailable =
      product.variants.find((v) => v.active && v.inventory > 0) ??
      product.variants.find((v) => v.active) ??
      product.variants[0];
    if (firstAvailable) setSelectedVariantId(firstAvailable.id);
  }, [product, selectedVariantId]);

  const selectedVariant =
    product?.variants.find((v) => v.id === selectedVariantId) ?? null;
  const inCartQty = useCartStore(selectQuantityFor(selectedVariantId ?? ''));

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-muted-foreground">
        Loading…
      </div>
    );
  }
  if (error || !product) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12">
        <p className="text-sm text-destructive">Product not found.</p>
        <Link to="/shop" className="mt-4 inline-block text-sm underline">
          Back to shop
        </Link>
      </div>
    );
  }

  const unitPrice = selectedVariant?.price ?? product.basePrice;
  const outOfStock =
    !selectedVariant || selectedVariant.inventory === 0 || !selectedVariant.active;
  const atMax = inCartQty >= MAX_QUANTITY;

  const handleAddToCart = () => {
    if (!selectedVariant) return;
    if (outOfStock) {
      toast.error('This option is out of stock.');
      return;
    }
    if (atMax) {
      toast.error(`You already have the max (${MAX_QUANTITY}) of this item in your cart.`);
      return;
    }
    addItem({
      variantId: selectedVariant.id,
      productId: product.id,
      quantity: 1,
    });
    toast.success('Added to cart');
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <Link to="/shop" className="text-sm text-muted-foreground hover:text-foreground">
        ← Shop
      </Link>

      <div className="mt-6 grid grid-cols-1 gap-10 md:grid-cols-2">
        <div className="aspect-square overflow-hidden rounded-lg bg-muted">
          {product.images[0] ? (
            <img
              src={product.images[0]}
              alt={product.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
              No image
            </div>
          )}
        </div>

        <div>
          <h1 className="text-2xl font-semibold">{product.name}</h1>
          <p className="mt-1 text-lg">${(unitPrice / 100).toFixed(2)}</p>
          {product.description && (
            <p className="mt-4 text-sm text-muted-foreground">{product.description}</p>
          )}

          {product.variants.length > 1 && (
            <div className="mt-6">
              <label className="text-sm font-medium">Options</label>
              <div className="mt-2 flex flex-wrap gap-2">
                {product.variants.map((v) => {
                  const disabled = !v.active || v.inventory === 0;
                  return (
                    <button
                      key={v.id}
                      onClick={() => setSelectedVariantId(v.id)}
                      disabled={disabled}
                      className={`rounded border px-3 py-1 text-sm ${
                        v.id === selectedVariantId
                          ? 'border-foreground bg-foreground text-background'
                          : 'border-border hover:border-foreground/40'
                      } ${disabled ? 'cursor-not-allowed opacity-40' : ''}`}
                    >
                      {variantLabel(v)}
                      {disabled && <span className="ml-1 text-xs">(out)</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="mt-8">
            <button
              onClick={handleAddToCart}
              disabled={outOfStock || atMax}
              className="w-full rounded bg-foreground py-3 text-sm font-medium text-background disabled:cursor-not-allowed disabled:opacity-50"
            >
              {outOfStock
                ? 'Out of stock'
                : atMax
                  ? `Max quantity (${MAX_QUANTITY}) reached`
                  : 'Add to cart'}
            </button>
            {inCartQty > 0 && (
              <p className="mt-2 text-center text-xs text-muted-foreground">
                {inCartQty} already in cart
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}