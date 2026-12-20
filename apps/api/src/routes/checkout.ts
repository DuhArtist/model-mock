import { Router } from 'express';
import { checkoutRequestSchema, computeSalePriceCents } from '@duhartist/shared';
import { prisma } from '../lib/prisma.js';
import { stripe } from '../lib/stripe.js';

const router = Router();

const FLAT_SHIPPING_CENTS = 399;
const FREE_SHIPPING_THRESHOLD_CENTS = 7500;

/** GET /api/checkout/config — public shipping/pricing constants. */
router.get('/config', (_req, res) => {
  res.json({
    flatShippingCents: FLAT_SHIPPING_CENTS,
    freeShippingThresholdCents: FREE_SHIPPING_THRESHOLD_CENTS,
    currency: 'usd',
  });
});

/**
 * POST /api/checkout/create-session
 * Public. Server re-prices from variant IDs — never trusts client totals.
 */
router.post('/create-session', async (req, res, next) => {
  try {
    const parsed = checkoutRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid body', issues: parsed.error.issues });
      return;
    }
    const { items, email, customerName, shippingAddress, notes } = parsed.data;
    const now = new Date();

    const variantIds = items.map((i) => i.variantId);
    const variants = await prisma.productVariant.findMany({
      where: { id: { in: variantIds } },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            basePrice: true,
            active: true,
            category: true,
            salePriceCents: true,
            salePercent: true,
            saleStartAt: true,
            saleEndAt: true,
          },
        },
      },
    });
    const byId = new Map(variants.map((v) => [v.id, v]));

    const lines = items.map((item) => {
      const variant = byId.get(item.variantId);
      if (!variant) throw new CheckoutError(`Variant ${item.variantId} not found`);
      if (!variant.active) throw new CheckoutError(`Variant ${variant.sku} is inactive`);
      if (!variant.product.active)
        throw new CheckoutError(`Product ${variant.product.name} is inactive`);
      if (variant.inventory < item.quantity) {
        throw new CheckoutError(
          `Insufficient inventory for ${variant.sku} (have ${variant.inventory}, need ${item.quantity})`,
        );
      }

      // Price precedence:
      // 1. variant.price (if set) — the variant's own price, no sale applies
      // 2. active sale price on product.basePrice
      // 3. product.basePrice (default)
      let unitPriceCents: number;
      if (variant.price != null) {
        unitPriceCents = variant.price;
      } else {
        const salePrice = computeSalePriceCents(variant.product, now);
        unitPriceCents = salePrice ?? variant.product.basePrice;
      }

      return { variant, item, unitPriceCents };
    });

    const subtotalCents = lines.reduce(
      (sum, l) => sum + l.unitPriceCents * l.item.quantity,
      0,
    );

    // Digital-only carts ship free. Any physical item in the cart
    // triggers the flat-rate rule ($3.99, waived at $75+).
    const hasPhysicalItems = lines.some(
      (l) => l.variant.product.category !== 'DIGITAL',
    );

    const shippingCents = !hasPhysicalItems
      ? 0
      : subtotalCents >= FREE_SHIPPING_THRESHOLD_CENTS
        ? 0
        : FLAT_SHIPPING_CENTS;

    const totalCents = subtotalCents + shippingCents;

    const payload = {
      items,
      email,
      customerName,
      shippingAddress,
      notes: notes ?? null,
      subtotalCents,
      shippingCents,
      totalCents,
      lineSnapshots: lines.map((l) => ({
        variantId: l.variant.id,
        productId: l.variant.product.id,
        quantity: l.item.quantity,
        unitPriceCents: l.unitPriceCents,
        productName: l.variant.product.name,
        variantLabel:
          [l.variant.size, l.variant.color].filter(Boolean).join(' · ') ||
          'One size',
      })),
    };

    const pending = await prisma.pendingCheckout.create({
      data: { payload },
      select: { id: true },
    });

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      customer_email: email,
      line_items: [
        ...lines.map((l) => ({
          price_data: {
            currency: 'usd',
            product_data: {
              name: l.variant.product.name,
              description:
                [l.variant.size, l.variant.color].filter(Boolean).join(' · ') ||
                undefined,
            },
            unit_amount: l.unitPriceCents,
          },
          quantity: l.item.quantity,
        })),
        ...(shippingCents > 0
          ? [
              {
                price_data: {
                  currency: 'usd',
                  product_data: { name: 'Shipping (US flat rate)' },
                  unit_amount: shippingCents,
                },
                quantity: 1,
              },
            ]
          : []),
      ],
      metadata: {
        pendingCheckoutId: pending.id,
      },
      success_url: `${process.env.WEB_URL ?? 'http://localhost:5173'}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.WEB_URL ?? 'http://localhost:5173'}/checkout/cancel`,
    });

    res.json({ url: session.url, sessionId: session.id });
  } catch (err) {
    if (err instanceof CheckoutError) {
      res.status(400).json({ error: err.message });
      return;
    }
    next(err);
  }
});

class CheckoutError extends Error {}

export default router;