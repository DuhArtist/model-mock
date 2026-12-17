import { Container } from './Container';
import { HueBar } from './HueBar';
import type { ReactNode } from 'react';

interface PageHeaderProps {
  title: ReactNode;
  caption?: ReactNode;
  /** Per-page hue bar override (e.g., artwork.hueBarUrl). Falls back to default. */
  hueBarSrc?: string | null;
  /** Optional right-side actions (buttons, links). */
  actions?: ReactNode;
  /** 'default' = type-h2 title; 'display' = type-display (used by Home hero alt). */
  variant?: 'default' | 'display';
  /** Container size passthrough. */
  size?: 'narrow' | 'default' | 'wide';
  className?: string;
}

/**
 * Shared page header. Renders:
 *   1. Title (+ optional caption)
 *   2. Hue bar
 *
 * Used across Art, Music, Shop, About, Contact (P7–P11). For Home hero,
 * the Hero has its own treatment — see Hero.tsx for the inline hue bar.
 */
export function PageHeader({
  title,
  caption,
  hueBarSrc,
  actions,
  variant = 'default',
  size = 'default',
  className = '',
}: PageHeaderProps) {
  return (
    <div className={className}>
      <Container size={size}>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className={variant === 'display' ? 'type-display' : 'type-h2'}>
              {title}
            </h1>
            {caption && (
              <p className="type-caption mt-2 text-muted-foreground">{caption}</p>
            )}
          </div>
          {actions && <div className="flex items-center gap-3">{actions}</div>}
        </div>
        <HueBar src={hueBarSrc} className="mt-4" />
      </Container>
    </div>
  );
}