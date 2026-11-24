# DuhArtist — Project Conventions

Paste this file at the start of any AI chat about this project.

## Stack

- Frontend: React 18 + Vite + TypeScript + Tailwind CSS (v4 — CSS-first `@theme`) + shadcn/ui
- Backend: Express + TypeScript + Prisma 7 (with `@prisma/adapter-pg`) + PostgreSQL
- Shared: Zod schemas in `packages/shared/src/schemas/`
- State (UI): Zustand
- State (server data): TanStack Query
- Auth: JWT + bcrypt (admin only — no customer accounts in Phase 1)
- Uploads: Cloudinary
- Email: Resend
- Payments: Stripe Checkout (hosted)
- Icons: lucide-react
- Fonts: DM Serif Display (display) + Archivo 300/400/500/700 (body), both via `@fontsource`
- Deploy: Vercel (frontend) + Railway (backend + DB)

## Monorepo Structure
duhartist/
apps/
  web/                   # React frontend
    src/
      components/        # Reusable components
        ui/              # shadcn primitives (don't edit)
        layout/          # Navbar, Footer, Shell
      pages/             # One file per route
      stores/            # Zustand stores (one per feature)
      lib/               # api client, utils, query client
      main.tsx
  api/                   # Express backend
  prisma/
   schema.prisma
   seed.ts
   migrations/
    src/
      routes/            # One file per resource
      middleware/        # auth.ts (requireAuth, requireAdmin)
      lib/               # prisma.ts, auth.ts, alerts.ts, stripe.ts, email/
      generated/         # Prisma 7 client output (gitignored)
      index.ts

packages/
  shared/                # @duhartist/shared
    src/
      schemas/           # Zod schemas (shared FE and BE)
      types/             # Types inferred from Zod


Local paths (absolute):
- Repo root: `~/Desktop/DuhArtist/web/duhartist`
- API: `~/Desktop/DuhArtist/web/duhartist/apps/api`
- Web: `~/Desktop/DuhArtist/web/duhartist/apps/web`

Prisma Studio runs on a random port unless you pass `--port 5555`.

## Migration scripts (one-off, already run)

- `apps/api/scripts/migrate-wordpress-artworks.ts` — fetches 14 artwork pages from WP REST API, downloads images, uploads to Cloudinary, creates Artwork records. Idempotent (skips existing slugs). `--dry-run` and `--slug=<slug>` flags.
- `apps/api/scripts/migrate-local-music.ts` — reads `music-manifest.json`, uploads cover + AAC tracks to Cloudinary, creates MusicRelease + Tracks. Idempotent. `--dry-run` flag.
- `apps/api/scripts/seed-products.ts` — seeds the 3 prod products (logo tee, pin-up print, sticker pack). Idempotent (skip-if-slug-exists). Run from `apps/api` per the tsx rule.
- `apps/api/scripts/collections.json` — maps WP page slugs → collection slugs
- `apps/api/scripts/music-manifest.json` — SRT release metadata + local file paths
- `apps/api/scripts/README.md` — run instructions

These are **historical artifacts** — don't re-run against prod unless you intend to duplicate data. The local migration scripts use Cloudinary `public_id` overrides (`${slug}`, `${slug}-cover`) so re-runs overwrite rather than duplicate, but the Prisma `create` will fail on duplicate slug (the script checks and skips).

**CRITICAL: migrated content defaults to invisible.** The migration scripts create records with the schema default `available`/`active` = `false`. The public `GET /api/artworks` (and music/products equivalents) filter `available: true` for anonymous users. After running any migration script against prod, flip the flags: `UPDATE artworks SET available = true;` (and the music/products equivalents). Symptom: `psql` shows rows but the site renders empty; `prisma.artwork.count()` (no where) returns 14 while the route returns `total: 0`.

## Prisma 7 specifics (IMPORTANT — do not use older patterns)

- PrismaClient requires a **driver adapter**. The setup uses `@prisma/adapter-pg`.
- Connection string is loaded from `.env` via `import 'dotenv/config'` at the top of `prisma.config.ts` and `src/lib/prisma.ts`.
- `datasource.url` is **not** in `schema.prisma` — it lives in `prisma.config.ts` under `datasource.url`.
- Client is generated to a custom `output` path declared in `schema.prisma`'s `generator client` block (currently `../src/generated/prisma`). Import from that path, not `@prisma/client`:
  `import { PrismaClient } from '../generated/prisma/client.js'`
- `apps/api/tsconfig.json` MUST use `"module": "NodeNext"` + `"moduleResolution": "NodeNext"`. This is what forces `.js` extensions on relative imports at compile time.
- bcrypt import is `import * as bcrypt from 'bcryptjs'` — the default import does not expose `.hash`/`.compare` in ESM.
- Runtime adapter construction parses `DATABASE_URL` manually into discrete fields (host, port, user, password, database, ssl) to avoid `pg` falling back to the system username.
- Migrations run with `pnpm exec prisma migrate dev --name <name>` from `apps/api`.
- Seeding runs with `pnpm exec prisma db seed` (configured in `prisma.config.ts` under `migrations.seed`).

## Local dev database (IMPORTANT — do not run migrations against prod)

- Production DATABASE_URL points at Railway (`*.proxy.rlwy.net`). **Never** run `prisma migrate dev` while `.env` points there — it's a dev-only command with no prod guard.
- Local dev uses Postgres.app (Intel Mac) or Homebrew Postgres at `localhost:5432`. Set `apps/api/.env`:
  `DATABASE_URL=postgresql://<mac-username>@localhost:5432/duhartist_dev`
- Bootstrap a fresh local DB:
  - `createdb duhartist_dev`
  - `pnpm exec prisma migrate deploy` (applies all existing migrations — safe, no new ones)
  - `pnpm exec prisma db seed` (creates the admin user from `ADMIN_EMAIL`/`ADMIN_PASSWORD`)
- `src/lib/prisma.ts` sets `ssl` conditionally: `false` for `localhost`/`127.0.0.1`, `{ rejectUnauthorized: false }` otherwise. Without this, Prisma tries TLS against a local server that doesn't support it → "server does not support SSL connections."
- **After any `prisma migrate deploy`, run `pnpm exec prisma generate` manually.** `deploy` applies migrations but does NOT regenerate the client — Prisma 7 behavior. `migrate dev` does both, but is local-only. Symptom if skipped: `Unknown argument 'X'` at runtime even though the column exists in the DB.
- Production migrations are applied by Railway's Pre-deploy Command (`prisma migrate deploy`); the Build Command runs `prisma generate`. Don't apply prod migrations by hand.
- Hand-written migrations are fine (no Prisma model change required): `mkdir -p prisma/migrations/$(date +%Y%m%d%H%M%S)_<name>` + a `migration.sql`. If two timestamps collide, `prisma migrate deploy` fails with `P3015 Could not find the migration file` — delete the empty directory and re-run.
- **`CREATE SEQUENCE` is not expressible in `schema.prisma`** (Prisma 7). Create it in a hand-written migration (`CREATE SEQUENCE order_number_seq START WITH 1 INCREMENT BY 1;`). Webhook reads it via `prisma.$queryRaw\`SELECT nextval('order_number_seq')\``.

## Shared package specifics (IMPORTANT)

- `@duhartist/shared` is a built ESM package. Consumers (`apps/api`, `apps/web`) load `packages/shared/dist/`, NOT `src/`. Editing a schema does not take effect until you rebuild.
- After any edit to `packages/shared/src/**`, run `pnpm --filter @duhartist/shared build` before restarting dev servers, or run `pnpm --filter @duhartist/shared dev` (`tsc --watch`) in a separate terminal.
- `packages/shared/tsconfig.json` MUST set `"noEmit": false`, `"declaration": true`, `"module": "ESNext"`, `"moduleResolution": "bundler"`. The base tsconfig sets `noEmit: true` for apps; shared overrides it.
- `apps/api/tsconfig.json` MUST use `"module": "NodeNext"` + `"moduleResolution": "NodeNext"` (it runs directly under Node, unlike the bundled web app). This is what forces `.js` extensions on relative imports at compile time.
- All relative imports inside `packages/shared/src/**` MUST include `.js` extensions in source (e.g. `from './common.js'`, `from './schemas/index.js'`). This is what Node ESM at runtime requires; `tsc` accepts it in source.
- `packages/shared/package.json` MUST be valid JSON with `"type": "module"`, `"main": "./dist/index.js"`, `"types": "./dist/index.d.ts"`, and an `exports` map that resolves `.` to `{ types: dist/index.d.ts, import: dist/index.js }`.
- **One schema file per concept.** `commerce.ts` owns Product/ProductVariant/Order/OrderItem/OrderStatus/ShippingAddress **and** their create/update/list/detail variants. Adding a parallel `product.ts` / `order.ts` produces TS2308 ambiguity errors (the exact mistake made in Block 3.1, reverted in 3.1-fix). New commerce schemas go into `commerce.ts`; genuinely new domains (cart) get their own file.
- **Artwork list response shape.** `GET /api/artworks` returns `collection: { id, slug, title } | null` per item (Prisma `include` on the `Collection` relation). `artworkSchema` in shared mirrors this via `.nullable().optional()`; `createArtworkSchema` omits it. `GET /api/artworks` also accepts `?collection=<slug>` (client-facing filter, resolved server-side to `collectionId`). The `?collectionId=<cuid>` form is still supported for admin.
- **Artwork list response — `.meta.optional()` in the shop equivalent.** `GET /api/products` returns `{ products }` with no `meta` (Phase 3 shape). The `shop-infinite` hook treats `meta` as optional and derives `hasNextPage` from it. Do not assume pagination on `/api/products` without checking.

## Design system (Phase 4 — established across Blocks 4.1–4.8)

Full detail lives in `DESIGN.md`. The conventions below are the load-bearing invariants — the things that, if broken, will silently regress the design system.

### Tokens & theme

- Tailwind v4, CSS-first. Tokens live in `apps/web/src/index.css` under `@theme static` and `:root` / `.dark`. **No `tailwind.config.ts` — the CSS file is the config.**
- **`@theme static`, not `@theme inline`.** `inline` does not emit unused variables to `:root`, which means `getComputedStyle` reads them as empty and Phase 4's token verification fails. `static` forces emission. Only switch to `inline` for individual tokens that need to *reference* a `:root` var without duplicating its value (like `--color-card: var(--card)`).
- Phase 4 tokens live alongside the shadcn `@theme` block. Do not remove or rename the shadcn tokens.
- **Fonts:** `--font-sans` = Archivo, `--font-heading` = `var(--font-display)` = DM Serif Display. Loaded via `@fontsource` imports in `main.tsx` (Archivo 300/400/500/700, DM Serif Display 400). **Do not** reintroduce `@fontsource-variable/inter`.
- **Brand hexes are placeholders** (`#1a1a1a`, `#faf7f2`, `#c8553d`, etc.). They are structurally correct but not brand-final. Swap before public launch — see DESIGN.md "Placeholders" note.
- **DM Serif Display has only weight 400.** The `type-*` utility classes force `font-weight: 400` to prevent synthetic bold. Do not remove this from `type-display` / `type-h1` / `type-h2` / `type-h3`. (`type-h4` is sans, not display.)

### Type scale

Utility classes in `index.css` under `@layer utilities`:

- `type-display` — Home hero / 404 title. DM Serif Display, `clamp(2.5rem, 6vw + 1rem, 4.5rem)`.
- `type-h1` — Page title (About, Contact, DuhGallery, Music). `clamp(2rem, 4vw + 0.75rem, 3rem)`.
- `type-h2` — Section heading. `clamp(1.5rem, 2.5vw + 0.5rem, 2.25rem)`.
- `type-h3` — Tile title (Music strip tiles, ArtTile). `clamp(1.25rem, 1.5vw + 0.5rem, 1.625rem)`.
- `type-h4` — Small tile title (Art grid tiles, HomeArtStrip tiles, cart drawer item names). Sans 500, `1rem`.
- `type-body` — 16px sans, 1.65 line-height.
- `type-body-lg` — 18px sans, 1.6 line-height. Lead paragraphs.
- `type-caption` — 12px sans, 0.06em tracking, uppercase. Metadata, labels, filter button text, error messages.

Every public page's raw `<h1>` / `<h2>` / `<h3>` / `<p>` uses one of these, not raw `text-xl` etc. Exceptions are documented in DESIGN.md.

### Cloudinary URL conventions (do not break)

- **Artwork images never crop.** URLs use `c_scale,w_<n>,q_auto,f_auto` — **not** `c_fill`, **not** `ar_*`, **not** `c_pad`, **not** `b_*`. Preserve the source aspect ratio; never pad.
  - Grid / strip tiles: `w_600` (`cloudinaryGrid`).
  - Detail / hero: `w_1600` (`cloudinaryHero`).
  - Product images: existing Cloudinary URLs are fine (square-ish thumbs OK for products — the "no crop" rule applies to *artworks*).
- **Server-side compression is a Cloudinary feature.** `q_auto,f_auto` handles WebP/AVIF + quality. Don't manually re-encode artwork images; change the URL, not the asset.
- **`apps/web/src/lib/cloudinary.ts` is the only place that builds these URLs.** Two exports: `cloudinaryHero(url)` → `w_1600`, `cloudinaryGrid(url)` → `w_600`. Both strip any existing `c_*/w_*/q_*/f_*` segment before inserting the target transform. Do not inline Cloudinary transform strings in components.
- **Hero gallery strip:** `cloudinaryHero(a.imageUrl)` at first-row tiles (larger render size), `cloudinaryGrid` at grid tiles.
- **Artwork grid (masonry):** `cloudinaryGrid` at all tiles.
- **Home art strip:** `cloudinaryGrid`. Home music strip: raw `coverImage` (album art can crop).
- **MusicDetail cover:** `cloudinaryHero`. MusicDetail companions: `cloudinaryGrid`.

### Masonry

- **`/art` masonry uses CSS columns**, not JS. `columns-1 sm:columns-3 xl:columns-4` on the wrapper, `[&>*]:mb-6 [&>*]:break-inside-avoid` on children. Zero JS, reflows on resize for free.
- **Home art strip is NOT masonry.** It is a horizontal scroller (`HorizontalStrip`) with fixed 260px tiles. Home's strip is a curated carousel; `/art` is the full gallery.
- **Tiles never force an aspect ratio in masonry.** Height comes from the image's intrinsic aspect at the rendered column width. No `aspect-[3/4]`, no letterbox. That's the "reflows without crop" requirement.
- Home strip tiles **do** use `aspect-[3/4]` because they scroll horizontally and need fixed cadence.

### Motion

CSS-first, no Framer Motion. `useInView` (IntersectionObserver) is the only JS motion primitive. Rules in DESIGN.md "Motion rules." Every animation is gated by `@media (prefers-reduced-motion: reduce)` in `index.css`.

### Image priority

- Above-fold / LCP candidates: `loading="eager"` + `fetchpriority="high"`.
- Everything else: `loading="lazy"`.
- On `/art`, first 6 tiles eager; remainder lazy. On `/shop`, first 3 eager. On Home, hero bg + first hero tile eager, strip tiles lazy.
- `fetchpriority` **must be passed via spread** (`{...{ fetchpriority: 'high' }}` or `{...(cond ? { fetchpriority: 'high' } : {})}`), never as a direct JSX attribute. React's TS types don't accept lowercase `fetchpriority` as a direct prop; the spread bypasses the check and React still renders the lowercase DOM attribute.

### Admin shell

- `AdminShell.tsx` uses the same tokens and type scale as the public shell (sidebar `w-(--sidebar-width)`, logo wordmark, `type-body` nav, `type-caption` for "Admin" label + copyright).
- **Admin *pages* are not restyled.** `AdminDashboard`, `AdminProducts`, `AdminOrders`, `AdminOrderDetail`, `AdminArtworks`, `AdminMusic` and their modals keep their internal styles. Phase 5 handles inner-page restyle.
- `AdminLogin.tsx` — same. `Card` + raw `<input>` (shadcn `Input` has the ref bug), `<Button>` submit. Only `type-caption` on error `<p>`s and `aria-invalid` / `aria-describedby` linkage are Phase 4.

## Rules

1. Types are mandatory. No any. Use Zod schemas as the source of truth; infer types from them.
2. Shared schemas live in packages/shared. Frontend and backend both import from @duhartist/shared.
3. One route file per resource. e.g., routes/artworks.ts, routes/music.ts.
4. One Zustand store per feature. e.g., stores/cart.store.ts.
5. API calls use TanStack Query. Never fetch directly in components.
6. Forms use React Hook Form + Zod. No local form state.
7. Errors surface via toast. Never alert() or console-only.
8. File names: components PascalCase, everything else kebab-case.
9. Secrets stay in .env. Never commit keys, connection strings, or API tokens.
10. Keep files under 200 lines. Split when they grow.
11. **`<Button asChild>` is banned.** Use `ButtonLink` (internal links) or `ExternalButtonLink` (external). Both in `components/primitives/ButtonLink.tsx`. shadcn's `base-vega` `<Button asChild>` can render a duplicate element — this ban is the permanent fix.
12. **Raw `<input>` / `<textarea>` with the shadcn className string** for any RHF-registered field. shadcn `base-vega` `Input`/`Textarea` don't forward refs, so `form.register(...)` silently drops input. Workaround string: `'flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-sm transition-colors ...'` — see `AdminLogin.tsx`, `Contact.tsx` for the canonical versions.

## Phase Discipline

Phase 1 (Foundation) — **COMPLETE** (Blocks 1–6)
Phase 2 (Content) — **COMPLETE** (Blocks 2.1–2.8; 2.4e deferred to Phase 5)
Phase 3 (Commerce) — **COMPLETE** (Blocks 3.1–3.12 + 3.11b; live order verified: `DUH-2026-0001 | PAID | 1800`)
**Phase 4 (Design System) — COMPLETE** (Blocks 4.1–4.10; live at https://duhartist.com)

Content migrated:
- 14 artworks across 4 collections (pin-ups, flower-girls, subtles, collaborative)
- 1 music release (SRT) with 3 tracks + streaming links
- 3 products with variants; at least one verified live order
- All live in production at duhartist.com

**Phase 4 completion notes (4.8–4.10):**
- 4.8 Accessibility & performance pass — **COMPLETE with one open item.** tsc clean, skip link, focus trap, aria-describedby, badge contrast, hero responsive `srcSet` (800/1200/1600), logo SVGO + explicit dimensions, route-level code splitting all shipped. Production Lighthouse on `/`: **Perf 86, A11y 96**. One A11y violation remains (unspecified — run Lighthouse on `/` to identify; likely hero wordmark accessibility or a filter button name). Deferred to Phase 5 as polish, not a blocker.
- 4.9 Documentation — **COMPLETE** (DESIGN.md finalized).
- 4.10 Deploy verification — **COMPLETE.** Railway build (generate → migrate → start order confirmed), Vercel SPA rewrite confirmed, all 7 public pages spot-checked, test purchase + webhook idempotency + admin smoke pass, contact form DB-only confirmed working.

**Phase 5 (Admin polish + template extraction) — NOT STARTED.** See "Phase 5 block plan" at the bottom of this doc.

## Duo Concept (Art ↔ Music pairing)

- **Artwork → MusicRelease** ("sounds like") is the primary pairing. Optional. Field: `Artwork.soundsLikeId`.
- **MusicRelease → Artwork** ("visual companion") is optional and currently unused. Prisma relation exists for future use.
- Neither side requires the other. Deleting a MusicRelease sets `Artwork.soundsLikeId` to null.

## Collections

- 4 collections exist: `pin-ups`, `flower-girls`, `subtles`, `collaborative`
- Artworks linked via `collectionId` (set during WordPress migration)
- Public `/art` filter is live (Phase 4.5). URL-driven via `?collection=<slug>`. Default on load: Pin-ups. "All" removed from `/art` per design decision.
- Home art strip filter is live. Default: Pin-ups. No "All" (the strip is curated by collection, not a full list).
- **No admin UI for collections yet** — manage via Prisma Studio (`pnpm exec prisma studio --port 5555`). Phase 5 adds `/admin/collections` CRUD.
- **Slug → CUID resolution happens server-side.** `GET /api/artworks?collection=<slug>` resolves the slug to a CUID in the route, then filters. Client sends slug; client does not know CUIDs.

## Commerce contract (do not break)

[unchanged from Phase 3 — full section preserved below for reference]

### Checkout → Stripe → webhook flow

1. `POST /api/checkout/create-session` (public) validates the body with `checkoutRequestSchema` (shared), re-prices from **variant IDs** (never trusts client totals), persists the full priced payload in `pending_checkouts.payload` (JSONB), and passes only `metadata.pendingCheckoutId` (a cuid) to Stripe. **Do not put the payload back into Stripe metadata** — Stripe caps values at 500 chars.
2. `POST /api/webhooks/stripe` (raw body, no `express.json()`) verifies signature with `STRIPE_WEBHOOK_SECRET`, then, in this exact order:
   - **Idempotency FIRST** — `findUnique` on `Order.stripeSessionId`; if exists, return `200 { duplicate: true }`.
   - Load `PendingCheckout` by `pendingCheckoutId`; 404 if missing.
   - Allocate `orderNumber` via `nextval('order_number_seq')`.
   - In a single `$transaction`: `updateMany` decrement each variant with `where: { id, active: true, inventory: { gte: qty } }`; if any `count === 0`, throw `SoldOutError`. Then `order.create` with `priceAtPurchase` from `pending_checkouts.payload.lineSnapshots[*].unitPriceCents`.
   - On success: delete consumed `pendingCheckouts` row (best-effort), fire-and-forget `sendOrderConfirmation`.
   - On `SoldOutError`: `alertOrderFailure`, return `200 { oversold: true }`.
   - On P2002: re-check `findUnique` on `stripeSessionId`; if racing delivery won, return `200 { duplicate: true }`.

### Money & units

- **Cents everywhere on the wire.** `basePrice`, `price`, `subtotalCents`, `shippingCents`, `taxCents`, `totalCents`, `priceAtPurchase` are all integer `number`. No floats cross the boundary.
- **Shipping:** US-only, flat $6.00 (`FLAT_SHIPPING_CENTS = 600`), free over $75 (`FREE_SHIPPING_THRESHOLD_CENTS = 7500`). Constants in `checkout.ts`.

### Order numbering

- Human-readable `DUH-<year>-<4-digit-padded nextval>`. Global sequence, not reset per year.
- **Sequence drift:** if you insert an `Order` outside the webhook, reset with `SELECT setval('order_number_seq', (SELECT COALESCE(MAX(SUBSTRING("orderNumber" FROM 'DUH-[0-9]+-([0-9]+)')::int), 0) + 1 FROM orders), false);`. Symptom of drift: webhook 500 with `Unique constraint failed on the constraint: orders_orderNumber_key`.

## Frontend patterns

- **Auth state** — `apps/web/src/stores/auth.store.ts` (Zustand + localStorage persist, key `duhartist-auth`). Read via `useAuthStore((s) => s.token)` / `s.user`. Set via `setAuth(token, user)`; clear via `clearAuth()`.
- **All HTTP calls** go through `apps/web/src/lib/api.ts` (axios). Request interceptor injects `Authorization: Bearer <token>`. Response interceptor calls `clearAuth()` on 401.
  - `baseURL` = `(import.meta.env.VITE_API_URL ?? 'http://localhost:3000').replace(/\/$/, '') + '/api'`. Callers use `api.post('/auth/login')`, **not** `api.post('/api/auth/login')`.
- **All server data** goes through TanStack Query hooks in `apps/web/src/lib/queries/`. Never call `api.get`/`api.post` from a component (Rule #5). Response shapes parsed with the matching Zod schema from `@duhartist/shared` inside the hook's `queryFn`/`mutationFn`.
- **Pagination pattern** — `lib/queries/pagination.ts` exports `LIST_PAGE_SIZE`. Two infinite hooks: `useArtworksInfinite` (`lib/queries/artworks-infinite.ts`) and `useShopInfinite` (`lib/queries/shop-infinite.ts`). Both use `useInfiniteQuery` and return `{ data, fetchNextPage, hasNextPage, isFetchingNextPage }`. Pages that call them implement the "Load more" button pattern (see `/art`, `/shop`).
- **Forms** — `useForm` + `zodResolver(<schema from @duhartist/shared>)`. For each field: `<Label>` + plain `<input>` (or shadcn `<Input>` if the ref bug is fixed — it isn't) + inline `<p className="type-caption text-destructive">{errors.x?.message}</p>` with `id="x-error"` and `aria-invalid`/`aria-describedby` on the input.
- **Routes** — `apps/web/src/App.tsx`. Protected routes wrap their element in `<ProtectedRoute>`. Public routes live inside `<Shell>`; admin routes stay outside `<Shell>` (their own `AdminShell` layout). **All page components are `React.lazy` loaded** (4.8) — `Shell`, `ProtectedRoute`, `AdminShell` stay eager. Named-export admin pages use the `.then(m => ({ default: m.X }))` shim.
- **Toast** — `sonner`, mounted once in `main.tsx`. `toast.success`/`toast.error` from anywhere.

## Cart store (do not bypass)

- `apps/web/src/stores/cart.store.ts` — Zustand + `persist`, key `duhartist-cart`. Shape `{ items: CartItem[] }`. Actions: `addItem`, `removeItem`, `updateQuantity`, `clearCart`. Selectors: `selectItemCount`, `selectQuantityFor(variantId)`.
- **Keyed by `variantId`** — each variant is its own line. Do not key by `productId`.
- Components read via `useCartStore((s) => s.items)` and call actions directly. Do not fetch cart data from the server.
- `MAX_QUANTITY` (exported from store) caps per-variant quantity.
- On `/checkout/success`, `clearCart()` runs. If checkout creation succeeds but payment never completes, the cart remains — intentional.

## Pending items (deferred — don't lose)

### Phase 4 follow-ups (closed, kept for audit trail)

- ✅ **DRY `checkoutRequestSchema`** — still not done. `cart.ts` inlines a stricter shipping shape than `commerce.ts`. **Phase 5.3.**
- ✅ **`/cart` page** — still a drawer only. **Phase 5.7 (optional).**
- ✅ **Email HTML to template** — still inline. **Phase 5.7 (optional).**
- ✅ **Resend domain verification** — domain verified for sending. `rsend` CNAME backup channel still pending (does not block sending). **Phase 5.2.**
- ✅ **Image reordering in `ProductFormModal`** — still append-only. **Phase 5.6.**
- ✅ **Lighthouse production-build audit (4.8)** — done. `/` Perf 86, A11y 96. **Phase 5.1 close-out.**
- ✅ **`@axe-core/cli` on Brave** — use Lighthouse Accessibility instead (runs axe-core internally).
- ⚠️ **Contact form email notification** — attempted via Resend, abandoned due to DNS/domain-verification friction. Route is DB-only. See "Known issues" below. **Phase 5.5 (viewer) or 5.2 (retry email).**
- ⚠️ **A11y `/` 96 → 100** — one violation remains. **Phase 5.1.**

### Phase 5 block plan

- **5.0 Security rotation** — rotate Railway `POSTGRES_PASSWORD`, `JWT_SECRET`, `ADMIN_PASSWORD`, Cloudinary keys, Stripe keys, Resend key. Confirm `.env` untracked. *(Do first — non-negotiable.)*
- **5.1 A11y/Perf close-out** — one A11y violation on `/` → 100; Perf 86 → 90+ (CSS inlining or vendor `manualChunks`). Fold DESIGN.md corrections (cart badge, hero `srcSet`).
- **5.2 Resend `rsend` CNAME + optional contact email** — resolve `rsend` (verified or abandon); optionally re-add contact email notification with `from: 'DuhArtist <info@duhartist.com>'` and fire-and-forget try/catch.
- **5.3 Backend cleanup batch** — `optionalAuth` extraction, P2002 catch, `reqParam` helper, `GET /api/checkout/config`, `SendableOrder` type, `Set<OrderStatus>`, `sendOrderConfirmation` include, `PendingCheckout` cron, `checkoutRequestSchema` DRY.
- **5.4 `/admin/collections` CRUD + artwork collection picker** — the one real admin workflow gap.
- **5.5 Contact message viewer in admin** — `/admin/messages` page, `GET /api/contact`, `PATCH /api/contact/:id`, `readAt` migration.
- **5.6 Admin inner-page restyle** — page-by-page (Dashboard, Products, Orders, OrderDetail, Artworks, Music, Login).
- **5.7 `/cart` page + email template extraction** — optional.

## Auth contract (do not break)

- `JWTPayload` in `apps/api/src/lib/auth.ts` is `{ userId: string; email: string; role: string }`. Signed with exactly these keys; `requireAuth` attaches verified payload to `req.user`.
- `POST /api/auth/login` returns `{ token, user: { id, email, name, role, createdAt } }` — parsed by `loginResponseSchema` server-side before `res.json`.
- `GET /api/auth/me` returns `{ user: { id, email, name, role, createdAt } }` — parsed by `meResponseSchema`.
- `createdAt` fields always serialized with `.toISOString()` (ISO 8601 ending in `Z`).
- Route handlers reading `req.user` must import `AuthenticatedRequest` from `middleware/auth.ts`. Do NOT inline-cast.

## What exists today (verified working)

- Monorepo: pnpm workspaces + Turborepo. `pnpm dev` runs web + api together.
- `@duhartist/shared` package imported successfully by both apps. Built output at `packages/shared/dist/` — always rebuild after editing source.
- `apps/web` loads at http://localhost:5173 and in production at https://duhartist.com. Includes:
  - Public: Home (dark hero + gallery, art/music/shop strips w/ filters, texture), Art (`/art` with `?collection=` filter, masonry, pagination), ArtDetail, Music (spotlight + type-grouped strips + filters), MusicDetail (cover hero, streaming chips, tracklist w/ audio), Shop (grid + filters + pagination), ShopDetail (variant picker, add to cart), Checkout flow, CheckoutSuccess, CheckoutCancel, Contact (form + email line), About, NotFound
  - Admin: AdminLogin, AdminDashboard, AdminProducts, AdminOrders, AdminOrderDetail, AdminArtworks, AdminMusic
  - Shell: `GlobalCartButton` (fixed top-right), sidebar Navbar w/ logo wordmark + Connect/Music Pages dropdowns + copyright, mobile top bar w/ hamburger left, `PageFade`, `Footer` (newsletter + copyright + About/Contact)
  - Design: `@theme static` tokens (brand colors, spacing, shadows, `--sidebar-width`, `--container-max`), type scale (`type-display`/`type-h1`/`type-h2`/`type-h3`/`type-h4`/`type-body`/`type-body-lg`/`type-caption`), SVG noise texture on `body::before`, dark hero band on Home, `ButtonLink`, `Container` (with `max-w-(--container-max)`, not `w-`), `NavDropdown` (native `<details>` + route/outside/Escape close), `HorizontalStrip` (CSS columns scroller with muted scrollbar), `RevealImage` (IntersectionObserver + fade + `fadeOnly` variant), `PageFade` (route-keyed), `CartBadge` (bump on count change), reduced-motion kill switch
  - Accessibility (4.8 partial — 96 on `/`): skip-to-content link, mobile drawer focus trap + focus return, `aria-describedby` on Contact/AdminLogin errors, `focus-visible:ring` on custom buttons, `bg-foreground` cart badge (contrast fix). One violation remaining (Phase 5.1).
  - Performance (4.8): hero `hero-bg.webp` (232 KB, 1600w) + responsive `srcset` (800/1200/1600), explicit image dimensions, logo SVGO pass, route-level code splitting (`React.lazy` on all pages, `Suspense fallback={null}`), 175 KB JS chunk → 137 KB. Production Perf 86 (Phase 5.1 targets 90+).
- `apps/api` at http://localhost:3000 and production on Railway. Includes:
  - Health: `GET /api/health`, `GET /api/health/db`
  - Auth: `POST /api/auth/login`, `GET /api/auth/me`
  - Art: `GET/POST/PATCH/DELETE /api/artworks` (accepts `?collection=<slug>`), `GET /api/artworks/by-slug/:slug`
  - Music: `GET/POST/PATCH/DELETE /api/music-releases`, `GET /api/music-releases/by-slug/:slug`, track CRUD
  - Products: `GET/POST/PATCH/DELETE /api/products`, `GET /api/products/by-slug/:slug`, variant CRUD
  - Checkout: `POST /api/checkout/create-session`
  - Webhooks: `POST /api/webhooks/stripe` (raw body, signature, idempotent)
  - Orders: `GET /api/orders`, `GET /api/orders/:id`, `PATCH /api/orders/:id`
  - Uploads: `POST /api/uploads` — 100 MB cap per file
  - Contact: `POST /api/contact` — **DB-only, no email notification**
- **Production DB** — 14 artworks (4 collections, all `available: true`), 1 release (SRT) + 3 tracks, 3 products w/ variants, ≥1 verified live order (`DUH-2026-0001 | PAID | 1800`), `order_number_seq` + `pending_checkouts` present. `contact_messages` has real submissions.
- Railway PostgreSQL provisioned; admin user seeded (`iamduhartist@pm.me`, role `ADMIN`).
- Vercel deploys `apps/web` from `main`; Railway deploys `apps/api` from `main`. `duhartist.com` (and `www`) served by Vercel.

## Deployment (Phase 1 outcome — do not re-derive)

### Railway (API + DB)

- One project (`duhartist`) with services `Postgres` and `duhartist-api`.
- Root Directory empty (monorepo root). Build Command: `pnpm --filter @duhartist/shared build && pnpm --filter @duhartist/api exec prisma generate && pnpm --filter @duhartist/api build`. Start Command: `pnpm --filter @duhartist/api start`. Pre-deploy: `pnpm --filter @duhartist/api exec prisma migrate deploy`.
- Variables: `DATABASE_URL` = `${{Postgres.DATABASE_URL}}`; `JWT_SECRET`, `JWT_EXPIRES_IN`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `CORS_ORIGINS`, `NODE_ENV=production`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `RESEND_API_KEY`, `WEB_URL=https://duhartist.com`.
- `CORS_ORIGINS`: `http://localhost:5173,https://duhartist.com,https://www.duhartist.com,https://duhartist.vercel.app`.
- **Railway does NOT seed data automatically.** Run `scripts/seed-products.ts` once against `DATABASE_PUBLIC_URL` or create via admin UI. **After running any migration script, flip `available: true`** (see "Migration scripts" note above).

### Vercel (Web)

- Root Directory: `apps/web`. Framework: Vite. Output: `dist`.
- `VITE_API_URL` = pure domain, no trailing slash, no `/api`. **Must be declared in `turbo.json` under `globalEnv`** or Turbo strips it.
- `vercel.json` with SPA rewrite inside `apps/web/vercel.json`.
- Env var changes require a new deployment (Vite inlines at build time).
- Hobby plan: commit author email must match Vercel account owner.

### Stripe Dashboard webhook

- Endpoint: `https://<railway-api-domain>/api/webhooks/stripe`, events: `checkout.session.completed`.
- Signing secret goes into Railway `STRIPE_WEBHOOK_SECRET`. Local `.env` keeps the *CLI's* `whsec_` from `stripe listen` — different values, don't swap.
- Local: `stripe listen --events checkout.session.completed --forward-to localhost:3000/api/webhooks/stripe`.
- `stripe trigger payment_intent.succeeded` is not useful — webhook handles `checkout.session.completed` only.

### Resend (Email)

- Domain `duhartist.com` verified for **sending** (Resend → Domains → green). `rsend` CNAME backup channel still pending — does not block sending.
- `RESEND_FROM_EMAIL=info@duhartist.com` set in Railway.
- **Contact form is DB-only** — no email notification (see "Known issues"). Order confirmation emails do send via `sendOrderConfirmation`.

## AI Pairing Protocol

For any new code, respond with:
1. What it does (one sentence)
2. Why this project needs it
3. The code (complete, copy-pasteable)
4. What to verify

No history lessons. No tangents. Focus on the current block.

## Known issues / fixes learned

[unchanged verbatim from prior CONVENTIONS except Phase 4 additions + two new Phase 4.10 entries. All entries below still apply.]

- Prisma CLI version pinned to `7.x`; not `latest` (v8 RC breaks commands).
- Vite caches deps in `apps/web/node_modules/.vite`. `504 (Outdated Optimize Dep)` → kill dev, `rm -rf apps/web/node_modules/.vite`, restart.
- Port 5174 means 5173 is in use: `lsof -ti:5173 | xargs kill -9`.
- zsh `!` in double quotes triggers history expansion. Use single quotes or `set +H`.
- macOS smart quotes can corrupt pasted JSON. Disable in Terminal → Settings → Profiles → Keyboard.
- `DATABASE_URL` differs by context: local dev = `localhost:5432`; prod seeding = `DATABASE_PUBLIC_URL`; deployed API = internal template URL (set in Railway dashboard). Running `prisma migrate dev` against prod is the Phase 2 mistake.
- `Database "generousking" does not exist` → adapter mis-parsing URL (see `src/lib/prisma.ts`).
- After editing `.env`, restart `pnpm dev`.
- macOS `cat` lacks `-A`; use `cat -vet` or `sed -n '...p' | od -c`.
- `node --input-type=module -e "import { x } from '@duhartist/shared'"` only works from `apps/api` or `apps/web` (only dirs with the symlink).
- Nested directory imports in shared need `/index.js`; file imports need `.js`.
- `@duhartist/shared` "no exported member X" at runtime but `tsc` passed → stale `dist/` (rebuild), extension-less re-exports in `dist/index.js`, or invalid `package.json`.
- shadcn `base-vega` `Input` doesn't forward refs — use raw `<input>` with className string. **Phase 4 formalized this as Rule #12.**
- shadcn `base-vega` `<Button asChild>` may render duplicate elements. **Phase 4 banned `asChild` entirely (Rule #11); use `ButtonLink`/`ExternalButtonLink`.**
- Railway/Vercel build from `origin/main`. `git ls-tree -r origin/main --name-only <path>` before deploying.
- Railway "Redeploy" reuses old snapshot; use "Deploy Latest Commit".
- Vercel Hobby blocks deploys when commit author email ≠ account owner.
- 405 on deployed POST → `VITE_API_URL` malformed (relative path, trailing slash, or missing `/api`).
- Seed prod: point `DATABASE_URL` at `DATABASE_PUBLIC_URL`, run seed, revert. `railway run` injects internal URL (unreachable). `railway ssh` has no `pnpm`/`npx`.
- `railway run -- psql $DATABASE_URL` does not work (shell expands `$DATABASE_URL`; internal URL unroutable). Use `DATABASE_PUBLIC_URL` single-quoted.
- `PUB=$(railway variables ... | grep '^DATABASE_PUBLIC_URL=')` can be empty — `echo "PUB=[$PUB]"` first.
- Zod: `.nullable()` vs `.optional()` — create schemas need `.nullable().optional()` for optional Prisma columns.
- Cloudinary upload timeout: set `timeout: 300000` and compress WAVs to AAC/M4A before upload.
- macOS folder names can contain invisible `\xa0`. Debug with `python3 -c "import os; print(repr(os.listdir('/path')))"`.
- `tsx` must run from `apps/api`.
- Migration scripts expect `cwd = apps/api`.
- Stripe metadata caps at 500 chars per value. **Do not put payloads in Stripe metadata** — persist to `pending_checkouts`, pass only the cuid.
- Webhook idempotency must run BEFORE the `PendingCheckout` lookup.
- Order number sequence drift — reset with `setval` query (see Commerce contract).
- Resend rejects reserved domains (`example.com`, etc.).
- `stripe listen` now requires `--events`.
- `stripe trigger payment_intent.succeeded` is a dead end — the webhook handles `checkout.session.completed` only.
- **psql `$DATABASE_PUBLIC_URL` empty** → falls back to local Unix socket, errors `database "<your-mac-username>" does not exist`. `export DATABASE_PUBLIC_URL="..."` in the current terminal first; `psql "$DATABASE_PUBLIC_URL" -c 'SELECT 1;'` to verify.
- **Railway `DATABASE_PUBLIC_URL` host is `*.proxy.rlwy.net`** (TCP proxy), not `*.railway.app` (HTTP). Copy the exact string from Railway → Postgres → Variables; don't construct it.

**Phase 4 additions:**

- **`@theme inline` doesn't emit unused tokens.** Use `@theme static` for Phase 4 tokens. `inline` defers to `:root` vars (which don't exist for literal values). Symptom: `getComputedStyle` returns `''` for every token.
- **`fetchpriority` must be passed via spread, not as a direct JSX attribute.** React's TS types reject lowercase `fetchpriority` as a direct prop (`Property 'fetchpriority' does not exist on type 'ImgHTMLAttributes'`); passing `fetchPriority` (camelCase) triggers a runtime warning. Fix: `{...{ fetchpriority: 'high' }}` or `{...(cond ? { fetchpriority: 'high' } : {})}`. The spread bypasses TS's excess-property check and React renders the lowercase DOM attribute.
- **`lucide-react` v1 removed all brand icons.** `Instagram`, `Youtube`, `Facebook`, `Twitter`, `Github`, `Linkedin` are gone. Use generic alternatives (`Mail`, `ExternalLink`, `Music`, `Play`, `Cloud`, `Disc3`) or inline SVGs. Symptom: `Module '"lucide-react"' has no exported member 'Instagram'` — this is `tsc`, not a runtime crash.
- **`@axe-core/cli` cannot find Brave's Chromium binary** on macOS (`chromedriver` mismatch). Two workarounds: (1) `--chromedriver-path=/Applications/Brave Browser.app/Contents/MacOS/Brave Browser`, (2) use Lighthouse Accessibility (runs axe-core rules internally) instead.
- **Lighthouse numbers from a Vite dev server are noise.** Dev server = unbundled modules, no minification, no compression, HMR sockets open. Run `pnpm build && pnpm preview`, audit `http://localhost:4173` in Brave Incognito. Dev-server LCP of 100s means "dev server," not "page is slow."
- **`@theme` merged into the existing `@theme inline` block fails silently.** Tailwind v4 accepts one `@theme` per stylesheet; a second one is dropped. Symptom: tokens in the second block never appear in `getComputedStyle` even though the source is correct. Fix: merge into the existing block.
- **`Container` with `w-(--container-max)` forces 1280px overflow on mobile.** `w-` sets `width`, not `max-width`. Must be `w-full max-w-(--container-max)` so the container shrinks below the max. Symptom: `document.documentElement.scrollWidth > window.innerWidth` at mobile widths; `Container`'s `getBoundingClientRect().width` is exactly 1280 regardless of viewport.
- **`document.documentElement.scrollWidth === window.innerWidth` is the correct overflow check**, not `.scrollWidth === 0` or `overflow === hidden` on `body`. Run at 320/375/768/1024/1280/1440/1920 with DevTools device emulation off and on.
- **`details` + `summary` chevron rotation** uses `group/nav` + `group-open/nav:rotate-180`. The `[open]` pseudo-class on `<details>` is what the `group-open` variant matches. Don't try to use `peer` or React state for this — native CSS is the right pattern.
- **Image priority trade-off.** "Eager + `fetchpriority='high'` on the first N tiles" improves LCP but competes with the browser's own heuristics. On `/art` with 14 items, eager-loading the first 6 is the practical ceiling — beyond that, downloads contend for bandwidth and start delaying the LCP image. On `/shop` with 3 items, all 3 eager is fine. Don't eager everything.
- **`<audio>` autoplay is blocked without user gesture.** The tracklist preview pattern sets `audioRef.current.src` and calls `.play()` inside a click handler — user gesture present, playback succeeds. If you ever move play() into an effect, it'll be blocked and the `catch` swallows it silently. Symptom: track highlights but no sound.
- **`IntersectionObserver` in `useInView` with `once: true` unobserves after first hit.** That's the memory-safe default. If a future reveal needs to re-trigger (e.g. animate in/out), pass `once: false` — but that leaks an observer per cycle unless the component unmounts.
- **`prefers-reduced-motion` kill switch must be a global `!important` block**, not per-component. `*{animation-duration: 0.01ms !important}` at the end of `index.css` is the correct pattern; individual `.reveal`, `.page-fade`, etc. don't need their own media queries once the global block exists (but keeping both is harmless and clearer).

**Phase 4.10 additions:**

- **Migrated content defaults to invisible.** The migration scripts (`migrate-wordpress-artworks.ts`, `migrate-local-music.ts`, `seed-products.ts`) create records with the schema default `available`/`active` = `false`. The public `GET /api/artworks` (and music/products equivalents) filter `available: true` for anonymous users. After running any migration script against prod, flip the flags: `UPDATE artworks SET available = true;` (and the music/products equivalents). Symptom: `psql` shows rows but the site renders empty; `prisma.artwork.count()` (no where) returns 14 while the route returns `total: 0`. Diagnosed in 4.10 — cost hours. Do not re-diagnose.
- **Contact form is DB-only.** `POST /api/contact` writes to `contact_messages` and returns 201. No email notification (Resend attempted, abandoned due to domain-verification friction). Check submissions with:
  `psql "$DATABASE_PUBLIC_URL" -c 'SELECT name, email, subject, message, "createdAt" FROM contact_messages ORDER BY "createdAt" DESC;'`
  The success toast confirms the DB write only — not email delivery. Phase 5.5 adds an admin viewer; Phase 5.2 optionally re-adds email notification (corrected `from: 'DuhArtist <info@duhartist.com>'` + fire-and-forget try/catch).
- **Hero source is portrait (3300×5100), not landscape.** `hero-bg.png` is a 12.67 MB portrait export; the hero band is landscape and crops it via `object-cover`. WebP at 1600w is 232 KB; `srcSet` variants are 800w (~70 KB) and 1200w (~150 KB). `<img>` uses `width={1600} height={2473}` (source ratio, not rendered box) and `sizes="(max-width: 768px) 100vw, 50vw"`. Long-term: real landscape hero source (Phase 5 or later). Do not swap hero art without re-running the srcset generation.
- **Logo SVGs were 143 KB each.** `logo-wordmark-white.svg` / `logo-wordmark-black.svg` were oversized; SVGO pass + explicit `width`/`height` on the `<img>` refs. If a future logo export is large again, check for base64-embedded raster (`<image href="data:image/png;base64,` — needs real vector export, SVGO won't help) vs real paths (SVGO it).
- **Route-level code splitting uses `React.lazy` + `Suspense fallback={null}`.** All `pages/*` are lazy; `Shell`, `ProtectedRoute`, `AdminShell` stay eager. Named-export admin pages need the `.then(m => ({ default: m.X }))` shim — `React.lazy` requires a `default` export. If you get `Element type is invalid` on `/admin/artworks` or `/admin/music`, the shim is missing.
- psql URL syntax — psql "$postgresql://..." fails because $ triggers variable expansion. Correct: psql 'postgresql://...' (single-quoted) or export DATABASE_PUBLIC_URL='...' then psql "$DATABASE_PUBLIC_URL".
- Railway variable changes are staged, not live — you must click Deploy in the pending-changes banner. Redeploying code or restarting the service does not apply variable edits.
- Railway Postgres password rotation — use the Regenerate button on the Postgres service. Manually editing POSTGRES_PASSWORD / PGPASSWORD desyncs the variable from the DB. If already desynced, reset via Console (trust auth temporarily → ALTER USER → restore scram-sha-256).
- users table columns — id, email, passwordHash, name, role, createdAt, updatedAt. The password field is passwordHash, not password. (Add to Auth contract section.)
- ! in zsh double quotes — triggers history expansion. Use single quotes or a heredoc for passwords containing !.
- tsx --eval compiles to CJS — no top-level await. Wrap in async function main() or use a temp file with tsx /tmp/file.ts.
- .gitignore has .env listed 3× — dedupe in 5.3.
- Never paste secrets in chat — the Postgres password ZmvEvGjshYdGKYkkVCbtnkkvzErnMRyc and the earlier .env were both leaked this way. When running psql, export the variable first and reference it — the value never appears in the transcript.