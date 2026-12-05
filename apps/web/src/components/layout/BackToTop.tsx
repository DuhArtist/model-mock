import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';

/**
 * Floating "Back to top" button.
 *
 * - Hidden on /admin/* routes
 * - Appears after the user scrolls past `threshold` px
 * - Smooth-scrolls to the top
 * - Positioned bottom-right (cart button lives top-right, so no collision)
 */
export function BackToTop({ threshold = 400 }: { threshold?: number }) {
  const [visible, setVisible] = useState(false);
  const location = useLocation();

  const isAdmin = location.pathname.startsWith('/admin');

  useEffect(() => {
    function onScroll() {
      setVisible(window.scrollY > threshold);
    }
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [threshold]);

  if (isAdmin) return null;

  return (
    <button
      type="button"
      onClick={() =>
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }
      aria-label="Back to top"
      className={cn(
        'fixed bottom-6 right-6 z-40 flex size-11 items-center justify-center',
        'rounded-full bg-foreground text-background shadow-lg',
        'transition-opacity duration-300 ease-out',
        'hover:bg-foreground/90',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
        visible
          ? 'opacity-100 pointer-events-auto'
          : 'opacity-0 pointer-events-none',
      )}
      tabIndex={visible ? 0 : -1}
      aria-hidden={!visible}
    >
      <ArrowUp className="size-5" aria-hidden="true" />
    </button>
  );
}