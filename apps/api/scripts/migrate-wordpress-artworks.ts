import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { v2 as cloudinary } from 'cloudinary';
import * as fs from 'node:fs';
import * as path from 'node:path';

const WP_BASE = 'https://peachpuff-meerkat-519749.hostingersite.com';
const DRY_RUN = process.argv.includes('--dry-run');
const SINGLE_SLUG = process.argv.find((a) => a.startsWith('--slug='))?.split('=')[1];

const { DATABASE_URL, CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
if (!DATABASE_URL) throw new Error('DATABASE_URL must be set');
if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
  throw new Error('Cloudinary env vars must be set');
}

cloudinary.config({
  cloud_name: CLOUDINARY_CLOUD_NAME,
  api_key: CLOUDINARY_API_KEY,
  api_secret: CLOUDINARY_API_SECRET,
  secure: true,
});

const adapter = new PrismaPg({ connectionString: DATABASE_URL });
const prisma = new PrismaClient({ adapter });

const mappingPath = path.join(process.cwd(), 'scripts', 'collections.json');
const mapping = JSON.parse(fs.readFileSync(mappingPath, 'utf8')) as {
  collections: Array<{ slug: string; title: string; description: string }>;
  artworks: Record<string, string>;
};

type WpPage = {
  id: number;
  slug: string;
  title: { rendered: string };
  content: { rendered: string };
};

async function fetchPage(slug: string): Promise<WpPage | null> {
  const res = await fetch(`${WP_BASE}/wp-json/wp/v2/pages?slug=${encodeURIComponent(slug)}`);
  if (!res.ok) throw new Error(`WP fetch failed for ${slug}: ${res.status}`);
  const data = (await res.json()) as WpPage[];
  return data[0] ?? null;
}

// Extract the full-size artwork image URL from rendered HTML.
// Rule: prefer *-scaled.png (WordPress's max-dimension version), fallback to
// first upload URL that isn't a thumbnail/product image.
function extractHeroImage(html: string): string | null {
  const urls = Array.from(
    new Set(
      Array.from(html.matchAll(/https?:\/\/[^\s"']+\/wp-content\/uploads\/[^\s"']+/g)).map(
        (m) => m[0],
      ),
    ),
  );

  const scaled = urls.find((u) => /-scaled\.(png|jpe?g)$/i.test(u));
  if (scaled) return scaled;

  // Fallback: first image without -thumb/-dynamic/-framed or size suffix
  const candidates = urls.filter((u) => {
    if (/-thumb|-dynamic|-framed/i.test(u)) return false;
    if (/-\d+x\d+\.(png|jpe?g)$/i.test(u)) return false;
    return /\.(png|jpe?g)$/i.test(u);
  });
  return candidates[0] ?? null;
}

// Extract medium + year from the "X | Y | 2022" H2 text.
function extractMediumYear(html: string): { medium: string | null; year: number | null } {
  const h2s = Array.from(html.matchAll(/<h2[^>]*>([^<]+)<\/h2>/g)).map((m) => m[1].trim());
  const pattern = /^(.+?)\s*\|\s*(.+?)\s*\|\s*(\d{4})$/;
  for (const h2 of h2s) {
    const m = h2.match(pattern);
    if (m) {
      const medium = `${m[1].trim()}, ${m[2].trim()}`;
      const year = parseInt(m[3], 10);
      return { medium, year };
    }
  }
  return { medium: null, year: null };
}

// Extract description: paragraphs after the "About DuhArt" heading, until the
// next H2 (typically "Muse:" or the artwork title).
function extractDescription(html: string): string | null {
  // Find "About DuhArt" heading, capture everything until the next <h2>
  const m = html.match(/About DuhArt<\/h2>([\s\S]*?)<h2/);
  if (!m) return null;
  const section = m[1];
  const paragraphs = Array.from(section.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)).map((p) =>
    p[1].replace(/<[^>]+>/g, '').replace(/&#8217;/g, "'").replace(/&#8220;|&#8221;/g, '"').trim(),
  );
  const text = paragraphs.filter(Boolean).join('\n\n');
  return text || null;
}

// Extract muse (present on Pin-ups pages only): the <p> immediately after "Muse:" H2.
function extractMuse(html: string): string | null {
  const m = html.match(/<h2[^>]*>\s*Muse:\s*<\/h2>[\s\S]*?<p[^>]*>([\s\S]*?)<\/p>/);
  if (!m) return null;
  return m[1].replace(/<[^>]+>/g, '').trim() || null;
}

async function downloadAndUploadImage(imageUrl: string, slug: string): Promise<{
  url: string;
  publicId: string;
}> {
  console.log(`  Downloading image: ${imageUrl}`);
  const res = await fetch(imageUrl);
  if (!res.ok) throw new Error(`Image download failed: ${res.status}`);
  const buffer = Buffer.from(await res.arrayBuffer());

  console.log(`  Uploading to Cloudinary (${(buffer.length / 1024 / 1024).toFixed(2)} MB)...`);
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { resource_type: 'image', folder: 'duhartist/images', public_id: slug },
      (err, result) => {
        if (err || !result) return reject(err ?? new Error('Cloudinary upload failed'));
        resolve({ url: result.secure_url, publicId: result.public_id });
      },
    );
    stream.end(buffer);
  });
}

async function ensureCollections() {
  console.log('\n=== Ensuring collections ===');
  const collectionIds: Record<string, string> = {};

  for (const c of mapping.collections) {
    const existing = await prisma.collection.findUnique({ where: { slug: c.slug } });
    if (existing) {
      console.log(`  ✓ ${c.slug} exists (${existing.id})`);
      collectionIds[c.slug] = existing.id;
      continue;
    }
    if (DRY_RUN) {
      console.log(`  [DRY] Would create collection: ${c.slug}`);
      collectionIds[c.slug] = 'dry-run-id';
      continue;
    }
    const created = await prisma.collection.create({
      data: { title: c.title, slug: c.slug, description: c.description, sortOrder: 0 },
    });
    console.log(`  + Created ${c.slug} (${created.id})`);
    collectionIds[c.slug] = created.id;
  }
  return collectionIds;
}

async function migrateArtwork(slug: string, collectionIds: Record<string, string>) {
  console.log(`\n=== ${slug} ===`);
  const collectionSlug = mapping.artworks[slug];
  if (!collectionSlug) {
    console.log(`  ⚠ No collection mapping for "${slug}" — skipping`);
    return;
  }
  const collectionId = collectionIds[collectionSlug];
  if (!collectionId) {
    console.log(`  ⚠ Collection "${collectionSlug}" not found — skipping`);
    return;
  }

  const existing = await prisma.artwork.findUnique({ where: { slug } });
  if (existing) {
    console.log(`  ✓ Already migrated (id ${existing.id}) — skipping`);
    return;
  }

  const page = await fetchPage(slug);
  if (!page) {
    console.log(`  ⚠ Page not found on WP — skipping`);
    return;
  }

  function decodeHtmlEntities(s: string): string {
  return s
    .replace(/&#8217;/g, "'")
    .replace(/&#8216;/g, "'")
    .replace(/&#8220;/g, '"')
    .replace(/&#8221;/g, '"')
    .replace(/&#8211;/g, '–')
    .replace(/&#8212;/g, '—')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'");
}

const title = decodeHtmlEntities(page.title.rendered);
  const html = page.content.rendered;
  const heroImage = extractHeroImage(html);
  const { medium, year } = extractMediumYear(html);
  const description = extractDescription(html);
  const muse = extractMuse(html);

  console.log(`  Title: ${title}`);
  console.log(`  Medium: ${medium ?? '(none)'}`);
  console.log(`  Year: ${year ?? '(none)'}`);
  console.log(`  Muse: ${muse ?? '(none)'}`);
  console.log(`  Description: ${description ? description.slice(0, 80) + '...' : '(none)'}`);
  console.log(`  Hero image: ${heroImage ?? '(NONE FOUND — will fail)'}`);

  if (!heroImage) {
    console.log(`  ⚠ Skipping — no hero image found`);
    return;
  }

  if (DRY_RUN) {
    console.log(`  [DRY] Would download + upload image, then create Artwork`);
    return;
  }

  const upload = await downloadAndUploadImage(heroImage, slug);

  // Combine description + muse (muse becomes a labeled line in description)
  let fullDescription = description;
  if (muse) {
    fullDescription = fullDescription
      ? `${fullDescription}\n\nMuse: ${muse}`
      : `Muse: ${muse}`;
  }

  const artwork = await prisma.artwork.create({
    data: {
      title,
      slug,
      description: fullDescription,
      imageUrl: upload.url,
      cloudinaryPublicId: upload.publicId,
      dimensions: null,
      medium,
      year,
      available: false,
      price: null,
      sortOrder: 0,
      collectionId,
      soundsLikeId: null,
    },
  });
  console.log(`  + Created Artwork ${artwork.id}`);
}

async function main() {
  console.log(DRY_RUN ? '=== DRY RUN — no writes ===' : '=== LIVE RUN ===');

  const collectionIds = await ensureCollections();

  const slugs = SINGLE_SLUG
    ? [SINGLE_SLUG]
    : Object.keys(mapping.artworks);

  for (const slug of slugs) {
    await migrateArtwork(slug, collectionIds);
  }

  console.log('\n=== Done ===');
}

main()
  .catch((e) => {
    console.error('❌ Migration failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });