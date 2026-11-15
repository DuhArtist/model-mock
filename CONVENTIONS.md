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

## Shared package specifics (IMPORTANT)

- `@duhartist/shared` is a built ESM package. Consumers (`apps/api`, `apps/web`) load `packages/shared/dist/`, NOT `src/`. Editing a schema does not take effect until you rebuild.
- After any edit to `packages/shared/src/**`, run `pnpm --filter @duhartist/shared build` before restarting dev servers, or run `pnpm --filter @duhartist/shared dev` (`tsc --watch`) in a separate terminal.
- `packages/shared/tsconfig.json` MUST set `"noEmit": false`, `"declaration": true`, `"module": "ESNext"`, `"moduleResolution": "bundler"`. The base tsconfig sets `noEmit: true` for apps; shared overrides it.
+ `packages/shared/tsconfig.json` MUST set `"noEmit": false`, `"declaration": true`, `"module": "ESNext"`, `"moduleResolution": "bundler"`. The base tsconfig sets `noEmit: true` for apps; shared overrides it.
+ `apps/api/tsconfig.json` MUST use `"module": "NodeNext"` + `"moduleResolution": "NodeNext"` (it runs directly under Node, unlike the bundled web app). This is what forces `.js` extensions on relative imports at compile time.
- All relative imports inside `packages/shared/src/**` MUST include `.js` extensions in source (e.g. `from './common.js'`, `from './schemas/index.js'`). This is what Node ESM at runtime requires; `tsc` accepts it in source.
- `packages/shared/package.json` MUST be valid JSON with `"type": "module"`, `"main": "./dist/index.js"`, `"types": "./dist/index.d.ts"`, and an `exports` map that resolves `.` to `{ types: dist/index.d.ts, import: dist/index.js }`.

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
  - ✅ 2.2 Schema (11 tables)
  - ✅ 2.3 Seed admin user (bcrypt)
  - ✅ 2.4 Prisma client wired to Express; `/api/health/db` returns userCount
  - ✅ 2.5 Auth endpoints: `POST /api/auth/login`, `GET /api/auth/me`, `requireAuth`, `requireAdmin`
- ✅ Block 3: Shared Zod schemas (all schemas + inferred types; both apps consume via `@duhartist/shared`)
- ✅ Block 4: Admin login page (Zustand auth store, axios Bearer interceptor, RHF+Zod form, ProtectedRoute, sonner toasts)
- ✅ Block 5: Public route skeleton (Home, Music, Art, Shop, Contact, About, NotFound) + Shell layout (Navbar/Footer/Outlet) + Contact form stub (client-side validation only; POST wired in Phase 2)
- ⏳ Block 6: Deploy to Vercel + Railway; point duhartist.com — NEXT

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
  - Exports: all Zod schemas (`loginSchema`, `loginResponseSchema`, `meResponseSchema`, `artworkSchema`, etc.), inferred types, `SHARED_PACKAGE_VERSION`.
  - Built output at `packages/shared/dist/` — always rebuild after editing source.
- `apps/web` loads at http://localhost:5173. Currently has only the default Vite scaffold (no router, no Tailwind setup yet).
- `apps/api` loads at http://localhost:3000 with:
  - `GET /api/health` → shared version + timestamp
  - `GET /api/health/db` → DB connectivity + userCount
  - `POST /api/auth/login` → JWT + user object (validated with `loginSchema`, response parsed by `loginResponseSchema`)
  - `GET /api/auth/me` → current user (requires Bearer token; validated by `meResponseSchema`)
- Railway PostgreSQL provisioned with all 11 tables migrated.
- Admin user seeded (email + bcrypt hash from `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `.env`).
- `.env` in `apps/api` contains: `PORT`, `NODE_ENV`, `DATABASE_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `JWT_SECRET`, `JWT_EXPIRES_IN`.

## Frontend patterns (established in Block 4)

- **Auth state** lives in `apps/web/src/stores/auth.store.ts` (Zustand + localStorage
  persist, key `duhartist-auth`). Read via `useAuthStore((s) => s.token)` / `s.user`.
  Set via `setAuth(token, user)`; clear via `clearAuth()`.
- **All HTTP calls** go through `apps/web/src/lib/api.ts` (axios instance). The
  request interceptor injects `Authorization: Bearer <token>` from the auth store.
  The response interceptor calls `clearAuth()` on any 401 so a stale token never
  survives a page load.
- **All server data** goes through TanStack Query hooks in `apps/web/src/lib/queries/`.
  Never call `api.get`/`api.post` from a component (Rule #5). Response shapes are
  parsed with the matching Zod schema from `@duhartist/shared` inside the hook's
  `queryFn`/`mutationFn` — drift fails at the hook boundary, not inside the component.
- **Forms** use `useForm` + `zodResolver(<schema from @duhartist/shared>)`. For each
  field: `<Label>` + plain `<input>` (or shadcn `<Input>` if the ref bug is fixed) +
  inline `<p className="text-sm text-destructive">{errors.x?.message}</p>`. Submit
  errors → `toast.error(...)` from sonner.
- **Routes** in `apps/web/src/App.tsx`. Protected routes wrap their element in
  `<ProtectedRoute>`. Redirects preserve the intended URL via
  `navigate('/admin/login', { state: { from: location.pathname } })`.
- Public routes live inside `<Shell>` (layout route with `<Navbar> + <Outlet> +
  <Footer>`). Admin routes (`/admin/login`, `/admin`) stay outside the Shell — they
  have their own layout (Phase 5). Add new public pages as children of the Shell
  route in `App.tsx`.
- Multi-line text input: use `<textarea>` with the shadcn `textareaClass` string
  (see `Contact.tsx`) — shadcn's `<Textarea>` component inherits the same
  ref-forwarding issue as `<Input>`.

## Auth contract (do not break)

- `JWTPayload` in `apps/api/src/lib/auth.ts` is `{ userId: string; email: string; role: string }`. The token is signed with exactly these keys, and `requireAuth` attaches the verified payload to `req.user`.
- `POST /api/auth/login` returns `{ token: string, user: { id, email, name, role, createdAt } }` — parsed by `loginResponseSchema` server-side before `res.json` to guarantee FE parity.
- `GET /api/auth/me` returns `{ user: { id, email, name, role, createdAt } }` — parsed by `meResponseSchema`.
- `createdAt` fields are **always** serialized with `.toISOString()` (ISO 8601 ending in `Z`). Do not rely on `res.json(Date)` coercion.
- Route handlers that read `req.user` must import `AuthenticatedRequest` from `middleware/auth.ts` — its `user?: JWTPayload` type matches what `requireAuth` actually attaches. Do NOT inline-cast (`req as Request & { user?: { id: string } }`) — the compiler will believe the lie and hide a runtime bug.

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
- In zsh, `!` in double quotes triggers history expansion. Use single quotes (`'ShayBae19!'`) or escape (`"ShayBae19\!"`), or run `set +H` to disable expansion for the session.
- When pasting commands into Terminal, macOS smart quotes can corrupt the JSON. Disable in Terminal → Settings → Profiles → Keyboard → uncheck "Use smart quotes and dashes."
- Database `DATABASE_URL` must be the **public** Railway URL (`DATABASE_PUBLIC_URL`), not the internal `${{...}}` template URL.
- If Prisma reports `Database "generousking" does not exist`, the adapter is mis-parsing the URL. Parse it manually and pass discrete fields (`host`, `port`, `user`, `password`, `database`, `ssl`) — see `src/lib/prisma.ts`.
- After editing `.env`, restart `pnpm dev` — the running process holds old values in memory.
- macOS `cat` doesn't support `-A` (that's GNU). Use `cat -vet` or `sed -n '...p' | od -c` to reveal control chars when debugging `.env` problems.
- `node --input-type=module -e "import { x } from '@duhartist/shared'"` only works when run from `apps/api` or `apps/web` — those are the only directories with a `node_modules/@duhartist/shared` symlink. Running from repo root → `ERR_MODULE_NOT_FOUND`. Workaround: save responses to `/tmp/foo.json` and parse from inside `apps/api`.
- Nested directory imports in shared source need `/index.js`, file imports need `.js`. `export * from './schemas/index.js'` (not `'./schemas.js'`); `import { x } from './common.js'` (not `'./common'`).
- If `@duhartist/shared` errors with "does not provide an export named X" at runtime but the typecheck passed, it's one of: (a) stale `dist/` — rebuild shared; (b) `dist/index.js` has extension-less re-exports — check `cat packages/shared/dist/index.js` and it should end every `from './...'` in `.js`; (c) invalid JSON in `packages/shared/package.json` — validate with `node -e "JSON.parse(require('fs').readFileSync(...,'utf8'))"`.
- shadcn's `base-vega` `Input` (from `shadcn@latest` with Base UI) does not forward
  refs. React Hook Form's `form.register(...)` relies on refs, so any `<Input>` used
  with RHF silently fails to capture user input — the field looks editable but RHF
  sees `undefined` and reports "Required" on every submit. Workaround used in Block 4:
  plain `<input>` with the shadcn className string in `AdminLogin.tsx`. Any new form
  in Phase 2+ must account for this until shadcn fixes the Base UI ref forwarding.
- shadcn `base-vega` `<Button asChild>` may render two elements if the underlying
  Base UI button doesn't support React.Children.only cloning. If you see a duplicate
  button on Home/NotFound, use a plain `<Link>` with the button className inline
  instead. Phase 4 design pass will pick a permanent pattern.