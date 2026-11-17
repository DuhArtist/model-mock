import { Router } from 'express';
import { createContactMessageSchema } from '@duhartist/shared';
import { prisma } from '../lib/prisma.js';

const router = Router();

/**
 * POST /api/contact
 * Public — no auth. Validates with createContactMessageSchema.
 * Returns only { id, createdAt } — the submitter doesn't need internal fields.
 */
router.post('/', async (req, res, next) => {
  try {
    const parsed = createContactMessageSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid body', issues: parsed.error.issues });
      return;
    }

    const message = await prisma.contactMessage.create({
      data: parsed.data,
      select: { id: true, createdAt: true },
    });

    res.status(201).json({
      message: {
        id: message.id,
        createdAt: message.createdAt.toISOString(),
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;