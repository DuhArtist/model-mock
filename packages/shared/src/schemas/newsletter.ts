import { z } from 'zod';

export const subscribeNewsletterSchema = z.object({
  email: z.string().email('Invalid email'),
  name: z.string().optional(),
});
export type SubscribeNewsletterInput = z.infer<typeof subscribeNewsletterSchema>;

export const newsletterSubscriberSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  name: z.string().nullable(),
  confirmedAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
});
export type NewsletterSubscriber = z.infer<typeof newsletterSubscriberSchema>;