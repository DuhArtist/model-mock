import { useEffect, useState } from 'react';
import { useAuthStore } from '@/stores/auth.store';

/**
 * Content protection for the public site.
 *
 * What this does:
 *   - Blocks right-click ("Save image as…") on <img> elements
 *   - Blocks drag-to-desktop on <img> elements
 *   - Blurs the content when the tab loses focus (deters casual screenshots)
 *
 * What this does NOT do:
 *   - Prevent direct URL access (images are served from Cloudinary — public
 *     URLs are public by definition; that's a backend/storage policy)
 *   - Prevent screenshots via native OS tools (macOS screenshot, iOS screenshot)
 *   - Prevent anyone who opens DevTools
 *
 * This is a *friction* layer, not a security boundary.
 *
 * Admin bypass: if the logged-in user is ADMIN, everything is disabled.
 */
export function useContentProtection(): { blurred: boolean } {
  const user = useAuthStore((s) => s.user);
  const isAdmin = user?.role === 'ADMIN';
  const [blurred, setBlurred] = useState(false);

  useEffect(() => {
    if (isAdmin) return; // admin bypass — no listeners, no blur

    // ---- Right-click on images ----
    function onContextMenu(e: MouseEvent) {
  const target = e.target as HTMLElement | null;
  if (!target) return;

  // Direct hit on an image
  if (target.tagName === 'IMG') {
    e.preventDefault();
    return;
  }

  // Wrapper pattern: <div><img /></div> (RevealImage, etc.)
  // Only block when the wrapper contains exactly one child and it's an img —
  // this avoids blocking on <Link> containers that also hold title text.
  const onlyChild = target.children.length === 1 ? target.children[0] : null;
  if (onlyChild?.tagName === 'IMG') {
    e.preventDefault();
  }
}

    // ---- Drag start on images ----
    function onDragStart(e: DragEvent) {
      const target = e.target as HTMLElement | null;
      if (target && target.tagName === 'IMG') {
        e.preventDefault();
      }
    }

    // ---- Tab hidden / window unfocused → blur ----
    function onVisibility() {
      setBlurred(document.visibilityState === 'hidden');
    }
    function onBlur() {
      setBlurred(true);
    }
    function onFocus() {
      setBlurred(false);
    }

    document.addEventListener('contextmenu', onContextMenu);
    document.addEventListener('dragstart', onDragStart);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);

    return () => {
      document.removeEventListener('contextmenu', onContextMenu);
      document.removeEventListener('dragstart', onDragStart);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
    };
  }, [isAdmin]);

  return { blurred: isAdmin ? false : blurred };
}