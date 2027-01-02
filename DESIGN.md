# DuhArtist — Design System

Companion to `CONVENTIONS.md`. When this file and `CONVENTIONS.md` disagree, **`CONVENTIONS.md` (single source of truth) wins**.

## Status

- [x] 4.1 — Design tokens & Tailwind theme
- [x] 4.2 — Typography system
- [x] 4.3 — Layout shell
- [x] 4.4 — Home page
- [x] 4.5 — Public page redesigns
- [x] 4.6 — Motion & micro-interactions
- [x] 4.7 — Admin shell redesign (light touch)
- [x] 4.8 — Accessibility & performance pass
- [x] 4.9 — Documentation
- [x] 4.10 — Deploy verification
- [x] Phase Polish (P0–P11) — COMPLETE
- [x] Phase 5 — COMPLETE
- [x] **Lighthouse: Perf 96, A11y 98** (production build, Brave Incognito)

**Open items:** none. A11y/Perf targets met.

## Locked decisions

- **Hero sidebar:** vertical (desktop sidebar, top bar on mobile).
- **Artwork grid:** masonry (CSS columns), Cloudinary `c_scale,w_<n>` URLs (no crop), portrait-first.
- **`<Button asChild>`:** banned. Use `ButtonLink` / `ExternalButtonLink`.
- **Motion:** CSS-first + `useInView`. No Framer Motion. Global `prefers-reduced-motion` kill switch.
- **Page headers:** Art form is the reference — `type-h2` title + `type-caption` below, **no hue bar under page headers**. Applied to Music, Shop, About.
- **Art Detail hue bar:** per-artwork via `artwork.hueBarUrl ?? default-bar.png` — no random fallback.
- **Home section hue bars:** random distinct via `useHueBar('art'|'music'|'shop')` — no repeat within page load.
- **Related products:** admin picker pre-checks via by-slug full product fetch.
- **Digital products:** never out of stock; skip shipping; files attached to confirmation email.
- **PRINT products:** out when `inventoryCount <= 0`; single synthetic default variant.
- **Rich text:** TipTap HTML → `RichTextView` (DOMPurify + `dangerouslySetInnerHTML`). Prose uses `space-y-3` + `prose-p:my-1`; poetry uses `tight` prop (`space-y-0` + `prose-p:my-0` + `leading-snug`).

## Tokens

Declared in `apps/web/src/index.css` under `@theme static`.

### Colors

| Token | Value | Use |
|---|---|---|
| `--color-brand-ink` | `#1a1a1a` *(placeholder)* | Primary text |
| `--color-brand-paper` | `#faf7f2` *(placeholder)* | Page background |
| `--color-brand-accent` | `#c8553d` *(placeholder)* | CTA, highlight |
| `--color-brand-accent-foreground` | `#ffffff` | Text on accent |
| `--color-brand-muted` | `#6b6560` *(placeholder)* | Secondary text |
| `--color-brand-line` | `#e5e0d8` *(placeholder)* | Hairlines, borders |

### Typography

| Token | Value | Source |
|---|---|---|
| `--font-sans` | `"Archivo", sans-serif` | `@fontsource/archivo` (300/400/500/700) |
| `--font-display` | `"DM Serif Display", serif` | `@fontsource/dm-serif-display` (400 only) |
| `--font-heading` | `var(--font-display)` | — |

### Type scale

| Class | Font | Size (fluid) | Line height | Use |
|---|---|---|---|---|
| `type-display` | DM Serif Display 400 | `clamp(2.5rem, 6vw + 1rem, 4.5rem)` | 1.05 | Home hero, 404 title, MusicDetail release title |
| `type-h1` | DM Serif Display 400 | `clamp(2rem, 4vw + 0.75rem, 3rem)` | 1.1 | Page title (Art, About, Contact) + ArtDetail title |
| `type-h2` | DM Serif Display 400 | `clamp(1.5rem, 2.5vw + 0.5rem, 2.25rem)` | 1.2 | Section heading |
| `type-h3` | DM Serif Display 400 | `clamp(1.25rem, 1.5vw + 0.5rem, 1.625rem)` | 1.25 | Tile title |
| `type-h4` | Archivo 500 | `1rem` | 1.4 | Small tile title |
| `type-body` | Archivo 400 | `1rem` | 1.65 | Body copy |
| `type-body-lg` | Archivo 400 | `1.125rem` | 1.6 | Lead paragraphs |
| `type-caption` | Archivo 600 | `0.65rem` | 1.4, uppercase, 0.7 opacity | Metadata, labels, filter buttons, errors |

### Spacing

| Token | Value | Use |
|---|---|---|
| `--spacing-gutter` | `1.5rem` | Page horizontal padding |
| `--spacing-section` | `4rem` | Between page sections |
| `--spacing-section-lg` | `6rem` | Hero / major breaks |
| `--spacing-section-top-mobile` | — | Top padding mobile (Art/Music/Shop) |
| `--spacing-section-top-desktop` | — | Top padding desktop |

### Shadows

| Token | Value | Use |
|---|---|---|
| `--shadow-card` | `0 1px 2px rgb(26 26 26 / 0.04), 0 4px 12px rgb(26 26 26 / 0.06)` | Cards at rest |
| `--shadow-card-hover` | `0 2px 4px rgb(26 26 26 / 0.06), 0 8px 24px rgb(26 26 26 / 0.10)` | `.lift-on-hover` |
| `--shadow-drawer` | `-8px 0 32px rgb(26 26 26 / 0.12)` | Cart drawer, mobile nav |

### Layout

| Token | Value | Use |
|---|---|---|
| `--sidebar-width` | `14rem` | Desktop vertical nav; `lg:pl-(--sidebar-width)` |
| `--container-max` | `80rem` | Page content max width |

## Component inventory

All paths relative to `apps/web/src/`.

### Layout

- **`components/layout/Shell.tsx`** — root layout. Wraps in `<HueBarProvider>`. Skip-link, `GlobalCartButton`, `Navbar`, `<main>` (with `ContentProtectionGate` + `PageFade` + `<Outlet/>`), `Footer`, `BackToTop`.
- **`components/layout/Navbar.tsx`** — desktop fixed sidebar + mobile top bar w/ drawer. `type-caption-accent` on Connect and Music Pages triggers. Admin link in Navbar when `user.role === 'ADMIN'`.
- **`components/layout/Footer.tsx`** — newsletter + copyright + About/Contact links.
- **`components/layout/Container.tsx`** — `size="narrow"` / `"default"` / `"wide"`.
- **`components/layout/GlobalCartButton.tsx`** — fixed top-right, `CartBadge`.
- **`components/layout/NavDropdown.tsx`** — `<details>`-based dropdown.
- **`components/layout/BackToTop.tsx`** — fixed bottom-right after 400px scroll, hidden on `/admin`.
- **`components/layout/ContentProtectionGate.tsx`** — right-click/drag prevention + blur overlay on tab switch. Admin bypass via `useAuthStore`.
- **`components/layout/PageHeader.tsx`** — title + caption + optional actions + hueBarSrc. Used by Music (before header alignment change).
- **`components/layout/HueBar.tsx`** — responsive hue bar `<img>`. `size`: `sm`/`md`/`lg`. Wrapper `w-full`, image `h-auto w-full object-cover`.
- **`components/layout/HueBarProvider.tsx`** — fetches `/api/hue-bars`, shuffles per page load, assigns distinct bars per seed.

### Primitives

- **`components/primitives/ButtonLink.tsx`** — `ButtonLink` (internal) and `ExternalButtonLink` (external).

### Motion

- **`components/motion/PageFade.tsx`** — route-keyed fade-in.
- **`components/motion/RevealImage.tsx`** — IntersectionObserver fade-in.
- **`components/motion/BadgeBump.tsx`** — `CartBadge`.

### UI

- **`components/ui/RichTextEditor.tsx`** — TipTap editor. Bold, Italic, Link, BulletList, OrderedList, Clear.
- **`components/ui/RichTextView.tsx`** — HTML/plain-text renderer. `tight` prop for poetry.
- **`components/ui/sonner.tsx`** — Toast config, `duration={2000}`.
- shadcn primitives (`button.tsx`, `card.tsx`, `input.tsx`, `label.tsx`) — not edited.

### Home

- **`components/home/Hero.tsx`** — dark hero band with gallery.
- **`components/home/HomeArtStrip.tsx`** — art strip with collection filters, `useHueBar('art')`.
- **`components/home/HomeMusicStrip.tsx`** — spotlight + type filters + strip, `useHueBar('music')`.
- **`components/home/HomeShopGrid.tsx`** — paginated 3×2 grid (6/page), `useHueBar('shop')`.
- **`components/home/FilterButtons.tsx`** — shared pill filter primitive.
- **`components/home/HorizontalStrip.tsx`** — arrows outside viewport, bare chevrons, `md:`-only.

### Art

- **`components/art/MasonryGrid.tsx`** — CSS columns wrapper.
- **`components/art/ArtTile.tsx`** — artwork tile.
- **`components/art/MiniStore.tsx`** — connected products grid + CTA.
- **`components/art/MiniProductCard.tsx`** — mini-card with quick-add.

### Shop

- **`components/shop/ProductCard.tsx`** — borderless card, left-aligned title + price, hover zoom.
- **`components/shop/CartDrawer.tsx`** — right-side drawer.

### Admin

- **`components/admin/AdminShell.tsx`** — sidebar + top bar.
- **`components/admin/DragSortableTable.tsx`** — dnd-kit sortable table.
- **`components/admin/UploadButton.tsx`** — styled upload button.
- **`components/admin/TrackPicker.tsx`** — Track picker (Audio Companion).
- **`components/admin/ConnectedProductsPicker.tsx`** — Product picker (Connected Products).
- **`components/admin/RelatedProductsPicker.tsx`** — Product picker (Related Products).
- **`components/admin/ArtworkPicker.tsx`** — Artwork picker (Visual Companions).
- **`components/admin/ProductImagesEditor.tsx`** — drag-reorder images.
- **`components/admin/VariantSubForm.tsx`** — variant edit row.

### Pages (public)

- **`pages/Home.tsx`** — Hero + HomeArtStrip + HomeMusicStrip + HomeShopGrid.
- **`pages/Art.tsx`** — `type-h2` title + caption + FilterButtons + masonry + Load more.
- **`pages/ArtDetail.tsx`** — image left, info right; hue bar under title; DuhStory, Spoken Word, Muse, Audio Companion, Mini-Store.
- **`pages/Music.tsx`** — `type-h2` title + caption + Spotlight + centered filters + type-grouped strips.
- **`pages/MusicDetail.tsx`** — cover hero, streaming chips, RichTextView description, Visual Companions above tracks, tracklist.
- **`pages/Shop.tsx`** — `type-h2` title + caption + Featured default filter + grid + Load more.
- **`pages/ShopDetail.tsx`** — gallery + thumbs, quantity selector under counter, related products, Etsy/GumRoad, RichTextView description.
- **`pages/About.tsx`** — 2-col portrait (left) + bio (right).
- **`pages/Contact.tsx`** — per-field errors, `mailto:iamduhartist@pm.me`.
- **`pages/NotFound.tsx`** — `type-display` title + CTAs.

### Pages (admin)

- **`pages/admin/AdminLogin.tsx`**, **`AdminDashboard.tsx`**, **`AdminProducts.tsx`**, **`AdminOrders.tsx`**, **`AdminOrderDetail.tsx`**, **`AdminArtworks.tsx`** (with Collections tab), **`AdminMusic.tsx`**, **`AdminMessages.tsx`**.
- **`pages/admin/ArtworkFormModal.tsx`** — all new fields (Muse, Word Spoken, Audio Companion, Connected Products, Hue Bar).
- **`pages/admin/MusicReleaseFormModal.tsx`** — Visual Companions, rich text description, TrackSubForm with duration autofill.
- **`components/admin/ProductFormModal.tsx`** — Digital Files, Related Products, Etsy/GumRoad, Featured, default variant sync.

## Hue bars

### File location
`apps/web/public/images/hue-bars/` — 18 PNG files. Served statically by the web app.

### API
`GET /api/hue-bars` → `{ bars: string[] }` — filenames from the folder, 30s cache.

### Provider behavior
- Fetches the list once per page load.
- Shuffles the pool.
- Assigns a distinct bar per seed (`'art'`, `'music'`, `'shop'`).
- Same seed → same bar (stable across re-renders).
- Different seeds → different bars (no repeat within page load).
- New page load → reshuffles.

### Usage
- **Art Detail** — `artwork.hueBarUrl ?? '/images/hue-bars/default-bar.png'` (per-artwork, no random).
- **Home sections** — `useHueBar('art'|'music'|'shop')`.
- **Page headers** — no hue bar (Art form alignment).

## Rich text rendering

### `RichTextView` behavior

| Input | Path | Spacing |
|---|---|---|
| Plain text (no tags) | Split on `\n\n` → `<p>` per paragraph, `<br>` for single `\n` | `space-y-3` between paragraphs |
| HTML | `sanitizeHtml` → strip empty `<p></p>` → `dangerouslySetInnerHTML` | `prose-p:my-1` + `space-y-3` |
| HTML + `tight` | Same, but `space-y-0` + `prose-p:my-0` + `prose-p:leading-snug` | No paragraph gap, tighter line-height (poetry) |

### Usage per field

| Field | Component | `tight`? | Notes |
|---|---|---|---|
| `Artwork.description` | `RichTextView` | No | DuhStory section — prose spacing |
| `Artwork.wordSpoken` | `RichTextView` | **Yes** | Spoken Word section — poetry spacing |
| `Artwork.muse` | `RichTextView` | No | Muse section — prose spacing |
| `MusicRelease.description` | `RichTextView` | No | Description under release title |
| `Product.description` | `RichTextView` | No | ShopDetail description |

### What `looksLikeHtml` does
`/<[a-z][\s\S]*>/i` — returns true if the string contains an HTML tag. Plain-text descriptions (legacy, pre-TipTap) take the paragraph-split path; HTML descriptions take the `prose` path.

## Related / connected products

### Admin pre-check flow
1. `AdminProducts` passes the list row to `ProductFormModal` (list row has no `relatedTo`).
2. `ProductFormModal` fetches the full product via `useProduct(product?.slug)` (by-slug endpoint).
3. `useEffect` syncs `relatedProductIds` when `fullProductData !== undefined` flips.
4. Picker shows the pre-checked products.

Same pattern in `ArtworkFormModal` for `connectedProducts` (via `useArtworkBySlug`).

### Public rendering
- `ShopDetail` → Related Products section from `product.relatedTo`.
- `ArtDetail` → Mini-Store section from `artwork.connectedProducts`.

## Digital products

### Stock display (ShopDetail)
| Category | Button state | Source |
|---|---|---|
| DIGITAL | Always "Add to cart" | No stock |
| PRINT | "Out of stock" when `inventoryCount <= 0` | `product.inventoryCount` |
| Variant categories | Disabled per-variant when out | `selectedVariant.inventory` |

### Shipping
- Digital-only cart → `shippingCents = 0` (API + Checkout preview).
- Any physical item → $6 flat unless subtotal ≥ $75.

### Email delivery
- Files attached directly to the order confirmation email (Resend `attachments`).
- No download links.
- 40 MB total cap.

## Checkout flow

1. `POST /api/checkout/create-session` — validates, re-prices from variant IDs, computes `hasPhysicalItems` → shipping.
2. Persists payload in `pending_checkouts`.
3. Creates Stripe session with `metadata.pendingCheckoutId`.
4. Webhook `checkout.session.completed` → idempotency check → load pending → allocate order number → transaction (inventory decrement + order create) → delete pending → `sendConfirmation` (attachments for digital items).

## Deployment

### Vercel (Web)
- Apex `duhartist.com` → redirect to `www.duhartist.com`.
- Hostinger DNS: apex A record → Vercel per-project IP; `www` CNAME → `90797b091e5981e8.vercel-dns-017.com`.
- **No AAAA record** for apex.
- **Vercel Pro required** for commercial use (live shop + Stripe).
- `VITE_API_URL` must be type **Config** (not Secret) and include `https://`. Redeploy with cache OFF after changing it — Vite inlines at build time.

### Railway (API)
- Root Directory: monorepo root.
- Build: `pnpm --filter @duhartist/shared build && pnpm --filter @duhartist/api exec prisma generate && pnpm --filter @duhartist/api build`.
- Start: `pnpm --filter @duhartist/api start` (`node dist/index.js`).
- Pre-deploy: `prisma migrate deploy`.
- **`dist/` must be rebuilt after `src/` edits** — production runs compiled output.
- Hue bars read from `apps/web/public/images/hue-bars/` via `process.cwd()` — verify path resolves in container.

### Stripe
- Production webhook: `https://chic-vitality-production-a921401c.up.railway.app/api/webhooks/stripe`.
- Event: `checkout.session.completed`.
- `STRIPE_WEBHOOK_SECRET` set in Railway Variables.
- Local dev: `stripe listen --events checkout.session.completed --forward-to localhost:3000/api/webhooks/stripe` + local `whsec_` in `.env`.
- Webhook endpoint URL is the full path: `https://<api-host>/api/webhooks/stripe`.
- Stripe account must have an Account/Business name set (Settings → Account) or Checkout returns `StripeInvalidRequestError`.
- Subscription Checkout should set `customer_creation: 'always'` to get a manageable Customer (otherwise a guest customer is created and won't appear in Dashboard → Customers).

### Resend
- `RESEND_FROM_EMAIL=info@duhartist.com` in Railway.
- `REPLY_TO_EMAIL=iamduhartist@pm.me`.
- Order confirmation emails send with attachments for digital products.

## Known issues / fixes

See `CONVENTIONS.md` "Known issues / fixes learned" for the full list, including:

- Stale `dist/` after `src/` edits
- Stripe webhook hitting wrong API (check Dashboard endpoint URL)
- `format=auto` rejected by Cloudinary `/image/download` → use email attachments instead
- Hue bar files not showing in production → commit + push; check `[hue-bars] directory not found` in logs
- `git add` multi-line paste → each line is a separate command
- `useEffect` dep on `fullProduct?.id` doesn't fire on fetch resolution → use boolean flip dep
- `prose-p:my-1` doesn't apply to plain-text `RichTextView` branch → `space-y-3` on wrapper
- TipTap empty `<p></p>` tags → strip before render
- Poetry vs prose spacing → `tight` prop
- Related products pre-check in admin → fetch full product, sync on boolean flip
- `ensureDefaultVariant` for PRINT/DIGITAL → synthetic default variant
- Contact per-field validation → `errors.email`/`subject`/`message` per field
- Duplicate variant cleanup → keep one per PRINT product
- Selected variant reset on related-product navigation → `useEffect` on `product?.id`
- Quantity label placement → under the counter
- ArtDetail image natural size → `md:items-start` + `h-auto max-w-full`
- Vercel Hobby is non-commercial → Pro required for live shop
- Hue bar provider — don't cache fallback; compare bare filenames
- Duplicate `useState` from paste → grep after big overwrites
- `useProduct` import missing in `MiniProductCard` → verify export
- Railway deploy — `dist/` must be rebuilt from current `src/`

## Phase Polish — complete

All 12 mini-phases (P0–P11) shipped, plus post-polish fixes:

- Schema migration + shared schemas
- Global polish (image protection, BackToTop, eager images, toasts, admin toggle, Navbar)
- Rich text (TipTap) + drag-and-drop primitives
- Artworks admin (drag reorder, filter tabs, new fields, hue bar picker)
- Music admin (drag reorder, duration autofill, Visual Companions, centered filters)
- Shop admin (digital/print split, related products, price fix, delete with snapshot, featured, storefronts, image reorder)
- Home polish (per-section hue bars, strip arrows, shop grid pagination, "All Music" link)
- Art Detail (per-artwork hue bar, DuhStory, Muse, Spoken Word, Audio Companion, Mini-Store)
- Music public (header alignment, Visual Companions above tracks, RichTextView)
- Shop public (Featured default, borderless ProductCard, gallery + thumbs, quantity selector, related products, Etsy/GumRoad, stock logic)
- Contact/Orders (per-field errors, Proton reply, delete orders, email config)
- About (portrait layout)

**Post-polish:**
- Digital shipping exemption
- Digital email attachments
- Hue bar provider no-repeat + rotation
- Related products persistence (admin)
- Duplicate variant cleanup
- Selected variant reset
- Quantity label under counter
- Contact per-field validation
- ArtDetail image natural size
- RichTextView poetry `tight` prop
- New hue bars committed + deployed
- Domain apex fixed
- Stripe webhook recreated

## Analytics

- Umami, self-hosted on Railway (separate Postgres DB, no Redis). Cookieless by default.
- Tracking script loaded in production only via `components/Analytics.tsx` (`import.meta.env.DEV` guard).
- Custom events: `product_view` (ShopDetail mount), `add_to_cart` (cart store `addItem`), `checkout_start` (Checkout mount), `checkout_success` (CheckoutSuccess mount), `contact_submit` (Contact onSuccess).
- `lib/analytics.ts` exports `track(event, data?)` with `window.umami?.track` optional chaining — safe if the script hasn't loaded yet.