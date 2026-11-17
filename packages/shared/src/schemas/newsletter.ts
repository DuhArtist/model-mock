import { z } from 'zod';

export const subscribeNewsletterSchema = z.object({
  email: z.string().email('Invalid email'),
  name: z.string().optional(),
  source: z.string().optional(),
});
export type SubscribeNewsletterInput = z.infer<typeof subscribeNewsletterSchema>;

export const newsletterSubscriberSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  name: z.string().nullable(),
  confirmed: z.boolean(),
  confirmToken: z.string().nullable(),
  source: z.string().nullable(),
  unsubscribedAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type NewsletterSubscriber = z.infer<typeof newsletterSubscriberSchema>;