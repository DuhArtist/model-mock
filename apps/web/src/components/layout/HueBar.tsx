import { DEFAULT_HUE_BAR } from '@/lib/hueBars';

type HueBarSize = 'sm' | 'md' | 'lg';

interface HueBarProps {
  /** Defaults to the standard hue bar. Pass a per-item URL to override. */
  src?: string | null;
  /** Alt text — defaults to empty (decorative). */
  alt?: string;
  /** Preset height. Mobile is taller than desktop. Defaults to 'md'. */
  size?: HueBarSize;
  className?: string;
}

const SIZE_CLASSES: Record<HueBarSize, string> = {
  sm: 'max-h-16 md:max-h-10',
  md: 'max-h-24 md:max-h-12',
  lg: 'max-h-32 md:max-h-16',
};

export function HueBar({
  src,
  alt = '',
  size = 'md',
  className = '',
}: HueBarProps) {
  const resolved = src ?? DEFAULT_HUE_BAR;
  return (
    <div className={`w-45 ${className}`}>
      <img
        src={resolved}
        alt={alt}
        aria-hidden={alt === '' ? true : undefined}
        className={`h-auto ${SIZE_CLASSES[size]}`}
        loading="lazy"
      />
    </div>
  );
}