import { Lock } from 'lucide-react';
import { ButtonLink } from '@/components/primitives/ButtonLink';

export function PaywallOverlay() {
  return (
    <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-background/40 backdrop-blur-md">
      <Lock className="size-6 text-foreground/70" aria-hidden="true" />
      <p className="type-caption text-foreground/80">Subscribers only</p>
      <ButtonLink to="/subscribe" className="rounded bg-foreground px-4 py-2 text-sm font-medium text-background">
        Subscribe to unlock
      </ButtonLink>
    </div>
  );
}