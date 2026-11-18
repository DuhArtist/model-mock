import { useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { useCartStore, selectItemCount } from '@/stores/cart.store';
import { CartDrawer } from '@/components/shop/CartDrawer';

const links = [
  { to: '/', label: 'Home', end: true },
  { to: '/music', label: 'Music' },
  { to: '/art', label: 'Art' },
  { to: '/shop', label: 'Shop' },
  { to: '/contact', label: 'Contact' },
  { to: '/about', label: 'About' },
];

export function Navbar() {
  const itemCount = useCartStore(selectItemCount);
  const [cartOpen, setCartOpen] = useState(false);

  return (
    <>
      <header className="border-b border-border bg-background/95 backdrop-blur sticky top-0 z-40">
        <div className="max-w-6xl mx-auto flex h-16 items-center justify-between px-6">
          <Link to="/" className="font-semibold tracking-tight text-lg">
            DuhArtist
          </Link>
          <nav className="hidden md:flex items-center gap-6">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  cn(
                    'text-sm transition-colors hover:text-foreground',
                    isActive
                      ? 'text-foreground font-medium'
                      : 'text-muted-foreground',
                  )
                }
              >
                {link.label}
              </NavLink>
            ))}
            <button
              onClick={() => setCartOpen(true)}
              className="relative rounded px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
              aria-label={`Open cart (${itemCount} items)`}
            >
              Cart
              {itemCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-foreground px-1 text-xs font-medium text-background">
                  {itemCount}
                </span>
              )}
            </button>
          </nav>
          <nav className="flex md:hidden items-center gap-3">
            {links.slice(0, 4).map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  cn(
                    'text-xs transition-colors',
                    isActive
                      ? 'text-foreground font-medium'
                      : 'text-muted-foreground',
                  )
                }
              >
                {link.label}
              </NavLink>
            ))}
            <button
              onClick={() => setCartOpen(true)}
              className="relative rounded p-1 text-xs text-muted-foreground hover:text-foreground"
              aria-label={`Open cart (${itemCount} items)`}
            >
              Cart
              {itemCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-foreground px-1 text-[10px] font-medium text-background">
                  {itemCount}
                </span>
              )}
            </button>
          </nav>
        </div>
      </header>
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </>
  );
}