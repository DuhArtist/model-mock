# DuhArtist — Project Conventions

Paste this file at the start of any AI chat about this project.

## Stack

- Frontend: React 18 + Vite + TypeScript + Tailwind CSS + shadcn/ui
- Backend: Express + TypeScript + Prisma + PostgreSQL
- Shared: Zod schemas in packages/shared/src/schemas/
- State (UI): Zustand
- State (server data): TanStack Query
- Auth: JWT + bcrypt (admin only — no customer accounts in Phase 1)
- Uploads: Cloudinary
- Email: Resend
- Deploy: Vercel (frontend) + Railway (backend + DB)

## File Structure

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
    src/
      routes/            # One file per resource
      middleware/        # auth.ts, error.ts
      lib/               # prisma.ts, cloudinary.ts, resend.ts
      index.ts

packages/
  shared/
    src/
      schemas/           # Zod schemas (shared FE and BE)
      types/             # Types inferred from Zod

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

We're in Phase 1 (Foundation). Don't skip ahead.

- Phase 1: Skeleton + auth + deploy
- Phase 2: Content (art, music, admin CRUD)
- Phase 3: Commerce (products, cart, Stripe)
- Phase 4: Design system
- Phase 5: Admin polish + template extraction

## AI Pairing Protocol

For any new code, respond with:
1. What it does (one sentence)
2. Why this project needs it
3. The code (complete, copy-pasteable)
4. What to verify

No history lessons. No tangents. Focus on the current phase.
