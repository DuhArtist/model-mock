import { z } from 'zod';

// Existing public create schema — unchanged
export const createContactMessageSchema = z.object({
  name: z.string().min(1).max(120),
  email: z.string().email(),
  subject: z.string().max(200).nullable().optional(),
  message: z.string().min(1).max(5000),
});
export type CreateContactMessageInput = z.infer<typeof createContactMessageSchema>;

// ------------------------------------------------------------
// Phase 5.5 — admin viewer (readAt replaces read)
// ------------------------------------------------------------

export const contactMessageSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().email(),
  subject: z.string().nullable(),
  message: z.string(),
  readAt: z.string().datetime().nullable(),
  repliedAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
});
export type ContactMessage = z.infer<typeof contactMessageSchema>;

export const contactListQuerySchema = z.object({
  read: z.enum(['read', 'unread', 'all']).default('all'),
  search: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
export type ContactListQuery = z.infer<typeof contactListQuerySchema>;

export const contactListResponseSchema = z.object({
  messages: z.array(contactMessageSchema),
  total: z.number().int(),
  page: z.number().int(),
  limit: z.number().int(),
});
export type ContactListResponse = z.infer<typeof contactListResponseSchema>;

// PATCH body — set readAt to now() (mark read) or null (mark unread)
export const contactUpdateSchema = z.object({
  read: z.boolean().optional(),
  repliedAt: z.string().datetime().nullable().optional(),
});
export type ContactUpdate = z.infer<typeof contactUpdateSchema>;

export const contactMessageResponseSchema = z.object({
  message: contactMessageSchema,
});
export type ContactMessageResponse = z.infer<typeof contactMessageResponseSchema>;