import { Router, raw } from 'express';
import type { Request, Response } from 'express';
import Stripe from 'stripe';
import { stripe } from '../lib/stripe.js';
import { prisma } from '../lib/prisma.js';
import { sendOrderConfirmation, type SendableOrder } from '../lib/email/order-confirmation.js';
import { alertOrderFailure } from '../lib/alerts.js';
import { OrderStatus } from '../generated/prisma/client.js';
import type { Prisma } from '../generated/prisma/client.js';
import type { ShippingAddress, CartItem } from '@duhartist/shared';
import { v2 as cloudinary } from 'cloudinary';

const router = Router();

function getSignedUrl(fileUrl: string): string | null {
  try {
    const uploadIdx = fileUrl.indexOf('/upload/');
    if (uploadIdx === -1) return null;
    const afterUpload = fileUrl.slice(uploadIdx + '/upload/'.length);
    const lastDot = afterUpload.lastIndexOf('.');
    const ext = lastDot !== -1 ? afterUpload.slice(lastDot + 1).toLowerCase() : 'png';
    const publicId = lastDot !== -1 ? afterUpload.slice(0, lastDot) : afterUpload;
    return cloudinary.utils.private_download_url(publicId, ext, {
      expires_at: Math.floor(Date.now() / 1000) + 60 * 60 * 24,
    });
  } catch (err) {
    console.error('Failed to sign Cloudinary URL:', err);
    return null;
  }
}

type OrderWithJoinedItems = Prisma.OrderGetPayload<{
  include: {
    items: {
      include: {
        product: { select: { id: true; name: true; slug: true; images: true; category: true } };
        variant: { select: { id: true; sku: true; size: true; color: true } };
      };
    };
  };
}>;

type ProductSnapshot = {
  name: string;
  image: string | null;
  variantLabel: string | null;
  priceAtPurchase?: number;
  productId?: string;
  variantId?: string;
};

interface Payload {
  items: CartItem[];
  email: string;
  customerName: string;
  shippingAddress: ShippingAddress;
  notes: string | null;
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  lineSnapshots: Array<{
    variantId: string;
    productId: string;
    quantity: number;
    unitPriceCents: number;
    productName: string;
    variantLabel: string;
  }>;
}

router.post(
  '/stripe',
  raw({ type: 'application/json' }),
  async (req: Request, res: Response) => {
    const sig = req.headers['stripe-signature'];
    const secret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!sig || !secret) {
      res.status(400).json({ error: 'Missing signature or webhook secret' });
      return;
    }

    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(req.body, sig, secret);
    } catch (err) {
      console.error('Webhook signature verification failed:', err);
      res.status(400).json({ error: 'Invalid signature' });
      return;
    }

    // ---------- Subscription lifecycle events ----------
    if (event.type === 'customer.subscription.updated') {
      const sub = event.data.object as Stripe.Subscription;
      await prisma.subscription.updateMany({
        where: { stripeSubscriptionId: sub.id },
        data: {
          status: mapStripeStatus(sub.status),
          currentPeriodEnd: new Date(getCurrentPeriodEnd(sub) * 1000),
        },
      });
      res.json({ received: true });
      return;
    }

    if (event.type === 'customer.subscription.deleted') {
      const sub = event.data.object as Stripe.Subscription;
      await prisma.subscription.updateMany({
        where: { stripeSubscriptionId: sub.id },
        data: { status: 'CANCELLED' },
      });
      res.json({ received: true });
      return;
    }

    if (event.type !== 'checkout.session.completed') {
      res.json({ received: true });
      return;
    }

    const session = event.data.object as Stripe.Checkout.Session;

    // ---------- Subscription checkout branch ----------
    if (session.mode === 'subscription') {
      const fanId = session.metadata?.fanId;
      const tierId = session.metadata?.tierId;
      if (!fanId || !session.subscription) {
        console.error('Subscription webhook missing metadata/subscription', session.id);
        res.json({ received: true });
        return;
      }

      const stripeSubId = typeof session.subscription === 'string'
        ? session.subscription
        : session.subscription.id;

      const existingSub = await prisma.subscription.findUnique({
        where: { stripeSubscriptionId: stripeSubId },
      });
      if (existingSub) {
        res.json({ received: true, duplicate: true });
        return;
      }

      const stripeSub = await stripe.subscriptions.retrieve(stripeSubId);
      const tier = tierId
        ? await prisma.subscriptionTier.findUnique({ where: { id: tierId } })
        : null;

      await prisma.subscription.create({
        data: {
          fanId,
          tierId: tier?.id ?? null,
          months: tier?.months ?? 1,
          stripeSubscriptionId: stripeSubId,
          stripeCustomerId: typeof session.customer === 'string'
            ? session.customer
            : session.customer?.id ?? '',
          status: 'ACTIVE',
          priceCents: tier?.priceCents ?? 0,
          currentPeriodEnd: new Date(getCurrentPeriodEnd(stripeSub) * 1000),
        },
      });

      res.json({ received: true });
      return;
    }

    // ---------- One-time order branch (existing) ----------
    const existing = await prisma.order.findUnique({
      where: { stripeSessionId: session.id },
      select: { id: true, orderNumber: true },
    });
    if (existing) {
      res.json({ received: true, duplicate: true, orderId: existing.id });
      return;
    }

    const pendingId = session.metadata?.pendingCheckoutId;
    if (!pendingId) {
      res.status(400).json({ error: 'Missing pending checkout reference' });
      return;
    }

    const pending = await prisma.pendingCheckout.findUnique({
      where: { id: pendingId },
      select: { payload: true },
    });
    if (!pending) {
      res.status(404).json({ error: 'Pending checkout not found' });
      return;
    }

    const payload = pending.payload as unknown as Payload;
    const year = new Date().getFullYear();
    const seqResult = await prisma.$queryRaw<Array<{ nextval: bigint }>>`
      SELECT nextval('order_number_seq') AS nextval
    `;
    const seqRow = seqResult[0];
    if (!seqRow) {
      res.status(500).json({ error: 'Order number allocation failed' });
      return;
    }
    const orderNumber = `DUH-${year}-${String(seqRow.nextval).padStart(4, '0')}`;

    try {
      const order = await prisma.$transaction(async (tx) => {
        for (const line of payload.lineSnapshots) {
          const result = await tx.productVariant.updateMany({
            where: { id: line.variantId, active: true, inventory: { gte: line.quantity } },
            data: { inventory: { decrement: line.quantity } },
          });
          if (result.count === 0) throw new SoldOutError(line.variantId, line.quantity);
        }

        const productIds = [...new Set(payload.lineSnapshots.map((l) => l.productId))];
        const products = await tx.product.findMany({
          where: { id: { in: productIds } },
          select: { id: true, images: true },
        });
        const imageByProductId = new Map(products.map((p) => [p.id, p.images[0] ?? null]));

        return tx.order.create({
          data: {
            orderNumber,
            email: payload.email,
            customerName: payload.customerName,
            shippingAddress: payload.shippingAddress,
            subtotalCents: payload.subtotalCents,
            shippingCents: payload.shippingCents,
            taxCents: 0,
            totalCents: payload.totalCents,
            status: OrderStatus.PAID,
            stripeSessionId: session.id,
            stripePaymentId: typeof session.payment_intent === 'string' ? session.payment_intent : null,
            notes: payload.notes,
            items: {
              create: payload.lineSnapshots.map((line) => ({
                quantity: line.quantity,
                priceAtPurchase: line.unitPriceCents,
                variantId: line.variantId,
                productId: line.productId,
                productSnapshot: {
                  name: line.productName,
                  image: imageByProductId.get(line.productId) ?? null,
                  variantLabel: line.variantLabel || null,
                  priceAtPurchase: line.unitPriceCents,
                  productId: line.productId,
                  variantId: line.variantId,
                },
              })),
            },
          },
          include: {
            items: {
              include: {
                product: { select: { id: true, name: true, slug: true, images: true, category: true } },
                variant: { select: { id: true, sku: true, size: true, color: true } },
              },
            },
          },
        });
      });

      await prisma.pendingCheckout.delete({ where: { id: pendingId } }).catch(() => {});
      void sendConfirmation(order);
      res.json({ received: true, orderId: order.id });
    } catch (err) {
      if (err instanceof SoldOutError) {
        await alertOrderFailure({
          kind: 'SOLD_OUT',
          sessionId: session.id,
          email: payload.email,
          orderNumber,
          detail: `Variant ${err.variantId} could not fulfill qty ${err.quantity}.`,
        });
        res.json({ received: true, oversold: true });
        return;
      }

      if (isPrismaUniqueViolation(err)) {
        const dupe = await prisma.order.findUnique({
          where: { stripeSessionId: session.id },
          select: { id: true, orderNumber: true },
        });
        if (dupe) {
          res.json({ received: true, duplicate: true, orderId: dupe.id });
          return;
        }
      }

      await alertOrderFailure({
        kind: 'UNKNOWN',
        sessionId: session.id,
        email: payload.email,
        orderNumber,
        detail: err instanceof Error ? err.message : String(err),
      });
      res.status(500).json({ error: 'Order creation failed' });
    }
  },
);

class SoldOutError extends Error {
  constructor(public variantId: string, public quantity: number) {
    super(`Sold out: variant ${variantId} needs ${quantity}`);
  }
}

function isPrismaUniqueViolation(err: unknown): boolean {
  return typeof err === 'object' && err !== null && 'code' in err && (err as { code: string }).code === 'P2002';
}

function mapStripeStatus(status: Stripe.Subscription.Status): 'ACTIVE' | 'PAST_DUE' | 'CANCELLED' | 'INCOMPLETE' {
  switch (status) {
    case 'active':
    case 'trialing':
      return 'ACTIVE';
    case 'past_due':
      return 'PAST_DUE';
    case 'canceled':
    case 'unpaid':
      return 'CANCELLED';
    default:
      return 'INCOMPLETE';
  }
}

function getCurrentPeriodEnd(sub: Stripe.Subscription): number {
  const itemEnd = sub.items?.data?.[0]?.current_period_end;
  const topLevel = (sub as unknown as { current_period_end?: number }).current_period_end;
  return itemEnd ?? topLevel ?? 0;
}

async function sendConfirmation(order: OrderWithJoinedItems): Promise<void> {
  const { items: _items, ...orderRest } = order;
  const attachments: Array<{ path: string; filename: string }> = [];

  const digitalProductIds = [
    ...new Set(
      order.items
        .filter((item) => item.product?.category === 'DIGITAL')
        .map((item) => item.productId!)
        .filter(Boolean),
    ),
  ];

  if (digitalProductIds.length > 0) {
    const digitalProducts = await prisma.product.findMany({
      where: { id: { in: digitalProductIds } },
      select: { id: true, digitalFiles: true },
    });
    const byId = new Map(digitalProducts.map((p) => [p.id, p.digitalFiles]));

    for (const item of order.items) {
      if (item.product?.category === 'DIGITAL' && item.productId) {
        const files = byId.get(item.productId) ?? [];
        for (const fileUrl of files) {
          const filename = fileUrl.split('/').pop() ?? 'download';
          attachments.push({ path: fileUrl, filename });
        }
      }
    }
  }

  const sendable: SendableOrder = {
    order: {
      ...orderRest,
      shippingAddress: order.shippingAddress as SendableOrder['shippingAddress'],
      createdAt: order.createdAt.toISOString(),
      updatedAt: order.updatedAt.toISOString(),
    },
    items: order.items.map((item) => {
      const snapshot = item.productSnapshot as unknown as ProductSnapshot;
      return {
        quantity: item.quantity,
        priceAtPurchase: item.priceAtPurchase,
        productName: snapshot.name,
        variantLabel: snapshot.variantLabel ?? 'One size',
        digitalDownloads: undefined,
      };
    }),
    shippingAddress: order.shippingAddress as SendableOrder['shippingAddress'],
    attachments,
  };

  await sendOrderConfirmation(sendable).catch((err) => {
    console.error('Order confirmation email threw:', err);
  });
}

export default router;