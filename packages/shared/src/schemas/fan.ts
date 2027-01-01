import { z } from 'zod';

export const fanSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  name: z.string().nullable(),
  emailVerified: z.boolean(),
  createdAt: z.string(),
});

export const magicLinkRequestSchema = z.object({
  email: z.string().email('Invalid email'),
});

export const magicLinkVerifySchema = z.object({
  token: z.string().min(1),
});

export const fanRegisterSchema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  name: z.string().optional(),
});

export const fanLoginSchema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(1, 'Password is required'),
});

export const setFanPasswordSchema = z.object({
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export const fanAuthResponseSchema = z.object({
  token: z.string(),
  fan: fanSchema,
});

export type Fan = z.infer<typeof fanSchema>;
export type FanAuthResponse = z.infer<typeof fanAuthResponseSchema>;