import type { ReactNode } from 'react';

interface MasonryGridProps {
  children: ReactNode;
  /** 1 (mobile), 2 (sm), 3 (lg), 4 (xl) — defaults match 4.3's page grid rhythm */
  columns?: 2 | 3 | 4;
  className?: string;
}

/**
 * CSS-columns masonry. No JS, no library. Children must have
 * `break-inside-avoid` applied — the wrapper sets it via a descendant
 * selector so callers don't have to remember.
 *
 * Verified for CLS < 0.1: columns layout doesn't reflow on image load
 * IF the image has an aspect-ratio reserved. Callers should wrap images
 * in `aspect-[W/H]` or provide width/height. See ArtTile.
 */
export function MasonryGrid({ children, columns = 3, className = '' }: MasonryGridProps) {
  const colClass =
    columns === 2
      ? 'columns-1 sm:columns-2'
      : columns === 4
        ? 'columns-1 sm:columns-2 lg:columns-3 xl:columns-4'
        : 'columns-1 sm:columns-2 lg:columns-3';

  return (
    <div
      className={`${colClass} gap-6 [&>*]:mb-6 [&>*]:break-inside-avoid ${className}`}
    >
      {children}
    </div>
  );
}