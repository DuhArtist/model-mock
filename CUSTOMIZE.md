# DuhArtist — Customization Guide

What to change when you fork this repo for a new Ecosystem. Read `SETUP.md`
first; this assumes a working deployment.

## Brand tokens (the highest-leverage change)

All brand colors live in `apps/web/src/index.css` under `@theme static`.
The hexes are currently placeholders (`#1a1a1a`, `#faf7f2`, `#c8553d`, etc.) —
**swap them before any public launch**. The token names stay the same; only
the values change.

| Token | What it controls |
|---|---|
| `--color-brand-ink` | Primary text |
| `--color-brand-paper` | Page background |
| `--color-brand-accent` | CTAs, highlights |
| `--color-brand-muted` | Secondary text |
| `--color-brand-line` | Hairlines, borders |
| `--font-display` | Headings (currently DM Serif Display) |
| `--font-sans` | Body (currently Archivo) |
| `--sidebar-width` | Desktop nav width |
| `--container-max` | Page content max width |

**Do not** rename the shadcn tokens or switch `@theme static` to `@theme inline`
(see `CONVENTIONS.md` — `inline` doesn't emit unused tokens).

## Content model

The schema in `apps/api/prisma/schema.prisma` defines what an Ecosystem can hold.
The core models are:

- `Artwork` (+ `Collection`, `ArtworkRelated`) — visual work
- `MusicRelease` + `Track` — audio work
- `Product` + `ProductVariant` (+ `ProductRelated`) — commerce
- `Order` + `OrderItem` + `PendingCheckout` — checkout
- `ContactMessage`, `NewsletterSubscriber` — inbound
- `User` — admin only

**Adding a domain** (e.g. live sessions, subscriber tiers): add the model(s) to
`schema.prisma`, add Zod schemas to a new file in `packages/shared/src/schemas/`
and re-export it from `schemas/index.ts`, add routes in `apps/api/src/routes/`,
add query hooks in `apps/web/src/lib/queries/`, add pages in
`apps/web/src/pages/`. Follow the existing one-file-per-resource pattern.

**Removing a domain** you don't need (e.g. a creator who doesn't sell physical
goods): hide the routes in `App.tsx`, remove the nav entries in
`components/layout/Navbar.tsx`, and leave the schema in place (cheaper than
migrating it out).

## Feature toggles

The template is a superset. Each Ecosystem enables a subset. Keep a per-client
`ecosystem.config.ts` (or a table in the client's repo README) that records which
of these are on:

| Feature | On/off mechanism | Notes |
|---|---|---|
| Public art gallery | Routes in `App.tsx` + nav in `Navbar.tsx` | Remove routes to disable |
| Music releases | Same | `MusicRelease`/`Track` models can stay |
| Shop / checkout | Routes + `ShopDetail` + `Checkout` | Stripe keys required |
| Digital product delivery | `Product.digitalFiles` populated + Resend configured | Email attachments |
| Physical shipping | `shippingCents` logic in `checkout.ts` | US-only flat $6, free ≥ $75 |
| Contact form | Route + Resend | DB-only fallback works without Resend |
| Newsletter | `NewsletterSubscriber` model | Not yet wired to a public form — see below |
| Analytics | `components/Analytics.tsx` + Umami | Per-client Umami website ID |
| Content protection | `ContentProtectionGate` + `useContentProtection` | Right-click/drag prevention, blur on tab switch |
| Subscriptions / paywall tiers | `SubscriptionTier` rows + `/subscribe` + `/api/subscriptions` | Stripe test/live keys + webhook endpoint at `/api/webhooks/stripe`; Stripe account name required; `customer_creation: 'always'` recommended |

## Per-creator feature map (adult-creator segment)

The mock and the adult-creator Ecosystem share the template's structure but
enable different capabilities. The pitch-carrying features for that segment are:

| Capability | Template status | Adult-creator build |
|---|---|---|
| Content protection / paywall | Partial (`ContentProtectionGate`) | **Required** — paywall + age gate + moderation hooks |
| Direct messaging / booking | Not in template | **Required** — DMs, booking, live scheduling |
| Payment flow | Live (Stripe Checkout) | **Required** — processor-friendly structure (Stripe restricts adult content) |
| Subscriber tiers | Not in template | Optional |
| Live streaming | Not in template | Optional (represent as "available in your build" in the mock) |
| Merch / physical | Live | Optional |

**Compliance architecture is the differentiator.** Age verification hook,
moderation hooks, and a processor-friendly structure (so Stripe doesn't reject
the account) are what make the adult-creator build credible. Document these as
your own IP.

## Brand assets to replace

- `apps/web/public/images/hue-bars/*` — per-artwork accent bars (replace with
  the client's palette, or keep the default)
- `logo-wordmark-white.svg` / `logo-wordmark-black.svg` — client logo
- `hero-bg.webp` (and the 800w/1200w `srcSet` variants) — hero image
- Fonts: if the client wants different typefaces, swap the `@fontsource` imports
  in `main.tsx` and the `--font-display` / `--font-sans` tokens.

## What NOT to change

- The `@theme static` mechanism (see `CONVENTIONS.md`).
- The Stripe webhook flow (idempotency-first, `pending_checkouts` payload,
  `order_number_seq`). It's load-bearing.
- The shared package's ESM build setup (`module: NodeNext` on API,
  `.js` extensions in shared source).
- The `Button asChild` ban and raw `<input>` rule (Rule #11/#12) — they work
  around shadcn `base-vega` bugs.