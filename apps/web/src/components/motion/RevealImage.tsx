import { useInView } from '@/lib/useInView';

interface RevealImageProps {
  src: string;
  alt: string;
  className?: string;
  width?: number;
  height?: number;
  loading?: 'lazy' | 'eager';
  fetchpriority?: 'high' | 'low' | 'auto';
  /** Fade-only mode (no translateY). Use for aspect-locked tiles. */
  fadeOnly?: boolean;
}

export function RevealImage({
  src,
  alt,
  className = '',
  width,
  height,
  loading = 'lazy',
  fetchpriority,
  fadeOnly = false,
}: RevealImageProps) {
  const { ref, inView } = useInView<HTMLImageElement>();
  const base = fadeOnly ? 'reveal-fade' : 'reveal';

  return (
    <img
      ref={ref}
      src={src}
      alt={alt}
      width={width}
      height={height}
      loading={loading}
      {...(fetchpriority ? { fetchpriority } : {})}
      className={`${base} ${inView ? 'is-visible' : ''} ${className}`}
    />
  );
}