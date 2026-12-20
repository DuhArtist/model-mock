import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { useProduct } from '@/lib/queries/products';
import {
  useCartStore,
  MAX_QUANTITY,
  selectQuantityFor,
} from '@/stores/cart.store';
import { Container } from '@/components/layout/Container';
import { RichTextView } from '@/components/ui/RichTextView';
import { ExternalButtonLink } from '@/components/primitives/ButtonLink';
import { cloudinaryGrid } from '@/lib/cloudinary';
import { computeSalePriceCents } from '@duhartist/shared';
import type { ProductVariant } from '@duhartist/shared';
import { HorizontalStrip } from '@/components/home/HorizontalStrip';
import { FadeInImage } from '@/components/ui/FadeInImage';


function variantLabel(v: ProductVariant): string {
  return [v.size, v.color].filter(Boolean).join(' · ') || 'One size';
}

export default function ShopDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { data, isLoading, error } = useProduct(slug);
  const product = data?.product;
  console.log('[ShopDetail]', {
    slug,
    isLoading,
    hasError: !!error,
    errorMessage: error instanceof Error ? error.message : null,
    hasProduct: !!product,
  });

  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const addItem = useCartStore((s) => s.addItem);

  // Reset selection when the product changes (e.g. related product link)
  useEffect(() => {
    setSelectedVariantId(null);
    setQuantity(1);
    setActiveImageIndex(0);
  }, [product?.id]);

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

  const images = useMemo(() => product?.images ?? [], [product]);
  const activeImage = images[activeImageIndex] ?? images[0] ?? null;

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

  const isDigital = product.category === 'DIGITAL';
  const isPrint = product.category === 'PRINT';

  // ─── Stock rules ────────────────────────────────────────
  // - DIGITAL: never out of stock — the download is delivered via email
  // - PRINT:   out when inventoryCount <= 0 (single synthetic variant)
  // - APPAREL/CANVAS/NOVELTY: use the selected variant's stock
  const outOfStock = isDigital
    ? false
    : isPrint
      ? (product.inventoryCount ?? 0) <= 0 ||
        !selectedVariant ||
        !selectedVariant.active
      : !selectedVariant ||
        selectedVariant.inventory === 0 ||
        !selectedVariant.active;

  const salePrice = computeSalePriceCents(product);
  const hasSale = salePrice != null && selectedVariant?.price == null;
  const unitPrice = hasSale
    ? salePrice!
    : selectedVariant?.price ?? product.basePrice;

  const availableStock = isDigital
    ? MAX_QUANTITY
    : isPrint
      ? (product.inventoryCount ?? 0)
      : selectedVariant?.inventory ?? 0;

  const maxAddable = Math.max(
    0,
    Math.min(availableStock, MAX_QUANTITY - inCartQty),
  );
  const atMax = inCartQty >= MAX_QUANTITY;
  const clampedQuantity = Math.max(
    1,
    Math.min(quantity, Math.max(maxAddable, 1)),
  );

  const handleAddToCart = () => {
    if (outOfStock || !selectedVariant) {
      toast.error('This option is out of stock.');
      return;
    }
    if (atMax) {
      toast.error(
        `You already have the max (${MAX_QUANTITY}) of this item in your cart.`,
      );
      return;
    }
    addItem({
      variantId: selectedVariant.id,
      productId: product.id,
      quantity: clampedQuantity,
    });
    toast.success(
      clampedQuantity > 1 ? `Added ${clampedQuantity} to cart` : 'Added to cart',
    );
    setQuantity(1);
  };

  const related = product.relatedTo ?? [];

  return (
    <Container size="default" className="py-section">
      <Link
        to="/shop"
        className="type-body text-muted-foreground transition-colors hover:text-foreground"
      >
        ← Shop
      </Link>

      <div className="mt-6 grid grid-cols-1 gap-10 md:grid-cols-2">
        {/* Gallery — featured image + horizontal thumbs */}
        <div>
          <div className="overflow-hidden rounded-lg bg-muted">
            {activeImage ? (
              <FadeInImage
                src={activeImage}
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

          {images.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto">
              {images.map((url, index) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => setActiveImageIndex(index)}
                  aria-label={`View image ${index + 1}`}
                  aria-pressed={index === activeImageIndex}
                  className={`aspect-square w-16 shrink-0 overflow-hidden rounded bg-muted ring-1 transition-all ${
                    index === activeImageIndex
                      ? 'ring-foreground'
                      : 'ring-transparent hover:ring-border'
                  }`}
                >
                  <FadeInImage
                    src={cloudinaryGrid(url)}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info + purchase controls */}
        <div>
          <h1 className="type-h2">{product.name}</h1>
          {hasSale ? (
            <p className="type-body-md">
              <span className="line-through opacity-60">
                ${(product.basePrice / 100).toFixed(2)}
              </span>{' '}
              <span className="font-medium">
                ${(unitPrice / 100).toFixed(2)}
              </span>
              <span className="type-caption-sm ml-2 text-destructive">
                −{Math.round(((product.basePrice - unitPrice) / product.basePrice) * 100)}%
              </span>
            </p>
          ) : (
            <p className="type-body-md">${(unitPrice / 100).toFixed(2)}</p>
          )}

          {product.description && (
            <RichTextView
              html={product.description}
              className="type-body mt-4 text-muted-foreground"
            />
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

          {/* Add to cart + quantity selector */}
          <div className="mt-8">
            <button
              onClick={handleAddToCart}
              disabled={outOfStock || atMax || !selectedVariant}
              className="type-body w-full rounded bg-foreground py-3 font-medium text-background disabled:cursor-not-allowed disabled:opacity-50"
            >
              {outOfStock
                ? 'Out of stock'
                : atMax
                  ? `Max quantity (${MAX_QUANTITY}) reached`
                  : 'Add to cart'}
            </button>

            {!outOfStock && (
              <div className="mt-4 flex flex-col items-center gap-2">
                <label className="type-caption text-muted-foreground">Quantity</label>
                <div className="flex items-center rounded border border-border">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={clampedQuantity <= 1}
                    className="type-body px-3 py-1 text-foreground transition-colors hover:bg-muted disabled:opacity-40"
                  >
                    −
                  </button>
                  <span className="type-body w-10 text-center" aria-live="polite">
                    {clampedQuantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() =>
                      setQuantity((q) => Math.min(Math.max(maxAddable, 1), q + 1))
                    }
                    disabled={clampedQuantity >= Math.max(maxAddable, 1)}
                    className="type-body px-3 py-1 text-foreground transition-colors hover:bg-muted disabled:opacity-40"
                  >
                    +
                  </button>
                </div>
              </div>
            )}

            {inCartQty > 0 && (
              <p className="type-caption mt-2 text-center text-muted-foreground">
                {inCartQty} already in cart
              </p>
            )}
          </div>

          {/* Storefront links */}
          {(product.etsyUrl || product.gumroadUrl) && (
            <div className="mt-6">
              <p className="type-caption mb-2 text-muted-foreground">
                Also available at
              </p>
              <div className="flex flex-wrap gap-2">
                {product.etsyUrl && (
                  <ExternalButtonLink
                    href={product.etsyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="outline"
                    size="sm"
                  >
                    Etsy
                  </ExternalButtonLink>
                )}
                {product.gumroadUrl && (
                  <ExternalButtonLink
                    href={product.gumroadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="outline"
                    size="sm"
                  >
                    GumRoad
                  </ExternalButtonLink>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
      <section className="mt-16 border-t border-border pt-8">
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2 className="type-h3">Related Products</h2>
          <Link
            to="/shop"
            className="type-caption-accent"
          >
          View all →
        </Link>
        </div>
        <HorizontalStrip>
          {related.map((r) => (
          <Link
            key={r.id}
            to={`/shop/${r.slug ?? ''}`}
            className="group block w-[220px]"
            >
            <div className="overflow-hidden bg-muted">
              {r.images?.[0] ? (
                <FadeInImage
                  src={cloudinaryGrid(r.images[0])}
                  alt={r.name ?? ''}
                  loading="lazy"
                  className="h-full w-full object-cover rounded-sm"
                />
              ) : (
              <div className="type-caption flex h-full items-center justify-center text-muted-foreground">
                No image
              </div>
            )}
            </div>
            <h3 className="type-h5 mt-2">{r.name ?? 'Untitled'}</h3>
            <p className="type-caption mt-1 text-muted-foreground">
              ${((r.basePrice ?? 0) / 100).toFixed(2)}
            </p>
            </Link>
          ))}
        </HorizontalStrip>
      </section>
    )}
  </Container>
  );
}