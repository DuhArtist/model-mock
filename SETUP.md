# DuhArtist — Setup Guide

How to fork this repo and deploy a working instance. For day-to-day development
conventions, see `CONVENTIONS.md`. For design decisions, see `DESIGN.md`.

## Prerequisites

- Node 20+, pnpm 9 (`corepack enable && corepack prepare pnpm@9.12.0 --activate`)
- Accounts: GitHub, Vercel (Pro for commercial use), Railway, Cloudinary, Resend, Stripe (verified)
- A domain (optional but recommended)

## 1. Fork and clone

    git clone <your-fork-url> my-ecosystem
    cd my-ecosystem
    pnpm install

## 2. Create the external services

### PostgreSQL (Railway)
1. Railway → New Project → Provision PostgreSQL.
2. Copy `DATABASE_PUBLIC_URL` (host `*.proxy.rlwy.net`) — this is your `DATABASE_URL`.
3. Copy the internal URL later for the deployed API (Railway Variables → Postgres → `DATABASE_URL`).

### Cloudinary
1. Create an account → Dashboard → copy Cloud Name, API Key, API Secret.
2. Create a folder (optional) for uploads.

### Resend
1. Create an account → Domains → add your domain → verify DNS (SPF/DKIM).
2. Copy the API key. Set `RESEND_FROM_EMAIL` to an address on the verified domain.
3. Set `REPLY_TO_EMAIL` to where replies should go.

### Stripe
1. Complete Stripe verification (business docs, bank account) before live mode.
2. Developers → API keys → create a **restricted key** with:
   - Checkout Sessions: **Write** (includes Read)
   - Payment Intents: **Read**
   - Events: **Read**
   - Do **not** grant Webhook Endpoints write.
3. Developers → Webhooks → add endpoint:
   - URL: `https://<your-api-domain>/api/webhooks/stripe`
   - Event: `checkout.session.completed`
   - Copy the signing secret (`whsec_...`).
4. Settings → Account → set **Account name** (required — Checkout rejects sessions without it: `you must set an account or business name`).
5. (Recommended) In the subscription `create-checkout` call, include `customer_creation: 'always'` so paid subscribers become manageable Stripe Customers.

## 3. Configure environment variables

### `apps/api/.env` (local dev)

    DATABASE_URL=postgresql://<user>@localhost:5432/<db>
    JWT_SECRET=<random-32+-chars>
    ADMIN_EMAIL=<your-admin-email>
    ADMIN_PASSWORD=<your-admin-password>
    CORS_ORIGINS=http://localhost:5173
    CLOUDINARY_CLOUD_NAME=<...>
    CLOUDINARY_API_KEY=<...>
    CLOUDINARY_API_SECRET=<...>
    RESEND_API_KEY=<...>
    RESEND_FROM_EMAIL=<info@yourdomain.com>
    REPLY_TO_EMAIL=<you@yourdomain.com>
    STRIPE_SECRET_KEY=<sk_test_... or rk_test_...>
    STRIPE_WEBHOOK_SECRET=<whsec_... from `stripe listen` locally>

### `apps/web/.env` (local dev)

    VITE_API_URL=http://localhost:3000

### Railway (production API)

    DATABASE_URL=<internal Postgres URL>
    JWT_SECRET=<random-32+-chars>
    ADMIN_EMAIL=<...>
    ADMIN_PASSWORD=<...>
    CORS_ORIGINS=https://<your-domain>,https://www.<your-domain>
    CLOUDINARY_CLOUD_NAME=<...>
    CLOUDINARY_API_KEY=<...>
    CLOUDINARY_API_SECRET=<...>
    RESEND_API_KEY=<...>
    RESEND_FROM_EMAIL=<info@yourdomain.com>
    REPLY_TO_EMAIL=<...>
    STRIPE_SECRET_KEY=<rk_live_... or sk_live_...>
    STRIPE_WEBHOOK_SECRET=<whsec_... from the live webhook endpoint>

### Vercel (production web)

    VITE_API_URL=https://<your-api-domain>

## 4. Run locally

    createdb <your-db>
    cd apps/api
    pnpm exec prisma migrate deploy
    pnpm exec prisma generate
    pnpm exec prisma db seed
    cd ../..
    pnpm dev

Web at http://localhost:5173, API at http://localhost:3000. Log in at `/admin/login`
with `ADMIN_EMAIL`/`ADMIN_PASSWORD`.

## 5. Deploy

### Railway (API + DB)
- Root Directory: monorepo root.
- Build: `pnpm --filter @duhartist/shared build && pnpm --filter @duhartist/api exec prisma generate && pnpm --filter @duhartist/api build`
- Start: `pnpm --filter @duhartist/api start`
- Pre-deploy: `pnpm --filter @duhartist/api exec prisma migrate deploy`
- Generate a public domain for the API service.
- **Variable changes are staged** — click Deploy in the pending-changes banner.

### Vercel (web)
- Root Directory: `apps/web` (or monorepo root with the build command below).
- Build: `pnpm --filter @duhartist/shared build && pnpm --filter @duhartist/web build`
- Output: `apps/web/dist`
- Add your domain; apex → redirect to www (per-project IP for the A record, `www` CNAME to Vercel's target). No AAAA record.

## 6. First-run checklist

- [ ] `GET /api/health` returns ok.
- [ ] `GET /api/health/db` returns ok.
- [ ] Admin login works at `/admin/login`.
- [ ] `/admin` shows the dashboard.
- [ ] Create one collection, one artwork, one product.
- [ ] Public `/art`, `/shop` render the content.
- [ ] Stripe test-mode checkout completes end-to-end (order row, email).
- [ ] Switch Stripe to live, run one real low-value order.
- [ ] Deploy Umami, add the tracking script, confirm events.

## Common gotchas

See `CONVENTIONS.md` "Known issues" for the full list. The ones that bite
first-timers:

- **Migrated content defaults to invisible** (`available`/`active` = false). Flip
  the flags after any migration script run against prod.
- **`prisma migrate deploy` does not regenerate the client.** Run
  `pnpm exec prisma generate` manually after.
- **Shared package is built ESM** — edit `packages/shared/src/**` → rebuild
  `pnpm --filter @duhartist/shared build` before restarting dev.
- **Stripe `amount_too_small`** — total must be ≥ $0.50 USD.
- **Railway variable changes are staged** — click Deploy to apply.
- **`prisma.config.ts` must use `process.env.DATABASE_URL ?? ''`** (not `env()`), or `prisma generate` fails without a DB URL in Vercel/CI.
- **Stripe webhook URL is the full path** (`/api/webhooks/stripe`), not the bare host — bare host returns 405 and no row is created.
- **`CORS_ORIGINS` has no trailing slash** — normalize on the code side; Railway re-adds the `/` on save.
- **Vercel `VITE_*` vars are Config type**, include `https://`, and need a cache-off redeploy.
- **Stripe account name must be set** before Checkout works.