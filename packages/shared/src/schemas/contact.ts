import { z } from 'zod';

export const createContactMessageSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Invalid email'),
  subject: z.string().min(1, 'Subject is required'),
  message: z.string().min(1, 'Message is required').max(5000),
});
export type CreateContactMessageInput = z.infer<typeof createContactMessageSchema>;

export const contactMessageSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().email(),
  subject: z.string().nullable(),
  message: z.string(),
  read: z.boolean(),
  repliedAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
});
export type ContactMessage = z.infer<typeof contactMessageSchema>;