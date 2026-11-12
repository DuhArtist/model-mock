# DuhArtist — Project Conventions

Paste this file at the start of any AI chat about this project.

## Stack

- Frontend: React 18 + Vite + TypeScript + Tailwind CSS + shadcn/ui
- Backend: Express + TypeScript + Prisma 7 (with `@prisma/adapter-pg`) + PostgreSQL
- Shared: Zod schemas in `packages/shared/src/schemas/`
- State (UI): Zustand
- State (server data): TanStack Query
- Auth: JWT + bcrypt (admin only — no customer accounts in Phase 1)
- Uploads: Cloudinary
- Email: Resend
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
      lib/               # prisma.ts, auth.ts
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

## Prisma 7 specifics (IMPORTANT — do not use older patterns)

- PrismaClient requires a **driver adapter**. The setup uses `@prisma/adapter-pg`.
- Connection string is loaded from `.env` via `import 'dotenv/config'` at the top of `prisma.config.ts` and `src/lib/prisma.ts`.
- `datasource.url` is **not** in `schema.prisma` — it lives in `prisma.config.ts` under `datasource.url`.
- Client import is `import pkg from '@prisma/client'; const { PrismaClient } = pkg;` (default import, then destructure) — the named import `{ PrismaClient }` fails under ESM.
- bcrypt import is `import * as bcrypt from 'bcryptjs'` — the default import does not expose `.hash`/`.compare` in ESM.
- Runtime adapter construction parses `DATABASE_URL` manually into discrete fields (host, port, user, password, database, ssl) to avoid `pg` falling back to the system username.
- Migrations run with `pnpm exec prisma migrate dev --name <name>` from `apps/api`.
- Seeding runs with `pnpm exec prisma db seed` (configured in `prisma.config.ts` under `migrations.seed`).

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

## Phase Discipline

Phase 1 (Foundation) — in progress. Blocks complete and remaining:

- ✅ Block 1: Monorepo scaffold, deploy pipeline, CONVENTIONS.md
- ✅ Block 2: Prisma schema (11 tables), Railway DB, seed admin, JWT auth
  - ✅ 2.1 Railway + Prisma install
  - ✅ 2.2 Schema (User, Artwork, Collection, MusicRelease, Track, Product, ProductVariant, Order, OrderItem, NewsletterSubscriber, ContactMessage)
  - ✅ 2.3 Seed admin user (bcrypt)
  - ✅ 2.4 Prisma client wired to Express; `/api/health/db` returns userCount
  - ✅ 2.5 Auth endpoints: `POST /api/auth/login`, `GET /api/auth/me`, `requireAuth`, `requireAdmin`
- ⏳ Block 3: Shared Zod schemas (NEXT — currently on this block)
- ⏳ Block 4: Admin login page (React form + Zustand auth + TanStack Query)
- ⏳ Block 5: Public route skeleton (Home, Music, Art, Contact, About, Shop)
- ⏳ Block 6: Deploy to Vercel + Railway; point duhartist.com

Later phases (do not skip ahead):

- Phase 2: Content (art CRUD, music CRUD, Cloudinary uploads, public pages, WordPress migration)
- Phase 3: Commerce (products, cart, Stripe checkout, order management)
- Phase 4: Design system (colors, fonts, spacing, hero with sidebar, footer overhaul)
- Phase 5: Admin polish + template extraction

## Duo Concept (Art ↔ Music pairing)

- **Artwork → MusicRelease** ("sounds like") is the primary pairing. Optional. Field: `Artwork.soundsLikeId`.
- **MusicRelease → Artwork** ("visual companion") is optional and currently unused. Prisma relation exists for future use.
- Neither side requires the other. Deleting a MusicRelease sets `Artwork.soundsLikeId` to null.

## What exists today (verified working)

- Monorepo: pnpm workspaces + Turborepo. `pnpm dev` runs web + api together.
- `@duhartist/shared` package imported successfully by both apps.
- `apps/web` loads at http://localhost:5173 showing shared package version.
- `apps/api` loads at http://localhost:3000 with:
  - `GET /api/health` → shared version + timestamp
  - `GET /api/health/db` → DB connectivity + userCount
  - `POST /api/auth/login` → JWT + user object
  - `GET /api/auth/me` → current user (requires Bearer token)
- Railway PostgreSQL provisioned with all 11 tables migrated.
- Admin user seeded (email + bcrypt hash from `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `.env`).
- `.env` in `apps/api` contains: `PORT`, `NODE_ENV`, `DATABASE_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `JWT_SECRET`, `JWT_EXPIRES_IN`.

## AI Pairing Protocol

For any new code, respond with:
1. What it does (one sentence)
2. Why this project needs it
3. The code (complete, copy-pasteable)
4. What to verify

No history lessons. No tangents. Focus on the current block.

## Known issues / fixes learned

- Prisma CLI version must be pinned to `7.x`; do not use `latest` (it points to v8 RC, which breaks commands).
- Vite caches dependencies in `apps/web/node_modules/.vite`. If the browser shows `504 (Outdated Optimize Dep)` errors, kill the dev server, `rm -rf apps/web/node_modules/.vite`, and restart.
- If a dev server starts on port 5174, port 5173 is in use. Kill with `lsof -ti:5173 | xargs kill -9`.
- In zsh, `!` in double quotes triggers history expansion. Use single quotes (`'ShayBae19!'`) or escape (`"ShayBae19\!"`).
- When pasting commands into Terminal, macOS smart quotes can corrupt the JSON. Disable in Terminal → Settings → Profiles → Keyboard → uncheck "Use smart quotes and dashes."
- Database `DATABASE_URL` must be the **public** Railway URL (`DATABASE_PUBLIC_URL`), not the internal `${{...}}` template URL.
- If Prisma reports `Database "generousking" does not exist`, the adapter is mis-parsing the URL. Parse it manually and pass discrete fields (`host`, `port`, `user`, `password`, `database`, `ssl`) — see `src/lib/prisma.ts`.
- After editing `.env`, restart `pnpm dev` — the running process holds old values in memory.