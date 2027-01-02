# Mock fork — current state

Last updated: 2027-01-01

## Done

### D2.0 — Schema + seed
- Fork repo created, separate Railway project + Postgres, Vercel project, Stripe test mode (own account).
- Schema D2.0 + `Order.fan` relation migrated.
- Seed confirmed: admin (`iamduhartist@pm.me`, ADMIN) + 4 tiers — Free 0, Monthly 999, 3 Months 2699, 6 Months 4999, all active.

### D2.1 / D2.2 — Fan auth + subscriptions (built, pushed, verified)
- `fan-auth.ts` route (`/api/fan-auth`: magic-link, magic-verify, register, login, set-password, me) + `middleware/fan-auth.ts` (`requireFanAuth`, `optionalFanAuth`).
- `subscriptions.ts` route (`/api/subscriptions`: tiers, create-checkout, me, cancel, claim-free).
- `webhooks.ts` subscription branch: `checkout.session.completed` (mode=subscription) → create row; `customer.subscription.updated` → status + currentPeriodEnd; `customer.subscription.deleted` → CANCELLED.
- Shared `fan.ts` schema (`fanSchema`, `magicLinkRequestSchema`, `magicLinkVerifySchema`, `fanRegisterSchema`, `fanLoginSchema`, `setFanPasswordSchema`, `fanAuthResponseSchema`), re-exported from `schemas/index.ts`.
- Frontend: `fan-auth.store.ts` (`duhartist-fan-auth` localStorage key), `fan-api.ts`, `queries/fan-auth.ts`, `queries/subscriptions.ts`.
- Pages: `/subscribe` (4-tier grid; signed-out → "Sign in to subscribe" branch), `/auth/login` (magic + password tabs), `/auth/magic`, `/auth/register`, `/account`.
- `App.tsx` routes wired under `Shell`.
- Builds pass; pushed to `main`; docs synced; both repos clean.

### Verification — D2.1/D2.2 (COMPLETE)
- `GET /api/health` → ok; `GET /api/health/db` → connected, userCount 1.
- `GET /api/subscriptions/tiers` → 4 tiers.
- `/subscribe` renders 4 tiers (with fan session).
- Fan register → 201, `duhartist-fan-auth` in localStorage, redirect `/`.
- `/account` persists across reload (`GET /api/fan-auth/me` → 200).
- Password login works; magic-link path works (or token read from `magic_tokens` when Resend unavailable on fork).
- 401 clears fan store.
- Free-tier claim → 201, `stripeSubscriptionId` = `free-<uuid>`.
- Paid checkout (Stripe test card `4242 4242 4242 4242`) → `checkout.session.completed` → `subscriptions` row created (`sub_...`, ACTIVE, 999, tier Monthly).
- `/account` shows $9.99 Monthly.
- `customer.subscription.updated` → `status`/`currentPeriodEnd` refresh.
- `customer.subscription.deleted` → row flips to CANCELLED.
- `/admin/login` → `/admin` loads (admin lists empty — expected; fork has no artworks/music/products seed).
- DuhArtist live site still renders `/art`, `/shop`, `/music`.

### Issues fixed during verification
- **Vercel `VITE_API_URL` malformed** — bare host (`duhartistapi-production.up.railway.app`, no scheme) resolved as relative URL → 405 on the Vercel host. Fix: `https://duhartistapi-production.up.railway.app`, type **Config** (Vercel rejects Secret for `VITE_` prefix), Production scope, redeploy with build cache OFF.
- **CORS 403/405** — Railway `CORS_ORIGINS` had a trailing slash (`https://model-mock-vert.vercel.app/`) and Railway re-adds it on save. Fix: normalize in `index.ts` — `.map((s) => s.trim().replace(/\/$/, ''))`.
- **Stripe Checkout 500 `amount_too_small` — NOT the cause** (tier prices ≥ 999). Actual error: `StripeInvalidRequestError: In order to use Checkout, you must set an account or business name`. Fix: set Account/Business name in Stripe Dashboard → Settings → Account.
- **Stripe webhook endpoint URL** — was bare Railway host (POST to `/` → 405). Fix: `https://duhartistapi-production.up.railway.app/api/webhooks/stripe`.
- **Stripe webhook `400 Invalid signature`** — `STRIPE_WEBHOOK_SECRET` didn't match the endpoint's signing secret (endpoint recreated/rotated). Fix: copy `whsec_...` from the correct endpoint → Railway → **Deploy**.
- **Stripe Customers empty** — Checkout Session used `customer_email` without `customer_creation: 'always'` → guest customer (`cus_...` created, stored on the subscription, not listed in Dashboard Customers). Fix (optional): add `customer_creation: 'always'` to `create-checkout`. Guest customer is sufficient for the mock.

## Notes / known gaps (non-blocking)
- **One active subscription per fan is not enforced.** `claim-free` returns the existing ACTIVE sub; `create-checkout` does not cancel a prior sub; `cancel` uses `findFirst({ status: 'ACTIVE' })` without `orderBy`. A fan can end up with a CANCELLED free row + an ACTIVE paid row (current test state). Cleanup for D2.3+: cancel superseded subs on new checkout, or partial unique index `(fanId) WHERE status = 'ACTIVE'`.
- **`serializeFan` omits `passwordHash`** — `/account` always shows "set password" even when one was set at register. Cosmetic; fix later.
- **Account upgrade flow** — no UI to upgrade from a lower paid tier to a higher one. Out of D2.3 scope; later phase.
- **Resend on the fork** — `RESEND_API_KEY`/`RESEND_FROM_EMAIL` must be set on the fork's Railway for magic-link email to arrive; otherwise the endpoint 200s silently and the token must be read from `magic_tokens`.

## Next — D2.3
- `Post.minTierPriceCents` migration (`null` = free, `0` = free tier+, `999` = paid only).
- `apps/api/src/routes/posts.ts`.
- `Feed.tsx`, `PostCard`, `PaywallOverlay`, `PostComposer`, `AdminPosts`.
- `App.tsx`: `/` → Feed, `/gallery` → Home (+ Navbar Gallery entry).