import { z } from 'zod';

export const productCategorySchema = z.enum([
  'APPAREL',
  'PRINT',
  'CANVAS',
  'DIGITAL',
  'NOVELTY',
]);
export type ProductCategory = z.infer<typeof productCategorySchema>;

export const productSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  description: z.string().nullable(),
  category: productCategorySchema,
  basePrice: z.number().int().nonnegative(),
  images: z.array(z.string().url()),
  active: z.boolean(),
  sortOrder: z.number().int(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type Product = z.infer<typeof productSchema>;

export const productVariantSchema = z.object({
  id: z.string(),
  sku: z.string(),
  size: z.string().nullable(),
  color: z.string().nullable(),
  price: z.number().int().nonnegative().nullable(),
  inventory: z.number().int().nonnegative(),
  active: z.boolean(),
  productId: z.string(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type ProductVariant = z.infer<typeof productVariantSchema>;

export const orderStatusSchema = z.enum([
  'PENDING',
  'PAID',
  'FULFILLED',
  'CANCELLED',
  'REFUNDED',
]);
export type OrderStatus = z.infer<typeof orderStatusSchema>;

export const shippingAddressSchema = z.object({
  line1: z.string(),
  line2: z.string().optional(),
  city: z.string(),
  state: z.string(),
  zip: z.string(),
  country: z.string(),
});
export type ShippingAddress = z.infer<typeof shippingAddressSchema>;

export const orderItemSchema = z.object({
  id: z.string(),
  quantity: z.number().int().positive(),
  priceAtPurchase: z.number().int().nonnegative(),
  orderId: z.string(),
  variantId: z.string(),
  productId: z.string(),
  createdAt: z.string().datetime(),
});
export type OrderItem = z.infer<typeof orderItemSchema>;

export const orderSchema = z.object({
  id: z.string(),
  orderNumber: z.string(),
  email: z.string().email(),
  customerName: z.string(),
  shippingAddress: shippingAddressSchema,
  subtotalCents: z.number().int().nonnegative(),
  shippingCents: z.number().int().nonnegative(),
  taxCents: z.number().int().nonnegative(),
  totalCents: z.number().int().nonnegative(),
  status: orderStatusSchema,
  stripeSessionId: z.string().nullable(),
  stripePaymentId: z.string().nullable(),
  notes: z.string().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  items: z.array(orderItemSchema).optional(),
});
export type Order = z.infer<typeof orderSchema>;