# DuhArtist — Design System

Companion to `CONVENTIONS.md`. This file documents the Phase 4 design system as shipped. When it and `CONVENTIONS.md` disagree on duplicates, **`CONVENTIONS.md` (single source of truth) wins**.

## Status

- [x] 4.1 — Design tokens & Tailwind theme
- [x] 4.2 — Typography system
- [x] 4.3 — Layout shell (Navbar / Footer / Container)
- [x] 4.4 — Home page
- [x] 4.5 — Public page redesigns (Art / Music / Shop / About / Contact)
- [x] 4.6 — Motion & micro-interactions
- [x] 4.7 — Admin shell redesign (light touch)
- [x] 4.8 — Accessibility & performance pass — tsc clean, skip link, focus trap, aria-describedby, badge contrast, hero responsive `srcSet`, logo SVGO, route-level code splitting. Production Lighthouse `/`: **Perf 86, A11y 96** (one violation remaining → Phase 5.1)
- [x] 4.9 — Documentation (this file)
- [x] 4.10 — Deploy verification (Railway build order confirmed, Vercel SPA rewrite confirmed, 7 public pages spot-checked, test purchase + webhook idempotency + admin smoke pass)

**Phase 4 is COMPLETE.** Open item: A11y `/` 96 → 100 and Perf 86 → 90+ (Phase 5.1).

## Locked decisions

- **Hero sidebar:** vertical (desktop sidebar, top bar on mobile).
- **Artwork grid:** masonry (CSS columns), Cloudinary `c_scale,w_<n>` URLs (no crop), portrait-first.
- **`<Button asChild>`:** banned. Use `ButtonLink` (internal) or `ExternalButtonLink` (external) from `components/primitives/ButtonLink.tsx`.
- **Motion:** CSS-first + `useInView` IntersectionObserver hook. No Framer Motion. Global `prefers-reduced-motion` kill switch.
- **shadcn primitives in `components/ui/` are not edited** except where a documented fix requires it.
- **Dark mode:** the `.dark` class exists in `index.css` but no toggle is wired. Brand tokens are light-only.
- **Cart button:** a global fixed-position element (`GlobalCartButton`, top-right of viewport) — **not** part of the Navbar tree. Opens `CartDrawer`.
- **Brand hexes are placeholders** — see "Placeholders" below.
- **Route-level code splitting:** all `pages/*` are `React.lazy`; `Shell`, `ProtectedRoute`, `AdminShell` are eager. `Suspense fallback={null}`.

## Placeholders (must resolve before launch)

- **Brand colors.** `#1a1a1a` / `#faf7f2` / `#c8553d` / `#6b6560` / `#e5e0d8` are structurally correct but not brand-final. Swap in `apps/web/src/index.css` `@theme static` block.
- **Contrast note.** `#c8553d` on white is ~4.0:1 — fails WCAG AA for normal text (needs 4.5:1). Currently used only as a token; the cart badge was changed to `bg-foreground` in 4.8 to sidestep this. Any future `text-brand-accent` on a light background needs a darker accent or a size/boldness increase. Confirm at the brand pass.
- **Hero background.** `/brand/hero-bg.png` (3300×5100 portrait, 12.67 MB source) is a placeholder image. WebP variants shipped in 4.8 (`hero-bg.webp` 1600w 232 KB, `hero-bg-800.webp` ~70 KB, `hero-bg-1200.webp` ~150 KB). **A real landscape hero source is TBD** — the current portrait image is cropped to fit the landscape hero band via `object-cover`. Do not swap without regenerating the srcset variants.

## Tokens

Declared in `apps/web/src/index.css` under `@theme static`. Consumed as Tailwind utilities (`bg-brand-ink`, `p-gutter`, `max-w-(--container-max)`, `shadow-card`, etc.).

### Colors

| Token | Value | Use |
|---|---|---|
| `--color-brand-ink` | `#1a1a1a` *(placeholder)* | Primary text, near-black |
| `--color-brand-paper` | `#faf7f2` *(placeholder)* | Page background |
| `--color-brand-accent` | `#c8553d` *(placeholder)* | CTA, highlight |
| `--color-brand-accent-foreground` | `#ffffff` | Text on accent |
| `--color-brand-muted` | `#6b6560` *(placeholder)* | Secondary text |
| `--color-brand-line` | `#e5e0d8` *(placeholder)* | Hairlines, borders |

Also inherits all shadcn tokens (`--background`, `--foreground`, `--primary`, `--muted`, `--border`, `--ring`, `--destructive`, `--card`, `--popover`, `--accent`, `--secondary`, plus the `sidebar-*` and `chart-*` families). Those are not re-declared here; see `index.css` `:root` / `.dark`.

### Typography

Loaded via `@fontsource` in `main.tsx` — self-hosted, no `<link>`, no Google Fonts.

| Token | Value | Source |
|---|---|---|
| `--font-sans` | `"Archivo", sans-serif` | `@fontsource/archivo` (300/400/500/700) |
| `--font-display` | `"DM Serif Display", serif` | `@fontsource/dm-serif-display` (400 only) |
| `--font-heading` | `var(--font-display)` | — |

**DM Serif Display has only weight 400.** The `type-display`/`type-h1`/`type-h2`/`type-h3` classes force `font-weight: 400` to prevent synthetic bold. Do not remove.

### Type scale

Utility classes in `index.css` under `@layer utilities`:

| Class | Font | Size (fluid) | Line height | Tracking | Use |
|---|---|---|---|---|---|
| `type-display` | DM Serif Display 400 | `clamp(2.5rem, 6vw + 1rem, 4.5rem)` (40→72px) | 1.05 | −0.02em | Home hero title, 404 title |
| `type-h1` | DM Serif Display 400 | `clamp(2rem, 4vw + 0.75rem, 3rem)` (32→48px) | 1.1 | −0.015em | Page title (About, Contact, DuhGallery, Music, release title) |
| `type-h2` | DM Serif Display 400 | `clamp(1.5rem, 2.5vw + 0.5rem, 2.25rem)` (24→36px) | 1.2 | −0.01em | Section heading |
| `type-h3` | DM Serif Display 400 | `clamp(1.25rem, 1.5vw + 0.5rem, 1.625rem)` (20→26px) | 1.25 | — | Tile title (Music strip, ArtTile) |
| `type-h4` | Archivo 500 | `1rem` (16px) | 1.4 | −0.005em | Small tile title (Art grid tiles, HomeArtStrip, cart drawer item names) |
| `type-body` | Archivo 400 | `1rem` (16px) | 1.65 | — | Body copy |
| `type-body-lg` | Archivo 400 | `1.125rem` (18px) | 1.6 | — | Lead paragraphs (Home hero, page intros) |
| `type-caption` | Archivo 600 | `0.65rem` (≈10.4px) | 1.4 | 0.06em, uppercase, `opacity: 0.7` | Metadata, labels, filter buttons, error messages |

Fluid sizing via `clamp()` — no breakpoint duplication. Verify at 375/768/1440.

### Spacing

| Token | Value | Use |
|---|---|---|
| `--spacing-gutter` | `1.5rem` (24px) | Page horizontal padding (via `Container`) |
| `--spacing-section` | `4rem` (64px) | Between page sections (`py-section`) |
| `--spacing-section-lg` | `6rem` (96px) | Hero / major breaks (`py-section-lg`) |

### Radii

Inherited from shadcn `@theme inline`, computed from `--radius: 0.625rem`. Use `rounded-sm/md/lg/xl/2xl/3xl/4xl/full`. **Do not redefine.** Admin uses these too via shadcn primitives.

### Shadows

| Token | Value | Use |
|---|---|---|
| `--shadow-card` | `0 1px 2px rgb(26 26 26 / 0.04), 0 4px 12px rgb(26 26 26 / 0.06)` | Cards at rest (Music spotlight cover, hero gallery tiles) |
| `--shadow-card-hover` | `0 2px 4px rgb(26 26 26 / 0.06), 0 8px 24px rgb(26 26 26 / 0.10)` | `.lift-on-hover` on pointer-fine |
| `--shadow-drawer` | `-8px 0 32px rgb(26 26 26 / 0.12)` | Cart drawer, mobile nav drawer |

### Layout primitives

| Token | Value | Use |
|---|---|---|
| `--sidebar-width` | `14rem` (224px) | Desktop vertical nav (public + admin); `lg:pl-(--sidebar-width)` on `<main>` and `<footer>` |
| `--container-max` | `80rem` (1280px) | Page content max width (via `Container size="default"`) |

## Component inventory

All paths relative to `apps/web/src/`.

### Layout

- **`components/layout/Shell.tsx`** — root layout. `min-h-screen flex flex-col`, skip-link, `GlobalCartButton`, `Navbar`, `<main>` with `PageFade` inside, `Footer`.
- **`components/layout/Navbar.tsx`** — desktop fixed sidebar (≥ `lg`) with logo wordmark + nav items + Connect/Music Pages dropdowns + copyright. Mobile: sticky top bar with hamburger left + logo, drawer on right. Drawer has focus trap, Escape-to-close, focus-return-to-trigger.
- **`components/layout/Footer.tsx`** — newsletter form + copyright ("DuhArtist Creative Entity LLC.") + About/Contact links. `lg:pl-(--sidebar-width)`.
- **`components/layout/Container.tsx`** — width + gutter primitive. `size="narrow"` (max-w-3xl) / `"default"` (max-w-(--container-max)) / `"wide"` (max-w-none). All variants use `mx-auto w-full`.
- **`components/layout/GlobalCartButton.tsx`** — fixed top-right circular button. Shows `CartBadge`. Opens `CartDrawer`.
- **`components/layout/NavDropdown.tsx`** — `<details>`-based dropdown. Closes on route change, outside click, Escape. Chevron rotates via `group-open/nav`.

### Primitives

- **`components/primitives/ButtonLink.tsx`** — `ButtonLink` (internal `<Link>`) and `ExternalButtonLink` (external `<a>`). Variants: default / outline / ghost / destructive. Sizes: default / sm / lg / icon. **The permanent replacement for `<Button asChild>`.**

### Motion

- **`components/motion/PageFade.tsx`** — wraps `<Outlet>` in `Shell.tsx`. Fades page content in on route mount (keyed by `location.pathname`).
- **`components/motion/RevealImage.tsx`** — `<img>` with IntersectionObserver fade-in. Props: `src`, `alt`, `className`, `loading`, `fetchpriority`, `fadeOnly` (fade only, no `translateY` — for aspect-locked tiles).
- **`components/motion/BadgeBump.tsx`** — exports `CartBadge`. Reads `useCartStore(selectItemCount)`, animates scale on count change.

### Home

- **`components/home/Hero.tsx`** — dark hero band. `bg-foreground/60` veil over `/brand/hero-bg.webp` (real `<img loading="eager" fetchpriority="high">`, `srcSet` 800/1200/1600, `sizes="(max-width: 768px) 100vw, 50vw"`, `width={1600} height={2473}`), white wordmark `<h1>`, copy + 2 CTAs, 3-image gallery right (`hidden md:grid`).
- **`components/home/HomeArtStrip.tsx`** — "Recent art" horizontal strip. Collection filters, Pin-ups default (no "All"). `HorizontalStrip` with 260px tiles.
- **`components/home/HomeMusicStrip.tsx`** — spotlight release block + mini-divider + type filters + `HorizontalStrip` with 220px tiles.
- **`components/home/HomeShopStrip.tsx`** — "Take something home" grid + category filters.
- **`components/home/FilterButtons.tsx`** — shared pill filter primitive. `aria-pressed`, `focus-visible:ring-2`.
- **`components/home/HorizontalStrip.tsx`** — `overflow-x-auto`, `scroll-snap-type: x mandatory`, muted `scrollbar-color` + `::-webkit-scrollbar` (6px). No gutter bleed.

### Art

- **`components/art/MasonryGrid.tsx`** — CSS columns wrapper for `/art`. `columns-1 sm:columns-3 xl:columns-4`, `[&>*]:mb-6 [&>*]:break-inside-avoid`.
- **`components/art/ArtTile.tsx`** — artwork tile with `cloudinaryGrid` image. Used on `/music/:slug` companions, not on `/art` itself (Art.tsx inlines its tiles).

### Shop

- **`components/shop/ProductCard.tsx`** — grid card. `aspect-square` image, `type-h4` title, `type-body` price, `type-caption` variant count. `priority` prop for above-fold eager images.
- **`components/shop/CartDrawer.tsx`** — right-side drawer, `drawer-enter` slide-in, `--shadow-drawer`. Item rows with qty controls, subtotal, checkout `ButtonLink`. Behavior unchanged from Phase 3; styling updated to type scale.

### Pages (public)

- **`pages/Home.tsx`** — Hero + HomeArtStrip + HomeMusicStrip + HomeShopStrip. No newsletter section (removed 4.4 revision).
- **`pages/Art.tsx`** — `DuhGallery` h1 + active-label caption + `FilterButtons` (Pin-ups/Flower Girls/Subtles/Collaboratives — no "All") + masonry columns + "Load more". URL param `?collection=<slug>`; default `pin-ups`.
- **`pages/ArtDetail.tsx`** — image left, info right, "Sounds like" companion card. Uses `Container size="default"`.
- **`pages/Music.tsx`** — spotlight release + mini-divider + type filters (All/Singles/EPs/Albums/Mixtapes) + per-type `HorizontalStrip` sections. "FEATURE"/"APPEARANCE" filtered out of strips.
- **`pages/MusicDetail.tsx`** — `cloudinaryHero` cover + streaming icon chips + tracklist with audio play/pause per row + companions masonry.
- **`pages/Shop.tsx`** — `FilterButtons` (All + product categories) + grid of `ProductCard` + "Load more".
- **`pages/ShopDetail.tsx`** — image left, name/price/description/options/add-to-cart right. Variant picker, stock awareness.
- **`pages/About.tsx`** — two prose paragraphs + "Get in touch" `ButtonLink`.
- **`pages/Contact.tsx`** — form (name/email/subject/message) with `aria-invalid` + `aria-describedby` on inputs, `type-caption` errors, submit `<Button>`, "Or email directly at hello@duhartist.com" line.
- **`pages/NotFound.tsx`** — `type-display` title + body + "Browse art" + "Back home" `ButtonLink`s.

### Admin (Phase 4.7 scope)

- **`components/admin/AdminShell.tsx`** — sidebar (`w-(--sidebar-width)`) with logo wordmark + "Admin" caption + nav (`type-body`) + Back to site + copyright. Top bar with user email + Log out. `<main>` renders `<Outlet>`. **Pages inside are unchanged from Phase 3** — Phase 5.6 restyles them.
- **`pages/admin/AdminLogin.tsx`** — `Card` with raw `<input>` for email/password (shadcn ref bug workaround), `type-caption` errors, `aria-invalid` + `aria-describedby` linkage, `<Button>` submit. Same behavior as Phase 3.
- **`pages/admin/AdminDashboard.tsx`**, **`AdminProducts.tsx`**, **`AdminOrders.tsx`**, **`AdminOrderDetail.tsx`**, **`AdminArtworks.tsx`**, **`AdminMusic.tsx`** — unchanged. **Phase 5.6 territory.**

## Responsive breakpoints

Tailwind v4 defaults, used consistently:

| Breakpoint | Min width | Layout behavior |
|---|---|---|
| (base) | 0 | Single column. Mobile top bar. Home hero: no gallery. Art: 1 column. |
| `sm` | 640px | 2-col grids (Home strips, Music companion grid, Shop grid). Art: 3 columns. Hero CTAs wrap. |
| `md` | 768px | Home hero shows gallery (2-col split). MusicDetail 2-col (cover + info). Contact/About still narrow. |
| `lg` | 1024px | **Sidebar appears** (`lg:fixed lg:w-(--sidebar-width)`). `<main>` and `<footer>` get `lg:pl-(--sidebar-width)`. Mobile top bar hides. Shop grid: 3 columns. |
| `xl` | 1280px | Art masonry: 4 columns. |

**Container:** `max-w-(--container-max)` (1280px) at all widths; shrinks below via `w-full`. `size="wide"` (Art page) uses `max-w-none` for full-bleed masonry. `size="narrow"` (About, Contact) uses `max-w-3xl`.

**Fluid typography** via `clamp()` means type scale does not jump at breakpoints — it interpolates. Verify `type-display` at 375 (≈40px) and 1440 (≈72px).

## Motion rules

All motion is CSS-first, gated by `@media (prefers-reduced-motion: reduce)` in `index.css`. No Framer Motion. One JS primitive: `useInView` (IntersectionObserver).

### Animations

| Name | Duration / easing | Trigger | Notes |
|---|---|---|---|
| `page-fade` | 180ms ease-out | Route mount | `PageFade` keyed by `pathname` — replays on every navigation |
| `reveal` | 400ms ease-out | Enter viewport (100px rootMargin) | Opacity 0 → 1 + `translateY(4px)` → 0 |
| `reveal-fade` | 400ms ease-out | Enter viewport | Opacity only (for aspect-locked tiles) |
| `badge-bump` | 320ms cubic-bezier(0.34, 1.56, 0.64, 1) | Count change | Scale 1 → 1.35 → 1 |
| `drawer-in` | 220ms cubic-bezier(0.22, 1, 0.36, 1) | Drawer mount | `translateX(100%)` → 0 |
| `overlay-in` | 180ms ease-out | Overlay mount | Opacity 0 → 1 |
| `lift-on-hover` | 200ms ease-out | Hover (pointer-fine only) | `translateY(-2px)` + `--shadow-card-hover` |

### Rules

- **`prefers-reduced-motion: reduce` suppresses everything.** Global `*{animation-duration:0.01ms!important}` block at the end of `index.css`.
- **No parallax, no scroll-linked transforms, no auto-playing videos, no ambient loops.** Motion is a state transition, not decoration.
- **Hover effects gated by `@media (hover: hover) and (pointer: fine)`.** Touch users see color transitions only (not lift, not shadow).
- **Drawer close is instant.** No slide-out animation. Intentional — dismissal should feel immediate.
- **Images reveal on scroll but never delay content.** `reveal` fades in the image as it enters; content behind it is already laid out (CLS = 0 via `aspect-[3/4]` wrappers or intrinsic dimensions).
- **Page fade is fade-in only.** No crossfade between routes. The old page unmounts, the new one fades in. This is the correct pattern for React Router v6 without `AnimatePresence`.

### What is NOT animated

- Nav links (color change only)
- Product cards on `/shop` grid (color change only — `lift-on-hover` was considered but not applied; grid cards are large and lift felt heavy)
- Filter button presses (color + border change only)
- Table rows in admin (no row animations)
- `<input>` focus rings (instant, `focus-visible:ring-*` is a state not an animation)

## Cloudinary URL conventions

**Artworks never crop.** All artwork URLs go through `apps/web/src/lib/cloudinary.ts`.

### API

```ts
import { cloudinaryHero, cloudinaryGrid } from '@/lib/cloudinary';

cloudinaryHero(url)   // → c_scale,w_1600,q_auto,f_auto
cloudinaryGrid(url)   // → c_scale,w_600,q_auto,f_auto
```

### Where each is used

- **Hero gallery strip:** `cloudinaryHero` at first-row tiles (larger render size), `cloudinaryGrid` at grid tiles.
- **Artwork grid (masonry):** `cloudinaryGrid` at all tiles.
- **Home art strip:** `cloudinaryGrid`. Home music strip: raw `coverImage` (album art can crop).
- **MusicDetail cover:** `cloudinaryHero`. MusicDetail companions: `cloudinaryGrid`.
- **Product images:** existing Cloudinary URLs are fine (square-ish thumbs OK for products — the "no crop" rule applies to *artworks*).

### Rules

- URLs use `c_scale,w_<n>,q_auto,f_auto` — **not** `c_fill`, **not** `ar_*`, **not** `c_pad`, **not** `b_*`. Preserve the source aspect ratio; never pad.
- **Server-side compression is a Cloudinary feature.** `q_auto,f_auto` handles WebP/AVIF + quality. Don't manually re-encode artwork images; change the URL, not the asset.
- **`apps/web/src/lib/cloudinary.ts` is the only place that builds these URLs.** Both exports strip any existing `c_*/w_*/q_*/f_*` segment before inserting the target transform. Do not inline Cloudinary transform strings in components.
- **Artwork source aspect ratio is preserved end-to-end.** The WordPress migration stored `imageUrl` at source dimensions (portrait, varies per piece). `cloudinaryGrid`/`cloudinaryHero` scale by width only; height follows the source ratio. The masonry layout depends on this — do not introduce a transform that forces height.


## Image priority

- Above-fold / LCP candidates: `loading="eager"` + `fetchpriority="high"`.
- Everything else: `loading="lazy"`.
- On `/art`, first 6 tiles eager; remainder lazy. On `/shop`, first 3 eager. On Home, hero bg + first hero tile eager, strip tiles lazy.
- `fetchpriority` **must be passed via spread** (`{...{ fetchpriority: 'high' }}` or `{...(cond ? { fetchpriority: 'high' } : {})}`), never as a direct JSX attribute. React's TS types don't accept lowercase `fetchpriority` as a direct prop; the spread bypasses the check and React still renders the lowercase DOM attribute.
- **Eager priority has a ceiling.** Eager-loading the first N tiles improves LCP but competes with the browser's own heuristics. On `/art` with 14 items, 6 is the practical ceiling; beyond that, downloads contend and delay the LCP image. On `/shop` with 3 items, all 3 eager is fine. Don't eager everything.

## Responsive images (hero)

- **Hero `<img>` uses `srcSet` + `sizes`.** `/brand/hero-bg.webp` (1600w, 232 KB) is the largest variant; `hero-bg-1200.webp` (~150 KB) and `hero-bg-800.webp` (~70 KB) are the smaller variants. `sizes="(max-width: 768px) 100vw, 50vw"` tells the browser which to fetch.
- **`width={1600} height={2473}`** matches the *source* aspect ratio (portrait), not the rendered landscape box. The `object-cover` class crops it to fit. This is intentional — see CONVENTIONS "Hero source is portrait" note.
- **Do not regenerate the srcset without re-running `cwebp`.** The three variants are built from `hero-bg.png` (3300×5100) via `cwebp -q 82 -resize <w> 0`. If the source changes, all three must be regenerated.

## Code splitting

- **All `pages/*` are `React.lazy`.** `Shell`, `ProtectedRoute`, `AdminShell` stay eager (on every route's critical path).
- **Named-export admin pages need the `.then(m => ({ default: m.X }))` shim** — `React.lazy` requires a `default` export. `AdminArtworks` and `AdminMusic` use named exports; the others are default.
- **`Suspense fallback={null}`** — the `PageFade` handles the visual transition; a null fallback avoids a spinner flash. If a chunk takes >200ms on a slow connection, the user sees nothing during the gap. Acceptable on localhost; sub-100ms on prod.
- **Do not lazy-load `Shell`, `Navbar`, `Footer`, `ProtectedRoute`, or `AdminShell`** — splitting them causes a double-fetch waterfall.

## Accessibility (Phase 4.8 — partial)

**Shipped:**
- Skip-to-content link in `Shell.tsx` (first Tab reveals it, Enter jumps to `<main>`).
- Mobile drawer: focus trap, Escape-to-close, focus-returns-to-hamburger.
- `aria-describedby` linkage on Contact and AdminLogin form fields (error `<p>` has `id="x-error"`, input has `aria-describedby="x-error"` + `aria-invalid`).
- `focus-visible:ring-2` on custom buttons (`ButtonLink`, `FilterButtons`).
- Cart badge: `bg-foreground` + `text-background` (≈15:1 contrast; the previous `bg-brand-accent` was ~3.4:1 and failed AA for the 10px label).
- Heading hierarchy: exactly one `<h1>` per page, no level skips (verified on `/`, `/art`, `/music`, `/shop`, `/about`, `/contact`).
- Alt text: 0 missing, 0 empty on Home/Art/Music/Shop (`[...document.images].every(i => i.hasAttribute('alt'))`).

**Open (Phase 5.1):**
- **One A11y violation on `/` (score 96).** Rule ID unspecified — run Lighthouse on `/` in Incognito → Accessibility → expand to see the failing rule + selector. Likely candidates: hero wordmark accessibility (the `<h1>` may contain an image with no accessible text), or a filter button missing an accessible name.
- **`@axe-core/cli` cannot find Brave's Chromium** on macOS. Use Lighthouse Accessibility instead (runs axe-core rules internally).

## Performance (Phase 4.8 — partial)

**Shipped:**
- Hero asset: 12.67 MB PNG → 232 KB WebP (1600w) + responsive `srcSet` (800/1200/1600).
- Logo SVGs: SVGO pass + explicit `width`/`height` on `<img>` refs.
- Route-level code splitting: 175 KB JS chunk → 137 KB.
- `prisma generate` in Railway Build Command confirmed; `migrate deploy` in Pre-deploy confirmed (order: generate → migrate → start).
- Vercel SPA rewrite confirmed (`/art/anything` renders the app's 404, not Vercel's).

**Scores (production build, Brave Incognito, Mobile):**
- `/`: **Perf 86, A11y 96**
- `/art`, `/music`, `/shop`: Perf ≥95, A11y ≥95

**Open (Phase 5.1):**
- **Perf `/` 86 → 90+.** Remaining levers: (a) `vite-plugin-css-injected-by-js` to inline the render-blocking CSS, or (b) `manualChunks` in `vite.config.ts` to split React/router/Query vendor chunks. Measure after each; pick whichever closes the gap. The 11 KB CSS is ~2 KB gzipped — smaller lever than the report implies.
- **Forced reflow** flagged at `index-*.js:27` and `:52` — likely `RevealImage` / `BadgeBump` geometry reads. Micro-optimization; only chase if stuck at 88.

## Placeholders (must resolve before launch)

- **Brand colors.** `#1a1a1a` / `#faf7f2` / `#c8553d` / `#6b6560` / `#e5e0d8` are structurally correct but not brand-final. Swap in `apps/web/src/index.css` `@theme static` block.
- **Contrast note.** `#c8553d` on white is ~4.0:1 — fails WCAG AA for normal text (needs 4.5:1). Currently used only as a token; the cart badge was changed to `bg-foreground` in 4.8 to sidestep this. Any future `text-brand-accent` on a light background needs a darker accent or a size/boldness increase. Confirm at the brand pass.
- **Hero background.** `/brand/hero-bg.png` (3300×5100 portrait, 12.67 MB source) is a placeholder image. WebP variants shipped in 4.8 (`hero-bg.webp` 1600w 232 KB, `hero-bg-800.webp` ~70 KB, `hero-bg-1200.webp` ~150 KB). **A real landscape hero source is TBD** — the current portrait image is cropped to fit the landscape hero band via `object-cover`. Do not swap without regenerating the srcset variants.

## Phase 5 design work (not yet started)

No design-system changes planned. Phase 5 is admin polish + template extraction, not a design pass. If a future block touches the design system, update this file in the same commit.

**Deferred design items:**
- Admin inner-page restyle (Phase 5.6) — `AdminDashboard`, `AdminProducts`, `AdminOrders`, `AdminOrderDetail`, `AdminArtworks`, `AdminMusic`, `AdminLogin` currently keep Phase 3 internal styles. Restyle to tokens + type scale. Low priority (only you see them).
- `/admin/collections` CRUD UI (Phase 5.4) — currently Prisma Studio only.
- Contact message viewer in admin (Phase 5.5) — currently `psql` only.
- `/cart` page (Phase 5.7, optional) — drawer only currently.
- A11y `/` 96 → 100 (Phase 5.1).
- Perf `/` 86 → 90+ (Phase 5.1).