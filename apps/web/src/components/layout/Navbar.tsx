import { useEffect, useRef, useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import {
  Menu,
  X,
  Home,
  Image,
  Music,
  Store,
  Lock,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { NavDropdown } from './NavDropdown';
import { useAuthStore } from '@/stores/auth.store';

const NAV_ITEMS = [
  { to: '/', label: 'Feed', icon: Home, end: true },
  { to: '/art', label: 'Art', icon: Image, end: false },
  { to: '/music', label: 'Music', icon: Music, end: false },
  { to: '/shop', label: 'Shop', icon: Store, end: false },
] as const;

const CONNECT_ITEMS = [
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
] as const;

const MUSIC_PAGES = [
  { href: 'https://music.apple.com/us/artist/duhartist/6823661281', label: 'Apple Music' },
  { href: 'https://open.spotify.com/artist/0xCRtFacxE2e7dmghyhkqF', label: 'Spotify' },
  { href: 'https://bandcamp.com/', label: 'Bandcamp' },
  { href: 'https://music.youtube.com/channel/UCzx5JEsNH_1HNdgjYdnXpyg', label: 'YouTube' },
  { href: 'https://www.instagram.com/iamduhartist/', label: 'Instagram' }
] as const;

/**
 * Single submenu item used by both "Connect" and "Music Pages" so they
 * stay visually identical regardless of internal-link vs external-link.
 */
function NavSubmenuItem({
  to,
  href,
  children,
  onClick,
}: {
  to?: string;
  href?: string;
  children: React.ReactNode;
  onClick?: () => void;
}) {
  const baseClass =
    'type-body-sm flex items-center justify-between gap-1.5 rounded-md px-3 py-1.5 text-muted-foreground transition-colors hover:text-foreground';

  if (href) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={baseClass}
      >
        {children}
        <svg
          className="size-2.5 shrink-0 opacity-60"
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
          <polyline points="15 3 21 3 21 9" />
          <line x1="10" y1="14" x2="21" y2="3" />
        </svg>
      </a>
    );
  }

  return (
    <NavLink
      to={to!}
      onClick={onClick}
      className={({ isActive }) =>
        cn(
          baseClass,
          isActive && 'text-foreground font-medium',
        )
      }
    >
      {children}
    </NavLink>
  );
}

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const user = useAuthStore((s) => s.user);
  const isAdmin = user?.role === 'ADMIN';

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const drawer = document.getElementById('mobile-nav-drawer');
    const focusables = () =>
      Array.from(
        drawer?.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ) ?? [],
      );

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
        return;
      }
      if (e.key !== 'Tab') return;
      const els = focusables();
      const first = els[0];
      const last = els[els.length - 1];
      if (!first || !last) return;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKey);
      menuButtonRef.current?.focus();
    };
  }, [mobileOpen]);

  return (
    <>
      {/* ---------- Desktop sidebar ---------- */}
      <aside
        className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:flex lg:w-(--sidebar-width) lg:flex-col lg:border-r lg:border-border lg:bg-background"
        aria-label="Primary"
      >
        <div className="flex items-center border-b border-border px-4 py-4">
          <Link to="/" aria-label="DuhArtist — home">
            <img
              src="/brand/logo-wordmark-black.svg"
              alt="DuhArtist — love color"
              width={1200}
              height={300}
              className="h-6 w-auto"
            />
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-6" aria-label="Main">
          <ul className="space-y-0">
            {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    cn(
                      'type-caption-nav flex items-center gap-3 rounded-md px-3 py-1.5 transition-colors',
                      isActive
                        ? 'bg-muted font-medium text-foreground'
                        : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground',
                    )
                  }
                >
                  <Icon className="size-4 shrink-0" aria-hidden="true" />
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>

          {/* Connect + Music Pages submenus */}
          <div className="mt-4 space-y-1">
            <NavDropdown label="Connect">
              <ul className="space-y-0.5">
                {CONNECT_ITEMS.map((item) => (
                  <li key={item.label}>
                    <NavSubmenuItem to={item.to}>{item.label}</NavSubmenuItem>
                  </li>
                ))}
              </ul>
            </NavDropdown>

            <NavDropdown label="Music & Socials">
              <ul className="space-y-0.5">
                {MUSIC_PAGES.map((item) => (
                  <li key={item.label}>
                    <NavSubmenuItem href={item.href}>
                      {item.label}
                    </NavSubmenuItem>
                  </li>
                ))}
              </ul>
            </NavDropdown>

            {/* Admin toggle — only visible when logged in as ADMIN */}
            {isAdmin && (
              <NavLink
                to="/admin"
                className={({ isActive }) =>
                  cn(
                    'type-caption-nav mt-2 flex items-center gap-3 rounded-md px-3 py-1.5 transition-colors',
                    isActive
                      ? 'bg-muted font-medium text-foreground'
                      : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground',
                  )
                }
              >
                <Lock className="size-4 shrink-0" aria-hidden="true" />
                Admin
              </NavLink>
            )}
          </div>
        </nav>

        <div className="px-4 py-4">
          <p className="type-caption-sm text-muted-foreground">
            DuhArtist Creative Entity LLC.
          </p>
        </div>
      </aside>

      {/* ---------- Mobile top bar ---------- */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-background/95 px-(--spacing-gutter) backdrop-blur lg:hidden">
        <div className="flex items-center gap-2">
          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setMobileOpen(true)}
            className="rounded-md p-2 text-muted-foreground transition-colors hover:text-foreground"
            aria-label="Open menu"
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
          >
            <Menu className="size-5" aria-hidden="true" />
          </button>
          <Link to="/" aria-label="DuhArtist — home">
            <img
              src="/brand/logo-wordmark-black.svg"
              alt="DuhArtist — love color"
              width={1200}
              height={300}
              className="h-6 w-auto"
            />
          </Link>
        </div>
      </header>

            {/* ---------- Mobile drawer ---------- */}
      <div
        className={cn(
          'fixed inset-0 z-50 lg:hidden',
          mobileOpen ? 'pointer-events-auto' : 'pointer-events-none',
        )}
      >
        <div
          className={cn(
            'absolute inset-0 bg-black/50 transition-opacity duration-200',
            mobileOpen ? 'opacity-100' : 'opacity-0',
          )}
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
        <div
          id="mobile-nav-drawer"
          role="dialog"
          aria-modal="true"
          aria-labelledby="mobile-nav-title"
          aria-hidden={!mobileOpen}
          className={cn(
            'absolute inset-y-0 left-0 flex w-full max-w-xs flex-col bg-background shadow-(--shadow-drawer)',
            'transition-transform duration-[220ms] ease-out',
            mobileOpen ? 'translate-x-0' : '-translate-x-full',
          )}
        >
          <div className="flex h-16 items-center justify-between border-b border-border px-(--spacing-gutter)">
            <span id="mobile-nav-title" className="type-h3">Menu</span>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={() => setMobileOpen(false)}
              className="rounded-md p-2 text-muted-foreground transition-colors hover:text-foreground"
              aria-label="Close menu"
            >
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>
          <nav className="flex-1 overflow-y-auto px-3 py-6" aria-label="Main">
            <ul className="space-y-1">
              {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    end={end}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'type-body flex items-center gap-3 rounded-md px-3 py-2.5 transition-colors',
                        isActive
                          ? 'bg-muted font-medium text-foreground'
                          : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground',
                      )
                    }
                  >
                    <Icon className="size-4 shrink-0" aria-hidden="true" />
                    {label}
                  </NavLink>
                </li>
              ))}
            </ul>

            <div className="mt-6 space-y-1">
              <NavDropdown label="Connect">
                <ul className="space-y-0.5">
                  {CONNECT_ITEMS.map((item) => (
                    <li key={item.label}>
                      <NavSubmenuItem
                        to={item.to}
                        onClick={() => setMobileOpen(false)}
                      >
                        {item.label}
                      </NavSubmenuItem>
                    </li>
                  ))}
                </ul>
              </NavDropdown>

              <NavDropdown label="Music Pages">
                <ul className="space-y-0.5">
                  {MUSIC_PAGES.map((item) => (
                    <li key={item.label}>
                      <NavSubmenuItem href={item.href}>
                        {item.label}
                      </NavSubmenuItem>
                    </li>
                  ))}
                </ul>
              </NavDropdown>

              {isAdmin && (
                <NavLink
                  to="/admin"
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'type-body flex items-center gap-3 rounded-md px-3 py-2 transition-colors',
                      isActive
                        ? 'bg-muted font-medium text-foreground'
                        : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground',
                    )
                  }
                >
                  <Lock className="size-4 shrink-0" aria-hidden="true" />
                  Admin
                </NavLink>
              )}
            </div>
          </nav>
        </div>
      </div>
    </>
  );
}