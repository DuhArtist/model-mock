import { z } from 'zod';

// Client cart line — keyed by variantId (each variant is its own line)
export const cartItemSchema = z.object({
  variantId: z.string(),
  productId: z.string(),
  quantity: z.number().int().min(1).max(99),
});
export type CartItem = z.infer<typeof cartItemSchema>;

export const cartSchema = z.object({
  items: z.array(cartItemSchema).min(1),
});
export type Cart = z.infer<typeof cartSchema>;

// ------------------------------------------------------------
// Checkout request (POST /api/checkout/create-session)
// ------------------------------------------------------------

export const checkoutRequestSchema = z.object({
  items: z.array(cartItemSchema).min(1),
  email: z.string().email(),
  customerName: z.string().min(1),
  shippingAddress: z.object({
    line1: z.string().min(1),
    line2: z.string().nullable().optional(),
    city: z.string().min(1),
    state: z.string().min(2).max(2),
    zip: z.string().min(5).max(10),
    country: z.literal('US'),
  }),
  notes: z.string().nullable().optional(),
});
export type CheckoutRequest = z.infer<typeof checkoutRequestSchema>;

export const checkoutResponseSchema = z.object({
  url: z.string().url(), // Stripe hosted Checkout URL
  sessionId: z.string(),
});
export type CheckoutResponse = z.infer<typeof checkoutResponseSchema>;