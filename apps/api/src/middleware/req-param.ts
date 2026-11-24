import type { Request } from 'express';

export function reqParam(req: Request, key: string): string {
  const v = (req.params as Record<string, string | string[] | undefined>)[key];
  if (typeof v !== 'string' || v.length === 0) {
    throw Object.assign(new Error(`Missing route param: ${key}`), { status: 400 });
  }
  return v;
}