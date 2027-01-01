import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma.js';

export interface FanJwtPayload {
  fanId: string;
  email: string;
  type: 'fan';
}

export interface FanAuthenticatedRequest extends Request {
  fan?: { id: string; email: string; name: string | null };
}

function extractToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return null;
  return header.slice(7);
}

export async function requireFanAuth(
  req: FanAuthenticatedRequest,
  res: Response,
  next: NextFunction,
) {
  const token = extractToken(req);
  if (!token) return res.status(401).json({ error: 'Not authenticated' });

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET!) as FanJwtPayload;
    if (payload.type !== 'fan') {
      return res.status(401).json({ error: 'Invalid token type' });
    }
    const fan = await prisma.fan.findUnique({ where: { id: payload.fanId } });
    if (!fan) return res.status(401).json({ error: 'Fan not found' });
    req.fan = { id: fan.id, email: fan.email, name: fan.name };
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid token' });
  }
}

export async function optionalFanAuth(
  req: FanAuthenticatedRequest,
  _res: Response,
  next: NextFunction,
) {
  const token = extractToken(req);
  if (!token) return next();

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET!) as FanJwtPayload;
    if (payload.type !== 'fan') return next();
    const fan = await prisma.fan.findUnique({ where: { id: payload.fanId } });
    if (fan) req.fan = { id: fan.id, email: fan.email, name: fan.name };
  } catch {
    // ignore — anonymous
  }
  next();
}