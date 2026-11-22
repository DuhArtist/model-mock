import { useState } from 'react';
import { ShoppingBag } from 'lucide-react';
import { useCartStore, selectItemCount } from '@/stores/cart.store';
import { CartDrawer } from '@/components/shop/CartDrawer';
import { CartBadge } from '@/components/motion/BadgeBump';

export function GlobalCartButton() {
  const [open, setOpen] = useState(false);
  const itemCount = useCartStore(selectItemCount);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed right-4 top-4 z-50 flex size-10 items-center justify-center rounded-full border border-border bg-background shadow-sm transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        aria-label={`Open cart (${itemCount} item${itemCount === 1 ? '' : 's'})`}
      >
        <ShoppingBag className="size-5 text-foreground" aria-hidden="true" />
        <CartBadge className="absolute -right-1 -top-1 inline-flex min-w-[1.15rem] items-center justify-center rounded-full bg-foreground px-1 text-[10px] font-semibold leading-none text-background" />
      </button>
      <CartDrawer open={open} onClose={() => setOpen(false)} />
    </>
  );
}