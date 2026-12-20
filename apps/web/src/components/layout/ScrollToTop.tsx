import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Scrolls to the top of the page on every route change.
 *
 * React Router preserves the browser's scroll position across navigations —
 * so navigating from a scrolled page (e.g. the bottom of ArtDetail) to a
 * new page (ShopDetail) lands at the same offset. This resets it to 0 on
 * every pathname change.
 */
export function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname]);

  return null;
}