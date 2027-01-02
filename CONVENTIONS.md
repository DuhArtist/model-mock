# DuhArtist — Project Conventions

Paste this file at the start of any AI chat about this project.

<!-- CHANGED: added "Doc status" note so future readers know this was reconstructed against deployed state -->

## Doc status

Reconstructed against the deployed state (schema, routes, App.tsx). Last verified:
- Lighthouse: **Perf 96, A11y 98** (production build, Brave Incognito).
- Stripe: **live mode** — one verified live order completed.
- Contact email notification: **live** (Resend).
- Secrets: no secret values appear in this file. Never paste secrets here.

## Stack

- Frontend: React 18 + Vite + TypeScript + Tailwind CSS (v4 — CSS-first `@theme`) + shadcn/ui
- Backend: Express + TypeScript + Prisma 7 (with `@prisma/adapter-pg`) + PostgreSQL
- Shared: Zod schemas in `packages/shared/src/schemas/`
- State (UI): Zustand
- State (server data): TanStack Query
- Auth: JWT + bcrypt (admin only — no customer accounts in Phase 1)
- Uploads: Cloudinary
- Email: Resend
- Payments: Stripe Checkout (hosted), **live mode**
- Rich text: TipTap (StarterKit + Link + Placeholder)
- Drag-and-drop: dnd-kit (via `DragSortableTable`)
- Icons: lucide-react
- Fonts: DM Serif Display (display) + Archivo 300/400/500/700 (body), both via `@fontsource`
- Deploy: Vercel (frontend, **Pro**) + Railway (backend + DB, **Hobby**)

## Monorepo Structure

duhartist/
apps/
  web/                   # React frontend
    public/
      images/
        hue-bars/        # Per-artwork hue bar PNGs (served statically)
    src/
      components/
        ui/              # shadcn primitives + RichTextEditor, RichTextView, sonner
        layout/          # Navbar, Footer, Shell, PageHeader, HueBar, HueBarProvider,
                         # ProtectedRoute, ScrollToTop, BackToTop, ContentProtectionGate
        admin/           # Admin-specific pickers + forms + DragSortableTable
        home/            # Home page strips + FilterButtons + HorizontalStrip
        art/             # MasonryGrid, ArtTile, MiniStore, MiniProductCard
        shop/            # ProductCard, CartDrawer
        motion/          # PageFade, RevealImage, BadgeBump
        primitives/      # ButtonLink, ExternalButtonLink
      pages/             # One file per route
      pages/admin/       # Admin pages (named exports — lazy shim required)
      stores/            # Zustand stores (one per feature)
      lib/               # api, utils, query-client, cloudinary, imagePriority,
                         # hueBars, sanitize, collections, queries/*, hooks/*
      main.tsx
  api/                   # Express backend
    prisma/
      schema.prisma
      seed.ts
      migrations/
    scripts/             # one-off migration/backfill scripts
    src/
      routes/            # One file per resource + hue-bars.ts, collections.ts
      middleware/        # auth.ts, req-param.ts
      lib/               # prisma.ts, auth.ts, alerts.ts, stripe.ts, cloudinary.ts,
                         # hueBars.ts, email/
      generated/         # Prisma 7 client output (gitignored)
      index.ts
    public/
      images/
        hue-bars/        # NOT used — hue bars are served by web; API only lists them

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
- **Shared schema index** (`packages/shared/src/schemas/index.ts`) re-exports: `common`, `auth`, `artwork`, `music`, `collection`, `commerce`, `newsletter`, `contact`, `health`, `cart`. Add new domains here.
- **Artwork list response shape.** `GET /api/artworks` returns `collection: { id, slug, title } | null` per item (Prisma `include` on the `Collection` relation). `artworkSchema` in shared mirrors this via `.nullable().optional()`; `createArtworkSchema` omits it. `GET /api/artworks` also accepts `?collection=<slug>` (client-facing filter, resolved server-side to `collectionId`). The `?collectionId=<cuid>` form is still supported for admin.
- **Artwork list response — `.meta.optional()` in the shop equivalent.** `GET /api/products` returns `{ products }` with no `meta` (Phase 3 shape). The `shop-infinite` hook treats `meta` as optional and derives `hasNextPage` from it. Do not assume pagination on `/api/products` without checking.

<!-- NEW: documented schema additions that had drifted out of CONVENTIONS -->
## Schema — current model surface (verified against schema.prisma)

### Artwork additions
- `imageUrls String[] @default([])` — additive. Primary image is `imageUrls[0] ?? imageUrl`. `imageUrl` remains for legacy/migration compatibility.
- `ArtworkRelated` explicit join table — bidirectional related artworks with `sortOrder`, `@@unique([sourceId, targetId])`. Relations `relatedTo` (source) / `relatedFrom` (target).
- `collection` relation with `onDelete: SetNull`; `audioCompanion` (Track) and `soundsLike` (MusicRelease) both `onDelete: SetNull`.
- `connectedProducts` M-N via `ArtworkConnectedProducts`.
- Indexes: `[collectionId]`, `[audioCompanionId]`, `[soundsLikeId]`.

### Product additions (sale pricing — Phase E1)
- `salePriceCents Int?`, `salePercent Int?`, `saleStartAt DateTime?`, `saleEndAt DateTime?` — sale pricing fields.
- `ProductRelated` explicit join table — bidirectional related products with `sortOrder`, `@@unique([sourceId, targetId])`. Relations `relatedTo` / `relatedFrom`.
- `isFeatured`, `digitalFiles String[]`, `inventoryCount Int?`, `etsyUrl`, `gumroadUrl` (already in Phase Polish).
- Indexes: `[category]`, `[active]`, `[isFeatured]`.

### Newsletter (new domain)
- `NewsletterSubscriber`: `email @unique`, `name?`, `confirmed Boolean @default(false)`, `confirmToken @unique`, `source?`, `unsubscribedAt?`. Indexes: `[confirmed]`.
- Shared schema: `newsletter` (re-exported from schemas/index.ts).

### Contact additions
- `ContactMessage`: `readAt DateTime?`, `repliedAt DateTime?`. Indexes: `[readAt]`, `[createdAt]`.
- Admin viewer at `/admin/messages`; route `GET /api/contact`, `PATCH /api/contact/:id` (mark read/replied).
- **Email notification is live** (Resend, `from: 'DuhArtist <info@duhartist.com>'`, fire-and-forget try/catch). The old "DB-only" note is obsolete.

### User
- `role Role @default(ADMIN)`, enum `Role { ADMIN, EDITOR }`. Password field is `passwordHash` (not `password`).

<!-- CHANGED: routes list now reflects index.ts -->
## API routes (current — verified against apps/api/src/index.ts)

### Health / debug
- `GET /api/health`, `GET /api/health/db`, `GET /api/debug/count`

### Auth
- `POST /api/auth/login`, `GET /api/auth/me`

### Art / Collections
- `GET/POST/PATCH/DELETE /api/artworks` (accepts `?collection=<slug>`), `GET /api/artworks/by-slug/:slug`
- `GET/POST/PATCH/DELETE /api/collections` — **new**, CRUD for collections

### Music
- `GET/POST/PATCH/DELETE /api/music-releases`, `GET /api/music-releases/by-slug/:slug`, track CRUD

### Products
- `GET/POST/PATCH/DELETE /api/products`, `GET /api/products/by-slug/:slug`, variant CRUD

### Checkout / Webhooks / Orders
- `POST /api/checkout/create-session` (public)
- `POST /api/webhooks/stripe` (raw body, signature, idempotent) — mounted at `/api/webhooks` before `express.json()`
- `GET /api/orders`, `GET /api/orders/:id`, `PATCH /api/orders/:id`, `DELETE /api/orders/:id` (admin, hard delete with cascade)

### Uploads / Contact / Hue bars
- `POST /api/uploads` — 100 MB cap per file
- `POST /api/contact` (public) + admin `GET /api/contact`, `PATCH /api/contact/:id`
- `GET /api/hue-bars` — lists filenames in `apps/web/public/images/hue-bars/` via `fs.readdir`, 30s in-memory cache, returns `{ bars: string[] }`. Public.

### Error handling (global, in index.ts)
- Prisma `P2002` (unique-constraint violation) → generic 409 `{ error: 'A record with that unique value already exists' }`. Routes that want a specific message still catch inline.
- Helpers like `reqParam()` throw `Error` with `.status` set; the error middleware reads it and returns that status. Status >= 500 logs `Unhandled route error:` and returns `Internal server error` (with `message` attached in the body).
- **Route-level 500s**: if the route throws before the middleware (e.g. Stripe rejects with `StripeInvalidRequestError`), the middleware catches it and returns 500 with the message. Fix the underlying cause (see Known issues: amount_too_small).

### PendingCheckout prune
- Production only (`NODE_ENV === 'production'`). Hourly `setInterval` + one boot-time run. Deletes rows older than 24h. Logs `Pruned N stale pending_checkout row(s)`.

<!-- NEW: the amount_too_small lesson from the live launch -->
## Known issues — additions from live launch

- **Stripe `amount_too_small`** — Stripe rejects any Checkout Session whose total due is below $0.50 USD (`code: 'amount_too_small'`, HTTP 400). This surfaces as a 500 from `/api/checkout/create-session` because the error middleware wraps it. Cause is almost always a product price (or active sale price) below 50 cents. Fix: raise the price to ≥ $0.50. Optional guard: add `if (totalCents < 50) throw ...` in `checkout.ts` before the Stripe call so the client gets a friendly 400 instead of a 500. Diagnosed on first live order.
- **Live vs test Stripe keys** — the live launch requires `STRIPE_SECRET_KEY` to be `rk_live_...` (restricted key) or `sk_live_...`, and `STRIPE_WEBHOOK_SECRET` to be the `whsec_...` from the **live-mode** webhook endpoint. The webhook endpoint URL is the Railway API: `https://chic-vitality-production-a921401c.up.railway.app/api/webhooks/stripe`. Event: `checkout.session.completed`. Restricted key permissions: Checkout Sessions **Write** (includes Read); Payment Intents Read; Events Read. Do **not** grant Webhook Endpoints write.
- **Railway variable changes are staged** — updating a variable in the Railway dashboard does not take effect until you click **Deploy** in the pending-changes banner (or redeploy). Symptom: code reads the old value.
- **Railway plan is Hobby** — resource quota is smaller than Pro. If self-hosting Umami (or any second service), set a usage hard limit in the workspace and keep the footprint minimal (no Redis; separate Postgres DB for analytics, not mixed with production).
- **Stripe webhook hitting the wrong API** — the Dashboard endpoint URL is what matters. If the local API terminal shows no webhook activity after an order, Stripe is hitting a different endpoint (e.g. Railway). Check Stripe Dashboard → Developers → Webhooks.
- **`format=auto` rejected by Cloudinary's `/image/download` API** — `private_download_url(publicId, 'auto')` fails with "Invalid extension in transformation: auto". For digital product delivery, **attach the files to the email** instead (Resend `attachments`) — no download URLs at all.

- **Never paste secrets into chat or docs.** The Postgres password and an earlier `.env` were both leaked into an AI chat transcript this way. The leaked password was rotated via Railway's **Regenerate** button on the Postgres service (not by editing `POSTGRES_PASSWORD` — that desyncs the variable from the DB). Rule going forward: when running `psql`, export the variable first and reference `"$DATABASE_PUBLIC_URL"` so the value never appears in the transcript. Scrub `CONVENTIONS.md` for secret-shaped strings before pasting it anywhere.

- **Stripe Checkout requires an account/business name.** `StripeInvalidRequestError: In order to use Checkout, you must set an account or business name at https://dashboard.stripe.com/account.` Surfaces as 500 from `/api/subscriptions/create-checkout` (error middleware wraps it). Fix: set Account name in Stripe Dashboard → Settings → Account. (Hit on the Mock fork, 2027-01-02.)
- **Stripe webhook endpoint URL must be the full path** — `https://<api-host>/api/webhooks/stripe`, not the bare host. Bare host → POST to `/` → 405, `pending_webhooks` stays 1, no DB row. Symptom: checkout succeeds, `/account` still shows the old tier.
- **Stripe webhook `400 Invalid signature`** — `STRIPE_WEBHOOK_SECRET` doesn't match the signing secret of the endpoint that sent the event (rotated on recreate, or copied from a sibling endpoint). Fix: reveal the secret on the correct endpoint → Railway variable → **Deploy**.
- **Stripe Customers list empty** — Checkout Sessions created with `customer_email` and no `customer_creation: 'always'` produce a **guest customer** (`cus_...` exists, stored on the subscription, not listed in Dashboard → Customers). Add `customer_creation: 'always'` to `create-checkout` to get a manageable Customer. (Hit on the Mock fork.)

- **`CORS_ORIGINS` trailing slash** — Railway's dashboard re-adds a trailing `/` to URL-shaped variable values. `cors({ origin: allowedOrigins })` does exact string matching, so `https://app.example.com/` ≠ browser `Origin: https://app.example.com` → no `Access-Control-Allow-Origin` header → browser blocks. Fix: normalize in `index.ts` — `.map((s) => s.trim().replace(/\/$/, ''))`. Don't rely on editing the Railway value.

- **`VITE_*` env vars on Vercel must be type Config, not Secret.** Vercel rejects Secret for public framework prefixes (`VITE_`, `NEXT_PUBLIC_`): "Remove the public framework prefix to keep this value private." Value must include the scheme (`https://...`) — a bare host resolves as a relative URL in the browser and POSTs to the frontend origin (405). Env changes require a **redeploy with build cache OFF** (Vite inlines `VITE_*` at build time).

<!-- CHANGED: Lighthouse numbers corrected to current -->
## Performance / accessibility (current)

- Production build, Brave Incognito, `pnpm build && pnpm preview` → `http://localhost:4173`.
- **Perf 96, A11y 98** (was: A11y 96→100, Perf 86→90+). The old open items are closed.
- Dev-server Lighthouse numbers are noise (unbundled modules, no minification, HMR sockets). Always audit the production build.

<!-- NEW: analytics + template framing -->
## Analytics (Umami, self-hosted)

- Umami deployed on Railway (separate Postgres DB, no Redis). Tracking script in `apps/web`. Cookieless by default.
- Custom events: `product_view`, `add_to_cart`, `checkout_start`, `checkout_success`, `contact_submit` via `umami.track(...)`.
- Set a Railway workspace usage hard limit to avoid surprise charges on the Hobby plan.

## Template framing (Ecosystems as a product)

- **DuhArtist** = the parent reference implementation of an "Ecosystem."
- **Ecosystems** = the productized service: fork the template per client, customize brand tokens + content model + enabled features, deploy under the client's domain.
- **Fork model**: repo-per-client (matches Vercel/Railway per-project deploy, keeps client data isolated). Not multi-tenant.
- **Mock Model's Ecosystem** = sales asset built *from* the template (dogfooding). Scope to three pitch-carrying features: content protection/paywall, direct messaging/booking, payment flow. Compliance architecture (age verification hook, moderation hooks, processor-friendly structure) is the differentiator and should be documented as own IP.
- **DashBored** = independent product line (browser-based desktop customizer). Not part of the Ecosystem template.
- **Protection (zero-cost now)**: copyright is automatic; closed license + client contract non-redistribution clause; "DuhArtist" / "Ecosystems" common-law use rights. Federal trademark registration deferred until first client revenue.

<!-- CHANGED: Phase status reflects live launch + current doc -->
## Phase status

### Phase 1–4, Phase Polish (P0–P11), Phase 5 — COMPLETE
### Phase A (live sales) — COMPLETE (one verified live order, Stripe live mode)
### Phase B (analytics) — IN PROGRESS (Umami)
### Phase C (template audit + docs) — IN PROGRESS (this file)
### Phase D (mock) — pending
### Phase E (first client) — pending
### Parallel: DashBored cleanup — pending (non-blocking)

## Stripe Dashboard webhook (production)

- **Endpoint URL:** `https://chic-vitality-production-a921401c.up.railway.app/api/webhooks/stripe`
- **Mode:** live
- **Events:** `checkout.session.completed`
- **Signing secret:** `STRIPE_WEBHOOK_SECRET` in Railway Variables (live `whsec_` from the live-mode endpoint)
- **API key:** `STRIPE_SECRET_KEY` in Railway Variables — restricted key (`rk_live_...`) with Checkout Sessions Write, Payment Intents Read, Events Read. Full-access `sk_live_...` also works but is not recommended.
- **Local dev:** `stripe listen --events checkout.session.completed --forward-to localhost:3000/api/webhooks/stripe` — the CLI's `whsec_` goes in `apps/api/.env` (local only — different from Railway)

## Contact

- `POST /api/contact` writes to `contact_messages` and fires a Resend email notification (`from: 'DuhArtist <info@duhartist.com>'`, fire-and-forget try/catch). Admin viewer at `/admin/messages` (`GET /api/contact`, `PATCH /api/contact/:id` for `readAt`/`repliedAt`).
- Check submissions with:
  `psql "$DATABASE_PUBLIC_URL" -c 'SELECT name, email, subject, message, "createdAt", "readAt" FROM contact_messages ORDER BY "createdAt" DESC;'`

## Auth contract (do not break)

- `JWTPayload` in `apps/api/src/lib/auth.ts` is `{ userId: string; email: string; role: string }`. Signed with exactly these keys; `requireAuth` attaches verified payload to `req.user`.
- `POST /api/auth/login` returns `{ token, user: { id, email, name, role, createdAt } }` — parsed by `loginResponseSchema` server-side before `res.json`.
- `GET /api/auth/me` returns `{ user: { id, email, name, role, createdAt } }` — parsed by `meResponseSchema`.
- `createdAt` fields always serialized with `.toISOString()` (ISO 8601 ending in `Z`).
- Route handlers reading `req.user` must import `AuthenticatedRequest` from `middleware/auth.ts`. Do NOT inline-cast.

## Rules (unchanged — still in force)

1. Types are mandatory. No any. Use Zod schemas as the source of truth; infer types from them.
2. Shared schemas live in packages/shared. Frontend and backend both import from @duhartist/shared.
3. One route file per resource. e.g., routes/artworks.ts, routes/music.ts.
4. One Zustand store per feature. e.g., stores/cart.store.ts.
5. API calls use TanStack Query. Never fetch directly in components.
6. Forms use React Hook Form + Zod. No local form state.
7. Errors surface via toast. Never alert() or console-only.
8. File names: components PascalCase, everything else kebab-case.
9. Secrets stay in .env. Never commit keys, connection strings, or API tokens. Never paste them into chat or docs.
10. Keep files under 200 lines. Split when they grow.
11. **`<Button asChild>` is banned.** Use `ButtonLink` (internal links) or `ExternalButtonLink` (external). Both in `components/primitives/ButtonLink.tsx`. shadcn's `base-vega` `<Button asChild>` can render a duplicate element — this ban is the permanent fix.
12. **Raw `<input>` / `<textarea>` with the shadcn className string** for any RHF-registered field. shadcn `base-vega` `Input`/`Textarea` don't forward refs, so `form.register(...)` silently drops input. Workaround string: `'flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-sm transition-colors ...'` — see `AdminLogin.tsx`, `Contact.tsx` for the canonical versions.

## AI Pairing Protocol

For any new code, respond with:
1. What it does (one sentence)
2. Why this project needs it
3. The code (complete, copy-pasteable)
4. What to verify

- **One complete solution per response.** Do not post a first draft and then amend it later in the same message ("actually, use this instead"). Analyze fully, state the options if there are multiple, wait for a choice, then give the complete code. Half-applied edits cause mismatches (e.g. state renamed in one place but referenced by the old name elsewhere) that waste a round.
- **If multiple solutions exist**, list them first with a recommendation, get the pick, then code.

No history lessons. No tangents. Focus on the current block.