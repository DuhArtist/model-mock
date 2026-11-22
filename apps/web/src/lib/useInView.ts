import { useEffect, useRef, useState } from 'react';

interface Options {
  /** Fires when element is this many px into the viewport. Default: 100px. */
  rootMargin?: string;
  /** If true, fires only the first time; false means it fires on every entry. Default: true. */
  once?: boolean;
}

export function useInView<T extends Element>({
  rootMargin = '100px',
  once = true,
}: Options = {}) {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // If the browser doesn't support IO (rare), default to visible.
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setInView(true);
            if (once) observer.unobserve(entry.target);
          } else if (!once) {
            setInView(false);
          }
        }
      },
      { rootMargin, threshold: 0.01 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [rootMargin, once]);

  return { ref, inView };
}