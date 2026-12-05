/**
 * Image loading priority helpers.
 *
 * Rule: the first N images in a grid/strip are eager + high-priority
 * (they're above the fold and drive LCP). Everything after is lazy.
 *
 * Usage:
 *   {items.map((item, i) => (
 *     <img
 *       src={...}
 *       {...imagePriority(i)}
 *       className="..."
 *     />
 *   ))}
 *
 * Default threshold of 6 matches our grid layouts (3-col × 2 rows).
 */
export interface ImagePriorityProps {
  loading: 'eager' | 'lazy';
  fetchpriority?: 'high';
}

export function imagePriority(
  index: number,
  threshold = 6,
): ImagePriorityProps {
  if (index < threshold) {
    return { loading: 'eager', fetchpriority: 'high' };
  }
  return { loading: 'lazy' };
}