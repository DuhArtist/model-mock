import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { useContentProtection } from '@/hooks/useContentProtection';

/**
 * Wraps <main> to apply the content-protection blur overlay and
 * a global CSS rule that disables native image drag + selection.
 *
 * Admin bypass is handled inside useContentProtection — when the user
 * is ADMIN, `blurred` is always false.
 */
export function ContentProtectionGate({ children }: { children: ReactNode }) {
  const { blurred } = useContentProtection();

  return (
    <>
      {/* Disable image drag/selection globally for the site */}
      <style>{`
        main img {
          user-select: none;
          -webkit-user-drag: none;
          -webkit-touch-callout: none;
        }
      `}</style>
      <div
        className={cn(
          'transition-[filter,opacity] duration-150',
          blurred && 'blur-xl opacity-50 pointer-events-none select-none',
        )}
        aria-hidden={blurred || undefined}
      >
        {children}
      </div>
    </>
  );
}