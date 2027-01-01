import { Router } from 'express';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import * as bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma.js';
import { sendMagicLinkEmail } from '../lib/email/magic-link.js';
import {
  magicLinkRequestSchema,
  magicLinkVerifySchema,
  fanRegisterSchema,
  fanLoginSchema,
  setFanPasswordSchema,
} from '@duhartist/shared';
import { requireFanAuth, type FanAuthenticatedRequest } from '../middleware/fan-auth.js';

export const fanAuthRouter = Router();

function signFanJwt(fan: { id: string; email: string }): string {
  return jwt.sign(
    { fanId: fan.id, email: fan.email, type: 'fan' },
    process.env.JWT_SECRET!,
    { expiresIn: '30d' },
  );
}

function serializeFan(fan: { id: string; email: string; name: string | null; emailVerified: boolean; createdAt: Date }) {
  return {
    id: fan.id,
    email: fan.email,
    name: fan.name,
    emailVerified: fan.emailVerified,
    createdAt: fan.createdAt.toISOString(),
  };
}

// POST /api/fan-auth/magic-link
fanAuthRouter.post('/magic-link', async (req, res, next) => {
  try {
    const { email } = magicLinkRequestSchema.parse(req.body);
    // Always 200 — don't leak whether the email exists.
    const fan = await prisma.fan.upsert({
      where: { email },
      update: {},
      create: { email },
    });
    const token = crypto.randomBytes(32).toString('hex');
    await prisma.magicToken.create({
      data: {
        token,
        fanId: fan.id,
        expiresAt: new Date(Date.now() + 15 * 60 * 1000),
      },
    });
    await sendMagicLinkEmail(email, token);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// POST /api/fan-auth/magic-verify
fanAuthRouter.post('/magic-verify', async (req, res, next) => {
  try {
    const { token } = magicLinkVerifySchema.parse(req.body);
    const record = await prisma.magicToken.findUnique({ where: { token } });
    if (!record || record.usedAt || record.expiresAt < new Date()) {
      return res.status(400).json({ error: 'Invalid or expired link' });
    }
    await prisma.magicToken.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    });
    const fan = await prisma.fan.update({
      where: { id: record.fanId },
      data: { emailVerified: true },
    });
    res.json({ token: signFanJwt(fan), fan: serializeFan(fan) });
  } catch (err) {
    next(err);
  }
});

// POST /api/fan-auth/register
fanAuthRouter.post('/register', async (req, res, next) => {
  try {
    const { email, password, name } = fanRegisterSchema.parse(req.body);
    const existing = await prisma.fan.findUnique({ where: { email } });
    if (existing) {
      return res.status(409).json({ error: 'Email already registered' });
    }
    const passwordHash = await bcrypt.hash(password, 12);
    const fan = await prisma.fan.create({
      data: { email, passwordHash, name: name ?? null },
    });
    res.status(201).json({ token: signFanJwt(fan), fan: serializeFan(fan) });
  } catch (err) {
    next(err);
  }
});

// POST /api/fan-auth/login
fanAuthRouter.post('/login', async (req, res, next) => {
  try {
    const { email, password } = fanLoginSchema.parse(req.body);
    const fan = await prisma.fan.findUnique({ where: { email } });
    if (!fan || !fan.passwordHash) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    const ok = await bcrypt.compare(password, fan.passwordHash);
    if (!ok) return res.status(401).json({ error: 'Invalid email or password' });
    res.json({ token: signFanJwt(fan), fan: serializeFan(fan) });
  } catch (err) {
    next(err);
  }
});

// POST /api/fan-auth/set-password (authenticated)
fanAuthRouter.post('/set-password', requireFanAuth, async (req: FanAuthenticatedRequest, res, next) => {
  try {
    const { password } = setFanPasswordSchema.parse(req.body);
    const passwordHash = await bcrypt.hash(password, 12);
    const fan = await prisma.fan.update({
      where: { id: req.fan!.id },
      data: { passwordHash },
    });
    res.json({ fan: serializeFan(fan) });
  } catch (err) {
    next(err);
  }
});

// GET /api/fan-auth/me
fanAuthRouter.get('/me', requireFanAuth, async (req: FanAuthenticatedRequest, res, next) => {
  try {
    const fan = await prisma.fan.findUnique({ where: { id: req.fan!.id } });
    if (!fan) return res.status(404).json({ error: 'Fan not found' });
    res.json({ fan: serializeFan(fan) });
  } catch (err) {
    next(err);
  }
});