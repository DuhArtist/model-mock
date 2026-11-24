import { Router } from 'express';
import {
  createContactMessageSchema,
  contactListQuerySchema,
  contactUpdateSchema,
  type ContactListQuery,
} from '@duhartist/shared';
import { prisma } from '../lib/prisma.js';
import { reqParam } from '../middleware/req-param.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = Router();

// Public: submit a contact message (unchanged)
router.post('/', async (req, res, next) => {
  try {
    const parsed = createContactMessageSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid body', issues: parsed.error.issues });
      return;
    }
    const message = await prisma.contactMessage.create({
      data: {
        name: parsed.data.name,
        email: parsed.data.email,
        subject: parsed.data.subject ?? null,
        message: parsed.data.message,
      },
      select: { id: true, createdAt: true },
    });
    res.status(201).json({
      message: { id: message.id, createdAt: message.createdAt.toISOString() },
    });
  } catch (err) {
    next(err);
  }
});

// Admin: list, paginated, filter by read/unread, search
router.get('/', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const parsed = contactListQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid query', issues: parsed.error.issues });
      return;
    }
    const q: ContactListQuery = parsed.data;

    const where = {
      ...(q.read === 'read'
        ? { readAt: { not: null } }
        : q.read === 'unread'
          ? { readAt: null }
          : {}),
      ...(q.search
        ? {
            OR: [
              { name: { contains: q.search, mode: 'insensitive' as const } },
              { email: { contains: q.search, mode: 'insensitive' as const } },
              { subject: { contains: q.search, mode: 'insensitive' as const } },
              { message: { contains: q.search, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };

    const [messages, total] = await Promise.all([
      prisma.contactMessage.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (q.page - 1) * q.limit,
        take: q.limit,
      }),
      prisma.contactMessage.count({ where }),
    ]);

    res.json({ messages, total, page: q.page, limit: q.limit });
  } catch (err) {
    next(err);
  }
});

// Admin: mark read/unread, set repliedAt
router.patch('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const id = reqParam(req, 'id');
    const parsed = contactUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid body', issues: parsed.error.issues });
      return;
    }

    const existing = await prisma.contactMessage.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ error: 'Message not found' });
      return;
    }

    const data: {
      readAt?: Date | null;
      repliedAt?: Date | null;
    } = {};
    if (parsed.data.read !== undefined) {
      data.readAt = parsed.data.read ? new Date() : null;
    }
    if (parsed.data.repliedAt !== undefined) {
      data.repliedAt =
        parsed.data.repliedAt === null ? null : new Date(parsed.data.repliedAt);
    }

    const message = await prisma.contactMessage.update({ where: { id }, data });
    res.json({ message });
  } catch (err) {
    next(err);
  }
});

// Admin: delete a message
router.delete('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const id = reqParam(req, 'id');
    const existing = await prisma.contactMessage.findUnique({ where: { id }, select: { id: true } });
    if (!existing) {
      res.status(404).json({ error: 'Message not found' });
      return;
    }
    await prisma.contactMessage.delete({ where: { id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;