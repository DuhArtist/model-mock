import type { Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma.js';
import type { FanAuthenticatedRequest } from './fan-auth.js';

export async function requireSubscriber(
  req: FanAuthenticatedRequest,
  res: Response,
  next: NextFunction,
) {
  if (!req.fan) return res.status(401).json({ error: 'Not authenticated' });

  const sub = await prisma.subscription.findFirst({
    where: { fanId: req.fan.id, status: 'ACTIVE' },
  });
  if (!sub) return res.status(403).json({ error: 'Active subscription required' });

  next();
}

export async function isSubscriber(fanId: string): Promise<boolean> {
  const sub = await prisma.subscription.findFirst({
    where: { fanId, status: 'ACTIVE' },
    select: { id: true },
  });
  return !!sub;
}