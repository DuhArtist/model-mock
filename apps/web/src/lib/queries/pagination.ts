/**
 * Cursor-free offset pagination shape used by the list pages.
 * The API returns `{ items, meta: { page, limit, total, totalPages } }`.
 * One hook per resource (useArtworksInfinite, useMusicReleasesInfinite)
 * wraps the same pattern with TanStack Query's `useInfiniteQuery`.
 */
export const LIST_PAGE_SIZE = 24;