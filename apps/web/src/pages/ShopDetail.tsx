import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { useProduct } from '@/lib/queries/products';
import {
  useCartStore,
  MAX_QUANTITY,
  selectQuantityFor,
} from '@/stores/cart.store';
import { Container } from '@/components/layout/Container';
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
      <Container size="default" className="py-section">
        <p className="type-body text-muted-foreground">Loading…</p>
      </Container>
    );
  }
  if (error || !product) {
    return (
      <Container size="default" className="py-section">
        <p className="type-body text-destructive">Product not found.</p>
        <Link to="/shop" className="type-body mt-4 inline-block underline">
          Back to shop
        </Link>
      </Container>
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
    <Container size="default" className="py-section">
      <Link
        to="/shop"
        className="type-body text-muted-foreground transition-colors hover:text-foreground"
      >
        ← Shop
      </Link>

      <div className="mt-6 grid grid-cols-1 gap-10 md:grid-cols-2">
        <div className="aspect-square overflow-hidden rounded-lg bg-muted">
          {product.images[0] ? (
            <img
              src={product.images[0]}
              alt={product.name}
              loading="eager"
              {...{ fetchpriority: 'high' }}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="type-caption flex h-full items-center justify-center text-muted-foreground">
              No image
            </div>
          )}
        </div>

        <div>
          <h1 className="type-h1">{product.name}</h1>
          <p className="type-body-lg mt-1">${(unitPrice / 100).toFixed(2)}</p>
          {product.description && (
            <p className="type-body mt-4 text-muted-foreground">
              {product.description}
            </p>
          )}

          {product.variants.length > 1 && (
            <div className="mt-6">
              <label className="type-caption">Options</label>
              <div className="mt-2 flex flex-wrap gap-2">
                {product.variants.map((v) => {
                  const disabled = !v.active || v.inventory === 0;
                  return (
                    <button
                      key={v.id}
                      onClick={() => setSelectedVariantId(v.id)}
                      disabled={disabled}
                      className={`type-caption rounded border px-3 py-1 transition-colors ${
                        v.id === selectedVariantId
                          ? 'border-foreground bg-foreground text-background'
                          : 'border-border text-foreground hover:border-foreground/40'
                      } ${disabled ? 'cursor-not-allowed opacity-40' : ''}`}
                    >
                      {variantLabel(v)}
                      {disabled && <span className="ml-1">(out)</span>}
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
              className="type-body w-full rounded bg-foreground py-3 font-medium text-background transition-colors hover:bg-foreground/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {outOfStock
                ? 'Out of stock'
                : atMax
                  ? `Max quantity (${MAX_QUANTITY}) reached`
                  : 'Add to cart'}
            </button>
            {inCartQty > 0 && (
              <p className="type-caption mt-2 text-center text-muted-foreground">
                {inCartQty} already in cart
              </p>
            )}
          </div>
        </div>
      </div>
    </Container>
  );
}