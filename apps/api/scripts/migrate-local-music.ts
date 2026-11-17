import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { v2 as cloudinary } from 'cloudinary';
import * as fs from 'node:fs';
import * as path from 'node:path';

const DRY_RUN = process.argv.includes('--dry-run');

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
  timeout: 300000,
});

const adapter = new PrismaPg({ connectionString: DATABASE_URL });
const prisma = new PrismaClient({ adapter });

type Manifest = {
  release: {
    title: string;
    slug: string;
    type: 'SINGLE' | 'EP' | 'ALBUM' | 'MIXTAPE' | 'FEATURE' | 'APPEARANCE';
    releaseDate: string;
    description: string | null;
    spotifyUrl: string | null;
    appleMusicUrl: string | null;
    bandcampUrl: string | null;
    youtubeUrl: string | null;
    soundcloudUrl: string | null;
    coverImageLocalPath: string;
    tracks: Array<{
      title: string;
      trackNumber: number;
      durationSec: number;
      localPath: string;
    }>;
  };
};

function uploadFile(localPath: string, kind: 'image' | 'audio', publicId: string): Promise<{
  url: string;
  publicId: string;
}> {
  if (!fs.existsSync(localPath)) {
    throw new Error(`File not found: ${localPath}`);
  }
  const buffer = fs.readFileSync(localPath);
  const sizeMb = buffer.length / 1024 / 1024;
  console.log(`  Uploading ${path.basename(localPath)} (${sizeMb.toFixed(2)} MB) as ${kind}...`);

  if (sizeMb > 100) {
    throw new Error(`File ${localPath} is ${sizeMb.toFixed(1)} MB — exceeds 100 MB Cloudinary limit`);
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        resource_type: kind === 'image' ? 'image' : 'video',
        folder: kind === 'image' ? 'duhartist/images' : 'duhartist/audio',
        public_id: publicId,
        timeout: 300000
      },
      (err, result) => {
        if (err || !result) return reject(err ?? new Error('Cloudinary upload failed'));
        resolve({ url: result.secure_url, publicId: result.public_id });
      },
    );
    stream.end(buffer);
  });
}

async function main() {
  console.log(DRY_RUN ? '=== DRY RUN — no writes ===' : '=== LIVE RUN ===');

  const manifestPath = path.join(process.cwd(), 'scripts', 'music-manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as Manifest;
  const r = manifest.release;

  const existing = await prisma.musicRelease.findUnique({ where: { slug: r.slug } });
  if (existing) {
    console.log(`✓ Release "${r.slug}" already exists (${existing.id}) — skipping`);
    return;
  }

  console.log(`\nRelease: ${r.title} (${r.type})`);
  console.log(`Tracks: ${r.tracks.length}`);
  for (const t of r.tracks) {
    console.log(`  ${t.trackNumber}. ${t.title} (${t.durationSec}s) — ${t.localPath}`);
  }

  if (DRY_RUN) {
    console.log('\n=== Verifying file paths ===');
    const allPaths = [r.coverImageLocalPath, ...r.tracks.map((t) => t.localPath)];
    let missing = 0;
    for (const p of allPaths) {
      if (fs.existsSync(p)) {
        const sizeMb = (fs.statSync(p).size / 1024 / 1024).toFixed(2);
        console.log(`  ✓ ${p} (${sizeMb} MB)`);
      } else {
        console.log(`  ✗ MISSING: ${p}`);
        missing++;
      }
    }
    if (missing > 0) {
      console.log(`\n❌ ${missing} file(s) missing — fix paths before live run`);
      process.exit(1);
    }
    console.log('\n[DRY] All files exist. Would upload cover + tracks, then create MusicRelease');
    return;
  }

  console.log('\n=== Uploading cover ===');
  const cover = await uploadFile(r.coverImageLocalPath, 'image', `${r.slug}-cover`);

  console.log('\n=== Uploading tracks ===');
  const uploadedTracks: Array<{ title: string; trackNumber: number; durationSec: number; audioUrl: string }> = [];
  for (const t of r.tracks) {
    const upload = await uploadFile(t.localPath, 'audio', `${r.slug}-track-${t.trackNumber}`);
    uploadedTracks.push({
      title: t.title,
      trackNumber: t.trackNumber,
      durationSec: t.durationSec,
      audioUrl: upload.url,
    });
  }

  console.log('\n=== Creating release ===');
  const release = await prisma.musicRelease.create({
    data: {
      title: r.title,
      slug: r.slug,
      description: r.description,
      coverImage: cover.url,
      releaseDate: new Date(r.releaseDate),
      type: r.type,
      sortOrder: 0,
      spotifyUrl: r.spotifyUrl,
      appleMusicUrl: r.appleMusicUrl,
      bandcampUrl: r.bandcampUrl,
      youtubeUrl: r.youtubeUrl,
      soundcloudUrl: r.soundcloudUrl,
      tracks: {
        create: uploadedTracks,
      },
    },
    include: { tracks: true },
  });
  console.log(`\n+ Created MusicRelease ${release.id}`);
  console.log(`  Tracks: ${release.tracks.length}`);
}

main()
  .catch((e) => {
    console.error('❌ Migration failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });