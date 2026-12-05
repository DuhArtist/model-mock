# DuhArtist — Project Overview

A monorepo for the DuhArtist portfolio + store. Art and music are paired:
every artwork can have an audio companion (a track), and every release can
have visual companions (artworks). The shop sells physical prints and
digital downloads.

## Stack

- **Monorepo**: pnpm workspaces + Turborepo
- **API** (`apps/api`): Express + Prisma + PostgreSQL, Cloudinary, Stripe, Resend
- **Web** (`apps/web`): React 18 + Vite + React Router + TanStack Query + Zustand + Tailwind
- **Shared** (`packages/shared`): Zod schemas + inferred TS types used by both sides

## Apps / Packages

| Path | Purpose |
|---|---|
| `apps/api` | REST API, auth (JWT admin), uploads, Stripe checkout + webhooks, transactional email |
| `apps/web` | Public site + `/admin` console |
| `packages/shared` | Single source of truth for API contracts (`schemas/`) and inferred types |

## Public routes (`apps/web`)

`/` · `/art` · `/art/:slug` · `/music` · `/music/:slug` · `/shop` · `/shop/:slug` ·
`/contact` · `/about` · `/checkout` · `/checkout/success` · `/checkout/cancel`

## Admin routes (`/admin`, JWT-protected)

`/admin` · `/admin/artworks` (now includes Collections as a tab) · `/admin/music` ·
`/admin/products` · `/admin/orders` · `/admin/orders/:id` · `/admin/messages`

`/admin/collections` redirects to `/admin/artworks?tab=collections`.

## Data model (top-level)

- **Artwork** ↔ **Collection** (many-to-one, SetNull on delete)
- **Artwork** ↔ **Track** via `audioCompanionId` (many-to-one, SetNull) — "Audio Companion"
- **MusicRelease** ↔ **Artwork** via `MusicRelease.visualCompanions` (many-to-many, implicit) — "Visual Companions"
- **Artwork** ↔ **Product** via `Artwork.connectedProducts` (many-to-many, implicit) — "Connected Products" / "Mini-Store"
- **Product** ↔ **Product** via `relatedTo` / `relatedFrom` (many-to-many, implicit) — "Related Products"
- **Order** → **OrderItem** (cascade); each `OrderItem` snapshots `{ name, image, variantLabel, priceAtPurchase }`
- **ProductVariant** — retained for APPAREL / CANVAS / NOVELTY; DIGITAL uses `digitalFiles[]`; PRINT uses `inventoryCount`

## Sorting rules

- **Artwork.sortOrder** — starts at `1` = latest. Scoped per collection.
- **MusicRelease.sortOrder** — starts at `1` = latest. Scoped per `type`.
- **Product.sortOrder** — starts at `1` = latest. Global (single scope).
- On create: prepend (`sortOrder = 1`, existing `+= 1`).
- On collection/type change: close gap in old scope, prepend in new scope.
- On delete: close gap.
- Manual reorder via `PATCH /reorder` accepting `{ ids: string[] }` (array order = 1..N).

## Conventions (see `CONVENTIONS.md`)

- Prices stored as integer **cents** everywhere (DB, API, shared types).
  Convert to dollars only at the presentation boundary.
- Zod schemas in `packages/shared` are the contract; server validates every
  body/query, client parses every response.
- Admin writes go through `requireAuth` + `requireAdmin` middleware.
- Rich text is **HTML** produced by TipTap, sanitized on render (DOMPurify).

## Phase Polish (this release) — summary

- Global: image protection + admin screenshot bypass, BackToTop, eager-first images, 2s toasts, rich text everywhere
- Navbar: submenu style unification, admin toggle
- Admin: drag-reorder, latest-first sorting, TipTap descriptions, new artwork fields (Muse, Word Spoken, Audio Companion, Connected Products), visual companions on music, digital-product email delivery, product delete with snapshot, order delete
- Public: hue bar under every page header, Home strip arrows + shop grid, Art Detail (Mini-Store, DuhStory, Muse, Word Spoken), Music Detail (Visual Companions above tracks), Shop (Featured default, gallery, related), storefront links