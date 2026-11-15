import { z } from 'zod';

export const healthResponseSchema = z.object({
  ok: z.literal(true),
  version: z.string(),
  timestamp: z.string().datetime(),
});
export type HealthResponse = z.infer<typeof healthResponseSchema>;

export const dbHealthResponseSchema = z.object({
  ok: z.literal(true),
  userCount: z.number().int().nonnegative(),
});
export type DbHealthResponse = z.infer<typeof dbHealthResponseSchema>;