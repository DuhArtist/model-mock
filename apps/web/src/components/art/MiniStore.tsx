import { Link } from 'react-router-dom';
import { MiniProductCard, type ConnectedProduct } from './MiniProductCard';

interface Props {
  products: ConnectedProduct[];
}

/**
 * Mini-Store section on Art Detail: grid of connected products with
 * quick-add, plus a CTA to the full shop.
 */
export function MiniStore({ products }: Props) {
  if (products.length === 0) return null;

  return (
    <section className="mt-12 border-t border-border pt-8">
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h2 className="type-h3">Mini-Store</h2>
          <p className="type-caption mt-1 text-muted-foreground">
            Take something home from this piece
          </p>
        </div>
        <Link
          to="/shop"
          className="type-caption-accent transition-colors hover:text-foreground"
        >
          Go to store →
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-4">
        {products.map((p, i) => (
          <MiniProductCard key={p.id} product={p} priority={i < 2} />
        ))}
      </div>
    </section>
  );
}