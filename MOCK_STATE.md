# Mock fork — current state

Last updated: 1/1/2027

## Done
- Fork repo created, Railway project + Postgres, Vercel project, Stripe test mode.
- Schema D2.0 + Order.fan relation migrated; seed (admin + 4 tiers) confirmed.
- D2.1/D2.2 files copied; API builds; web builds; pushed to main.

## Verify next
- `/subscribe` shows 4 tiers on model-mock-vert.vercel.app
- `/auth/login`, `/auth/register`, `/account`, `/admin/login`
- Railway `/api/health`, `/api/health/db`
- Stripe test webhook (3 events) + `whsec_` in Railway
- DuhArtist live site still works

## Then
- D2.3: `Post.minTierPriceCents`, `posts.ts`, `Feed.tsx`, `PostCard`, `PaywallOverlay`, `PostComposer`, `AdminPosts`, App.tsx `/`→Feed + `/gallery`→Home.