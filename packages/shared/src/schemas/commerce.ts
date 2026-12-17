import { z } from 'zod';

export const productCategorySchema = z.enum([
  'APPAREL',
  'PRINT',
  'CANVAS',
  'DIGITAL',
  'NOVELTY',
]);
export type ProductCategory = z.infer<typeof productCategorySchema>;

// TipTap HTML — server-side sanity check to reject obvious XSS payloads.
// Full sanitization happens at render time (DOMPurify).
const htmlStringSchema = z
  .string()
  .refine((v) => !/<script\b/i.test(v), 'HTML must not contain <script> tags');

// ============================================================
// Product
// ============================================================

/**
 * Slim related-product shape returned in `relatedTo` on the by-slug response.
 * Only the fields the Related Products grid needs — no variants, no description.
 */
export const relatedProductSchema = z.object({
  id: z.string(),
  name: z.string().optional(),
  slug: z.string().optional(),
  basePrice: z.number().int().nonnegative().optional(),
  images: z.array(z.string().url()).optional(),
});
export type RelatedProduct = z.infer<typeof relatedProductSchema>;

export const productSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  description: z.string().nullable(), // HTML
  category: productCategorySchema,
  basePrice: z.number().int().nonnegative(),
  images: z.array(z.string().url()),
  active: z.boolean(),
  sortOrder: z.number().int().min(1), // 1 = latest

  // Phase Polish additions
  isFeatured: z.boolean(),
  digitalFiles: z.array(z.string().url()),
  inventoryCount: z.number().int().nonnegative().nullable(),
  etsyUrl: z.string().url().nullable(),
  gumroadUrl: z.string().url().nullable(),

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

export const productVariantCreateSchema = z.object({
  sku: z.string().min(1),
  size: z.string().nullable().optional(),
  color: z.string().nullable().optional(),
  price: z.number().int().nonnegative().nullable().optional(),
  inventory: z.number().int().nonnegative().default(0),
  active: z.boolean().default(true),
});
export type ProductVariantCreate = z.infer<typeof productVariantCreateSchema>;

export const productVariantUpdateSchema = productVariantCreateSchema.partial();
export type ProductVariantUpdate = z.infer<typeof productVariantUpdateSchema>;

export const productWithVariantsSchema = productSchema.extend({
  variants: z.array(productVariantSchema),
  /**
   * Related products — populated by GET /products/by-slug/:slug.
   * `relatedTo` is the products THIS product points at (Prisma self-relation).
   * Optional because list/admin endpoints don't include it.
   */
  relatedTo: z.array(relatedProductSchema).optional(),
});
export type ProductWithVariants = z.infer<typeof productWithVariantsSchema>;

// Shape returned by GET /api/products/by-slug/:slug — includes related products.
// (Legacy alias — the by-slug response uses `relatedTo`, which is now on
// productWithVariantsSchema. Kept for any consumer still using this name.)
export const productWithRelationsSchema = productWithVariantsSchema.extend({
  relatedProducts: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        slug: z.string(),
        basePrice: z.number().int(),
        images: z.array(z.string().url()),
      }),
    )
    .optional(),
});
export type ProductWithRelations = z.infer<typeof productWithRelationsSchema>;

export const productCreateSchema = z.object({
  name: z.string().min(1),
  slug: z
    .string()
    .min(1)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be lowercase kebab-case'),
  description: htmlStringSchema.nullable().optional(),
  category: productCategorySchema,
  basePrice: z.number().int().nonnegative(),
  images: z.array(z.string().url()).default([]),
  active: z.boolean().default(true),
  sortOrder: z.number().int().optional(), // server computes on create

  // Phase Polish additions
  isFeatured: z.boolean().default(false),
  digitalFiles: z.array(z.string().url()).default([]),
  inventoryCount: z.number().int().nonnegative().nullable().optional(),
  etsyUrl: z.string().url().nullable().optional(),
  gumroadUrl: z.string().url().nullable().optional(),
  relatedProductIds: z.array(z.string()).optional(),

  // Variants — only meaningful for APPAREL / CANVAS / NOVELTY.
  // Ignored by the server for DIGITAL (uses digitalFiles) and PRINT (uses inventoryCount).
  variants: z.array(productVariantCreateSchema).default([]),
});
export type ProductCreate = z.infer<typeof productCreateSchema>;

// Variants are managed through their own endpoints (see CONVENTIONS: tracks pattern).
export const productUpdateSchema = productCreateSchema
  .omit({ variants: true })
  .partial();
export type ProductUpdate = z.infer<typeof productUpdateSchema>;

export const productListQuerySchema = z.object({
  category: productCategorySchema.optional(),
  active: z.coerce.boolean().optional(),
  featured: z.coerce.boolean().optional(), // ?featured=true
  search: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
export type ProductListQuery = z.infer<typeof productListQuerySchema>;

export const productListResponseSchema = z.object({
  products: z.array(productWithVariantsSchema),
  total: z.number().int(),
  page: z.number().int(),
  limit: z.number().int(),
});
export type ProductListResponse = z.infer<typeof productListResponseSchema>;

// ============================================================
// Orders
// ============================================================

export const orderStatusSchema = z.enum([
  'PENDING',
  'PAID',
  'FULFILLED',
  'CANCELLED',
  'REFUNDED',
]);
export type OrderStatus = z.infer<typeof orderStatusSchema>;

export const shippingAddressSchema = z.object({
  line1: z.string().min(1),
  line2: z.string().nullable().optional(),
  city: z.string().min(1),
  state: z.string().min(2).max(2),
  zip: z.string().min(5).max(10),
  country: z.literal('US'),
});
export type ShippingAddress = z.infer<typeof shippingAddressSchema>;

export const orderItemSchema = z.object({
  id: z.string(),
  quantity: z.number().int().positive(),
  priceAtPurchase: z.number().int().nonnegative(),
  orderId: z.string(),
  variantId: z.string().nullable(), // nullable — product/variant may be deleted
  productId: z.string().nullable(),

  // Phase Polish: snapshot preserves history even after product deletion
  productSnapshot: z.object({
    name: z.string(),
    image: z.string().nullable(),
    variantLabel: z.string().nullable(),
    priceAtPurchase: z.number().int().nonnegative().optional(),
    productId: z.string().optional(),
    variantId: z.string().optional(),
  }),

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

export const orderItemDetailedSchema = orderItemSchema.extend({
  // product/variant may be null now (deleted product)
  product: z
    .object({
      id: z.string(),
      name: z.string(),
      slug: z.string(),
      images: z.array(z.string().url()),
    })
    .nullable(),
  variant: z
    .object({
      id: z.string(),
      sku: z.string(),
      size: z.string().nullable(),
      color: z.string().nullable(),
    })
    .nullable(),
});
export type OrderItemDetailed = z.infer<typeof orderItemDetailedSchema>;

export const orderWithItemsSchema = orderSchema.extend({
  items: z.array(orderItemDetailedSchema),
});
export type OrderWithItems = z.infer<typeof orderWithItemsSchema>;

export const orderListQuerySchema = z.object({
  status: orderStatusSchema.optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
export type OrderListQuery = z.infer<typeof orderListQuerySchema>;

export const orderListResponseSchema = z.object({
  orders: z.array(orderSchema),
  total: z.number().int(),
  page: z.number().int(),
  limit: z.number().int(),
});
export type OrderListResponse = z.infer<typeof orderListResponseSchema>;

export const orderUpdateSchema = z.object({
  status: orderStatusSchema.optional(),
  notes: z.string().nullable().optional(),
});
export type OrderUpdate = z.infer<typeof orderUpdateSchema>;

// ============================================================
// Order status transitions
// ============================================================

/**
 * Strict transition map. PENDING is retired — kept in the enum for historical
 * compatibility but never a transition target and never a valid "from" state.
 * CANCELLED and REFUNDED are terminal.
 */
const ORDER_STATUS_TRANSITIONS: Record<OrderStatus, ReadonlySet<OrderStatus>> = {
  PENDING: new Set(),
  PAID: new Set(['FULFILLED', 'CANCELLED', 'REFUNDED']),
  FULFILLED: new Set(['REFUNDED']),
  CANCELLED: new Set(),
  REFUNDED: new Set(),
};

/** Admin-facing set of valid next statuses given a current status. */
export function nextOrderStatuses(current: OrderStatus): ReadonlySet<OrderStatus> {
  return ORDER_STATUS_TRANSITIONS[current];
}

export const checkoutConfigSchema = z.object({
  flatShippingCents: z.number().int().nonnegative(),
  freeShippingThresholdCents: z.number().int().nonnegative(),
  currency: z.literal('usd'),
});
export type CheckoutConfig = z.infer<typeof checkoutConfigSchema>;