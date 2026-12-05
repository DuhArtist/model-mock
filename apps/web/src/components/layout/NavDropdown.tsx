import { useEffect, useRef, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';

interface NavDropdownProps {
  label: string;
  children: ReactNode;
}

/**
 * <details>-based dropdown for nav submenus.
 * - Native open/close (no state to reconcile)
 * - Closes on route change
 * - Closes on click outside
 * - Closes on Escape
 *
 * The trigger uses `type-caption-accent` so it matches the site's
 * accent color language — used uniformly by "Connect" and "Music Pages".
 */
export function NavDropdown({ label, children }: NavDropdownProps) {
  const ref = useRef<HTMLDetailsElement>(null);
  const location = useLocation();

  useEffect(() => {
    if (ref.current) ref.current.open = false;
  }, [location.pathname]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const onClick = (e: MouseEvent) => {
      if (!el.open) return;
      if (!el.contains(e.target as Node)) el.open = false;
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && el.open) el.open = false;
    };

    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  return (
    <details ref={ref} className="group/nav">
      <summary className="type-caption-accent flex cursor-pointer list-none items-center justify-between rounded-md px-3 py-1.5 transition-colors hover:text-foreground [&::-webkit-details-marker]:hidden">
        {label}
        <svg
          className="size-3 shrink-0 transition-transform group-open/nav:rotate-180"
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </summary>
      <div className="mt-1">{children}</div>
    </details>
  );
}