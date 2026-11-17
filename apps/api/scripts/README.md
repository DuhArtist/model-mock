# WordPress Migration Scripts

One-off scripts to migrate content from WordPress into the DuhArtist Prisma database.

## Preconditions

- `apps/api/.env` has `DATABASE_URL`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- `DATABASE_URL` points at **local dev** DB (`duhartist_dev`)
- Working directory: `apps/api`

## Artworks

### 1. Edit `collections.json`

Maps WordPress page slugs to collection slugs. Verify each slug matches the actual WP page URL:
https://peachpuff-meerkat-519749.hostingersite.com/<slug>/
	
If a slug in `collections.json` isn't found on WP, the script prints "Page not found" and skips it.

### 2. Dry run

```bash
pnpm exec tsx scripts/migrate-wordpress-artworks.ts --dry-run