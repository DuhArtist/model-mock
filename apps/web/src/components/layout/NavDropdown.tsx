import { useEffect, useRef, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';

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
 * - Chevron rotates when open (via [open] selector)
 */
export function NavDropdown({ label, children }: NavDropdownProps) {
  const ref = useRef<HTMLDetailsElement>(null);
  const location = useLocation();

  // Close on route change
  useEffect(() => {
    if (ref.current) ref.current.open = false;
  }, [location.pathname]);

  // Close on click outside + Escape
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
      <summary className="type-caption flex cursor-pointer list-none items-center justify-between rounded-md px-3 py-1.5 text-muted-foreground transition-colors hover:text-foreground [&::-webkit-details-marker]:hidden">
        {label}
      </summary>
      <div className="mt-1">{children}</div>
    </details>
  );
}