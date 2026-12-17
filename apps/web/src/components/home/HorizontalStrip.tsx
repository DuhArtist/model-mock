import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface HorizontalStripProps {
  children: ReactNode;
  /** Pixels scrolled per arrow click. */
  scrollAmount?: number;
}

/**
 * Horizontal scroll strip with desktop-only arrows.
 * - Arrows sit OUTSIDE the scroll viewport (left and right), no button chrome.
 * - Hidden below `md` (touch devices swipe naturally).
 * - Arrows only render when scrolling is possible in that direction.
 */
export function HorizontalStrip({
  children,
  scrollAmount = 400,
}: HorizontalStripProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    function update() {
      if (!el) return;
      setCanScrollLeft(el.scrollLeft > 4);
      setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
    }

    update();
    el.addEventListener('scroll', update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);

    return () => {
      el.removeEventListener('scroll', update);
      ro.disconnect();
    };
  }, []);

  function scrollBy(delta: number) {
    scrollRef.current?.scrollBy({ left: delta, behavior: 'smooth' });
  }

  return (
    <div className="flex items-center gap-2">
      {/* Left arrow — outside the viewport */}
      <button
        type="button"
        onClick={() => scrollBy(-scrollAmount)}
        aria-label="Scroll left"
        aria-hidden={!canScrollLeft}
        tabIndex={canScrollLeft ? 0 : -1}
        className={cn(
          'hidden shrink-0 items-center justify-center md:flex',
          'text-muted-foreground transition-opacity duration-200',
          'hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
          canScrollLeft ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
      >
        <ChevronLeft className="size-6" aria-hidden="true" />
      </button>

      {/* Scroll viewport */}
      <div
        ref={scrollRef}
        className="
          min-w-0 flex-1 overflow-x-auto pb-2
          [scrollbar-width:thin]
          [scrollbar-color:rgb(107_101_96/0.3)_transparent]
          [scroll-snap-type:x_mandatory]
        "
      >
        <div className="flex gap-4 [&>*]:shrink-0 [&>*]:[scroll-snap-align:start]">
          {children}
        </div>
      </div>

      {/* Right arrow — outside the viewport */}
      <button
        type="button"
        onClick={() => scrollBy(scrollAmount)}
        aria-label="Scroll right"
        aria-hidden={!canScrollRight}
        tabIndex={canScrollRight ? 0 : -1}
        className={cn(
          'hidden shrink-0 items-center justify-center md:flex',
          'text-muted-foreground transition-opacity duration-200',
          'hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
          canScrollRight ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
      >
        <ChevronRight className="size-6" aria-hidden="true" />
      </button>
    </div>
  );
}