/**
 * Cloudinary URL convention for DuhArtist (Phase 4).
 *
 * Source URLs arrive from the API as full `res.cloudinary.com/...` URLs.
 * We never build URLs from public_id on the client — we transform the
 * URL the API already gives us. Two transforms exist in the design:
 *
 *   - Hero / large:  c_scale,w_1600   (no crop, preserve aspect)
 *   - Grid / thumbs: c_scale,w_600    (no crop, preserve aspect)
 *
 * `c_scale` (not `c_fill`, not `c_thumb`) is the locked decision:
 * artwork must never be cropped. If a URL already contains a
 * `c_*` transform, this replaces it rather than stacking.
 */

const HERO_WIDTH = 1600;
const GRID_WIDTH = 600;

function withTransform(url: string, width: number): string {
  if (!url.includes('/image/upload/')) return url; // not a Cloudinary URL — leave it
  // Strip any existing c_*/w_*/q_*/f_* segment after /upload/
  return url.replace(
    /\/image\/upload\/(?:[^/]+\/)?/,
    `/image/upload/c_scale,w_${width},q_auto,f_auto/`,
  );
}

export const cloudinaryHero = (url: string) => withTransform(url, HERO_WIDTH);
export const cloudinaryGrid = (url: string) => withTransform(url, GRID_WIDTH);