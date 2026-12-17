import { Router } from 'express';
import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { existsSync } from 'node:fs';

const router = Router();

/**
 * Hue-bars folder lives in apps/web/public/images/hue-bars and is served
 * statically by the web app. The API reads the same folder from disk.
 * Adjust this path if your deployment layout differs.
 */
const HUE_BARS_DIR = join(
  process.cwd(),
  '..', 'web', 'public', 'images', 'hue-bars',
);

const IMAGE_EXT = /\.(png|jpe?g|webp|gif|svg)$/i;

interface Cache {
  bars: string[];
  expiresAt: number;
}

let cache: Cache | null = null;
const CACHE_TTL_MS = 30_000;

async function listBars(): Promise<string[]> {
  if (cache && cache.expiresAt > Date.now()) {
    return cache.bars;
  }

  if (!existsSync(HUE_BARS_DIR)) {
    console.warn(`[hue-bars] directory not found: ${HUE_BARS_DIR}`);
    cache = { bars: [], expiresAt: Date.now() + CACHE_TTL_MS };
    return [];
  }

  const entries = await readdir(HUE_BARS_DIR, { withFileTypes: true });
  const bars = entries
    .filter((e) => e.isFile() && IMAGE_EXT.test(e.name))
    .map((e) => e.name)
    .sort();

  cache = { bars, expiresAt: Date.now() + CACHE_TTL_MS };
  return bars;
}

router.get('/', async (_req, res, next) => {
  try {
    const bars = await listBars();
    res.json({ bars });
  } catch (err) {
    next(err);
  }
});

export default router;