import { Router } from 'express';
import multer from 'multer';
import { cloudinary } from '../lib/cloudinary.js';
import { requireAdmin } from '../middleware/auth.js';

const router = Router();

// In-memory storage — files never touch disk. Cap at 25 MB.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
});

const IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const AUDIO_MIMES = new Set(['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg', 'audio/webm']);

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

/**
 * POST /api/uploads
 * Multipart: field name `file`, plus body field `kind` = 'image' | 'audio'.
 * Admin only.
 */
router.post('/', requireAdmin, upload.single('file'), async (req, res, next) => {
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
    // Audio uses resource_type 'video' — Cloudinary's bucket for audio/video.
    const resource_type = kind === 'image' ? 'image' : 'video';

    const result = await streamToCloudinary(file.buffer, { resource_type, folder });

    res.status(201).json({
      url: result.secure_url,
      publicId: result.public_id,
      resourceType: result.resource_type,
      kind,
    });
  } catch (err) {
    next(err);
  }
});

export default router;