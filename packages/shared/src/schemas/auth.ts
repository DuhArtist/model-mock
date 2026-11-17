import { z } from 'zod';

// Matches Prisma `enum Role { ADMIN EDITOR }` — NOT ADMIN/CUSTOMER.
// Phase 1 has admin-only auth; CUSTOMER was a planning artifact.
export const userRoleSchema = z.enum(['ADMIN', 'EDITOR']);
export type UserRole = z.infer<typeof userRoleSchema>;

// Public user shape — never includes passwordHash. `name` is non-null in Prisma.
export const userSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  name: z.string(),
  role: userRoleSchema,
  createdAt: z.string().datetime(),
});
export type User = z.infer<typeof userSchema>;

export const loginSchema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(1, 'Password is required'),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const loginResponseSchema = z.object({
  token: z.string(),
  user: userSchema,
});
export type LoginResponse = z.infer<typeof loginResponseSchema>;

export const meResponseSchema = z.object({
  user: userSchema,
});
export type MeResponse = z.infer<typeof meResponseSchema>;