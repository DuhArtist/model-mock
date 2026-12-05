import express, { Router } from 'express';
import multer from 'multer';
import { cloudinary } from '../lib/cloudinary.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = Router();

// In-memory storage — 100 MB cap matches Cloudinary free tier video/audio limit.
// Note: buffers entire file in RAM. Fine for single-admin use; switch to disk
// storage + createReadStream if concurrent large uploads become common.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 100 * 1024 * 1024 },
});

const IMAGE_MIMES = new Set([
  'image/jpeg', 
  'image/png', 
  'image/webp', 
  'image/gif',
]);

const AUDIO_MIMES = new Set([
  'audio/mpeg',       // .mp3
  'audio/mp3',        // .mp3 (some browsers send this variant)
  'audio/wav',        // .wav
  'audio/x-wav',      // .wav (older macOS)
  'audio/wave',       // .wav (older Windows)
  'audio/ogg',        // .ogg
  'audio/webm',       // .webm
  'audio/mp4',        // .m4a — Apple's standard MIME for M4A
  'audio/x-m4a',      // .m4a — alternate MIME
  'audio/m4a',        // .m4a — rare but seen
  'audio/aac',        // .aac — raw AAC
  'audio/flac',       // .flac — lossless, cheap to allow
  'audio/x-flac',     // .flac — alternate
]);

function streamToCloudinary(
  buffer: Buffer,
  opts: { resource_type: 'image' | 'video' | 'raw'; folder: string },
): Promise<{ secure_url: string; public_id: string; resource_type: string }> {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(opts, (err, result) => {
      if (err || !result) return reject(err ?? new Error('Cloudinary upload failed'));
      resolve({
        secure_url: result.secure_url,
        public_id: result.public_id,
        resource_type: result.resource_type,
      });
    });
    stream.end(buffer);
  });
}

router.post('/', requireAuth, requireAdmin, upload.single('file'), async (req, res, next) => {
  try {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'No file provided (expected multipart field `file`)' });
      return;
    }

    const kind = String(req.body?.kind ?? '').toLowerCase();
    if (kind !== 'image' && kind !== 'audio') {
      res.status(400).json({ error: '`kind` must be "image" or "audio"' });
      return;
    }

    if (kind === 'image' && !IMAGE_MIMES.has(file.mimetype)) {
      res.status(415).json({ error: `Unsupported image type: ${file.mimetype}` });
      return;
    }
    if (kind === 'audio' && !AUDIO_MIMES.has(file.mimetype)) {
      res.status(415).json({ error: `Unsupported audio type: ${file.mimetype}` });
      return;
    }

    const folder = kind === 'image' ? 'duhartist/images' : 'duhartist/audio';
    const resource_type = kind === 'image' ? 'image' : 'video';

    const result = await streamToCloudinary(file.buffer, { resource_type, folder });

    res.status(201).json({
      url: result.secure_url,
      publicId: result.public_id,
      resourceType: result.resource_type,
      kind,
    });
  } catch (err) {
    // Cloudinary's own size rejection → 413 (client error), not 500 (server error)
    if (
      err &&
      typeof err === 'object' &&
      'http_code' in err &&
      (err as { http_code: unknown }).http_code === 413
    ) {
      res.status(413).json({
        error: 'File too large for Cloudinary — maximum 100 MB on free tier',
      });
      return;
    }
    next(err);
  }
});

// Multer errors bypass the route handler's try/catch — catch them at the router level.
router.use((err: unknown, _req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      res.status(413).json({
        error: 'File too large — maximum 100 MB per upload',
      });
      return;
    }
    res.status(400).json({ error: `Upload error: ${err.message}` });
    return;
  }
  next(err);
});

export default router;