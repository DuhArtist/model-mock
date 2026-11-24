import { Request, Response, NextFunction } from 'express'
import { verifyToken, JWTPayload } from '../lib/auth.js'

export interface AuthenticatedRequest extends Request {
  user?: JWTPayload
}

export function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) {
  const authHeader = req.headers.authorization

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or invalid Authorization header' })
  }

  const token = authHeader.slice('Bearer '.length)

  try {
    const payload = verifyToken(token)
    req.user = payload
    next()
  } catch (error) {
    return res.status(401).json({ error: 'Invalid or expired token' })
  }
}

export function optionalAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
) {
  const authHeader = req.headers.authorization
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next()
    return
  }
  try {
    req.user = verifyToken(authHeader.slice('Bearer '.length))
  } catch {
    // Invalid/expired token on an optional route is treated as anonymous,
    // not a 401 — the route's own filter decides what anonymous sees.
    req.user = undefined
  }
  next()
}

export function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) {
  if (!req.user) {
    return res.status(500).json({ error: 'requireAdmin used without requireAuth — server misconfiguration' })
  }
  if (req.user.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Admin access required' })
  }
  next()
}

export function isAdmin(req: AuthenticatedRequest): boolean {
  return req.user?.role === 'ADMIN'
}