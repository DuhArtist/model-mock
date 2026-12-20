import { z } from 'zod';

export const productCategorySchema = z.enum([
  'APPAREL',
  'PRINT',
  'CANVAS',
  'DIGITAL',
  'NOVELTY',
]);
export type ProductCategory = z.infer<typeof productCategorySchema>;

const htmlStringSchema = z
  .string()
  .refine((v) => !/<script\b/i.test(v), 'HTML must not contain <script> tags');

// ============================================================
// Product
// ============================================================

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
  description: z.string().nullable(),
  category: productCategorySchema,
  basePrice: z.number().int().nonnegative(),
  images: z.array(z.string().url()),
  active: z.boolean(),
  sortOrder: z.number().int().min(1),

  isFeatured: z.boolean(),
  digitalFiles: z.array(z.string().url()),
  inventoryCount: z.number().int().nonnegative().nullable(),
  etsyUrl: z.string().url().nullable(),
  gumroadUrl: z.string().url().nullable(),

  // Sale pricing (Phase E1)
  salePriceCents: z.number().int().nonnegative().nullable(),
  salePercent: z.number().int().min(1).max(99).nullable(),
  saleStartAt: z.string().datetime().nullable(),
  saleEndAt: z.string().datetime().nullable(),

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
  relatedTo: z.array(relatedProductSchema).optional(),
});
export type ProductWithVariants = z.infer<typeof productWithVariantsSchema>;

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

const saleFieldsRefine = (data: {
  basePrice?: number;
  salePriceCents?: number | null;
  salePercent?: number | null;
  saleStartAt?: string | null;
  saleEndAt?: string | null;
}, ctx: z.RefinementCtx) => {
  const hasPrice = data.salePriceCents != null;
  const hasPercent = data.salePercent != null;
  const hasAnySale = hasPrice || hasPercent;
  const hasBothDates = data.saleStartAt != null && data.saleEndAt != null;

  if (hasAnySale && !hasBothDates) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Sale requires both saleStartAt and saleEndAt',
      path: ['saleStartAt'],
    });
  }
  if (data.saleStartAt && data.saleEndAt) {
    if (new Date(data.saleEndAt) <= new Date(data.saleStartAt)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'saleEndAt must be after saleStartAt',
        path: ['saleEndAt'],
      });
    }
  }
  if (hasPrice && data.salePriceCents != null && data.basePrice != null) {
    if (data.salePriceCents >= data.basePrice) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'salePriceCents must be less than basePrice',
        path: ['salePriceCents'],
      });
    }
  }
  if (!hasAnySale && (data.saleStartAt || data.saleEndAt)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Sale dates set without a sale price or percent',
      path: ['salePriceCents'],
    });
  }
};

const productBaseFields = z.object({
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
  sortOrder: z.number().int().optional(),

  isFeatured: z.boolean().default(false),
  digitalFiles: z.array(z.string().url()).default([]),
  inventoryCount: z.number().int().nonnegative().nullable().optional(),
  etsyUrl: z.string().url().nullable().optional(),
  gumroadUrl: z.string().url().nullable().optional(),
  relatedProductIds: z.array(z.string()).optional(),

  // Sale pricing
  salePriceCents: z.number().int().nonnegative().nullable().optional(),
  salePercent: z.number().int().min(1).max(99).nullable().optional(),
  saleStartAt: z.string().datetime().nullable().optional(),
  saleEndAt: z.string().datetime().nullable().optional(),

  variants: z.array(productVariantCreateSchema).default([]),
});

export const productCreateSchema = productBaseFields.superRefine(saleFieldsRefine);
export type ProductCreate = z.infer<typeof productCreateSchema>;

// Build the update schema from the BASE object (before superRefine) so
// .omit / .partial still exist on ZodObject.
export const productUpdateSchema = productBaseFields
  .omit({ variants: true })
  .partial()
  .superRefine(saleFieldsRefine);
export type ProductUpdate = z.infer<typeof productUpdateSchema>;

export const productListQuerySchema = z.object({
  category: productCategorySchema.optional(),
  collection: z.string().optional(), // artwork collection slug
  active: z.coerce.boolean().optional(),
  featured: z.coerce.boolean().optional(),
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
// Sale price helpers (shared)
// ============================================================

/**
 * Compute the effective sale price for a product at a given time.
 * Returns the sale price in cents if a sale is active, or null if not.
 *
 * Precedence: salePriceCents (absolute) > salePercent (computed).
 * A sale is active when saleStartAt <= now <= saleEndAt AND a price/percent is set.
 */
export function computeSalePriceCents(
  product: {
    basePrice: number;
    salePriceCents: number | null;
    salePercent: number | null;
    saleStartAt: Date | string | null;
    saleEndAt: Date | string | null;
  },
  now: Date = new Date(),
): number | null {
  if (!product.saleStartAt || !product.saleEndAt) return null;
  const start =
    typeof product.saleStartAt === 'string'
      ? new Date(product.saleStartAt)
      : product.saleStartAt;
  const end =
    typeof product.saleEndAt === 'string'
      ? new Date(product.saleEndAt)
      : product.saleEndAt;
  if (now < start || now > end) return null;

  if (
    product.salePriceCents != null &&
    product.salePriceCents < product.basePrice
  ) {
    return product.salePriceCents;
  }
  if (
    product.salePercent != null &&
    product.salePercent >= 1 &&
    product.salePercent <= 99
  ) {
    return Math.round(product.basePrice * (1 - product.salePercent / 100));
  }
  return null;
}

/**
 * Whether a sale is currently active for the given product.
 */
export function isSaleActive(
  product: {
    basePrice: number;
    salePriceCents: number | null;
    salePercent: number | null;
    saleStartAt: Date | string | null;
    saleEndAt: Date | string | null;
  },
  now: Date = new Date(),
): boolean {
  return computeSalePriceCents(product, now) !== null;
}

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
  variantId: z.string().nullable(),
  productId: z.string().nullable(),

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

const ORDER_STATUS_TRANSITIONS: Record<OrderStatus, ReadonlySet<OrderStatus>> = {
  PENDING: new Set(),
  PAID: new Set(['FULFILLED', 'CANCELLED', 'REFUNDED']),
  FULFILLED: new Set(['REFUNDED']),
  CANCELLED: new Set(),
  REFUNDED: new Set(),
};

export function nextOrderStatuses(current: OrderStatus): ReadonlySet<OrderStatus> {
  return ORDER_STATUS_TRANSITIONS[current];
}

export const checkoutConfigSchema = z.object({
  flatShippingCents: z.number().int().nonnegative(),
  freeShippingThresholdCents: z.number().int().nonnegative(),
  currency: z.literal('usd'),
});
export type CheckoutConfig = z.infer<typeof checkoutConfigSchema>;