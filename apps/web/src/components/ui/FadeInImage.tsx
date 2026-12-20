import { useState } from 'react';
import { cn } from '@/lib/utils';

type FadeInImageProps = React.ImgHTMLAttributes<HTMLImageElement>;

/**
 * Image that fades in when it finishes loading instead of popping in.
 *
 * - Starts at opacity-0.
 * - On `onLoad` (fires once the image is decoded), transitions to opacity-100
 *   over 300ms.
 * - If the image is already cached and loads instantly, the transition is
 *   imperceptible (the opacity jumps quickly) — which is fine.
 * - Accepts all the usual <img> props (alt, loading, className, ...).
 */
export function FadeInImage({ className, onLoad, ...props }: FadeInImageProps) {
  const [loaded, setLoaded] = useState(false);

  return (
    <img
      {...props}
      onLoad={(e) => {
        setLoaded(true);
        onLoad?.(e);
      }}
      className={cn(
        'transition-opacity duration-300 ease-out',
        loaded ? 'opacity-100' : 'opacity-0',
        className,
      )}
    />
  );
}