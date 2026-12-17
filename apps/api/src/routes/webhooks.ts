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

/**
 * Generate a 24-hour signed download URL for a digital file.
 *
 * `private_download_url(publicId, format, options)` needs a REAL extension —
 * `'auto'` is rejected by Cloudinary's /download API ("Invalid extension in
 * transformation: auto"). We extract the extension from the source URL, and
 * fall back to 'png' if there isn't one.
 */
function getSignedUrl(fileUrl: string): string | null {
  try {
    const uploadIdx = fileUrl.indexOf('/upload/');
    if (uploadIdx === -1) {
      console.error('getSignedUrl: not a Cloudinary upload URL:', fileUrl);
      return null;
    }

    // Everything after /upload/ — includes the version segment (v123/) and the
    // public_id, with the file extension at the end.
    const afterUpload = fileUrl.slice(uploadIdx + '/upload/'.length);
    const lastDot = afterUpload.lastIndexOf('.');
    const ext =
      lastDot !== -1
        ? afterUpload.slice(lastDot + 1).toLowerCase()
        : 'png';
    // public_id = path after /upload/, minus the extension — keeps the version
    const publicId =
      lastDot !== -1 ? afterUpload.slice(0, lastDot) : afterUpload;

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

/**
 * Shape of the productSnapshot JSON column.
 * Matches what's written to the DB in the checkout webhook below.
 */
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

    if (event.type !== 'checkout.session.completed') {
      res.json({ received: true });
      return;
    }

    const session = event.data.object as Stripe.Checkout.Session;

    // ---------- Idempotency FIRST: replay / retry short-circuit ----------
    const existing = await prisma.order.findUnique({
      where: { stripeSessionId: session.id },
      select: { id: true, orderNumber: true },
    });
    if (existing) {
      console.log(
        `Replay for session ${session.id} — order ${existing.orderNumber} already exists`,
      );
      res.json({ received: true, duplicate: true, orderId: existing.id });
      return;
    }

    const pendingId = session.metadata?.pendingCheckoutId;
    if (!pendingId) {
      console.error('Webhook missing pendingCheckoutId metadata', session.id);
      res.status(400).json({ error: 'Missing pending checkout reference' });
      return;
    }

    const pending = await prisma.pendingCheckout.findUnique({
      where: { id: pendingId },
      select: { payload: true },
    });
    if (!pending) {
      console.error(
        'PendingCheckout not found and no order exists — orphaned webhook',
        pendingId,
        session.id,
      );
      res.status(404).json({ error: 'Pending checkout not found' });
      return;
    }

    const payload = pending.payload as unknown as Payload;

    // ---------- Order number via Postgres sequence ----------
    const year = new Date().getFullYear();
    const seqResult = await prisma.$queryRaw<Array<{ nextval: bigint }>>`
      SELECT nextval('order_number_seq') AS nextval
    `;
    const seqRow = seqResult[0];
    if (!seqRow) {
      console.error('order_number_seq returned no rows', session.id);
      res.status(500).json({ error: 'Order number allocation failed' });
      return;
    }
    const orderNumber = `DUH-${year}-${String(seqRow.nextval).padStart(4, '0')}`;

    try {
      const order = await prisma.$transaction(async (tx) => {
        // ---------- Inventory decrement ----------
        for (const line of payload.lineSnapshots) {
          const result = await tx.productVariant.updateMany({
            where: {
              id: line.variantId,
              active: true,
              inventory: { gte: line.quantity },
            },
            data: { inventory: { decrement: line.quantity } },
          });
          if (result.count === 0) {
            throw new SoldOutError(line.variantId, line.quantity);
          }
        }

        // ---------- Fetch product images for the snapshot ----------
        // We need one image per productId in the order. Rather than N
        // queries, fetch all products at once and build a map.
        const productIds = [...new Set(payload.lineSnapshots.map((l) => l.productId))];
        const products = await tx.product.findMany({
          where: { id: { in: productIds } },
          select: { id: true, images: true },
        });
        const imageByProductId = new Map<string, string | null>(
          products.map((p) => [p.id, p.images[0] ?? null]),
        );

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
            stripePaymentId:
              typeof session.payment_intent === 'string'
                ? session.payment_intent
                : null,
            notes: payload.notes,
            items: {
              create: payload.lineSnapshots.map((line) => ({
                quantity: line.quantity,
                priceAtPurchase: line.unitPriceCents,
                variantId: line.variantId,
                productId: line.productId,
                // Phase Polish: snapshot preserves product info even if
                // the product/variant are hard-deleted later.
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

      console.log(`Order ${order.orderNumber} created (${order.id})`);

      await prisma.pendingCheckout.delete({ where: { id: pendingId } }).catch((err) => {
        console.error('Failed to delete pendingCheckout after order create:', err);
      });

      void sendConfirmation(order);

      res.json({ received: true, orderId: order.id });
    } catch (err) {
      if (err instanceof SoldOutError) {
        console.error(
          `Oversell blocked for session ${session.id}: variant ${err.variantId} needed ${err.quantity}`,
        );
        await alertOrderFailure({
          kind: 'SOLD_OUT',
          sessionId: session.id,
          email: payload.email,
          orderNumber,
          detail: `Variant ${err.variantId} could not fulfill qty ${err.quantity}. Customer paid — refund required.`,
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
          console.log(
            `Duplicate webhook for session ${session.id} — order ${dupe.orderNumber} already exists`,
          );
          res.json({ received: true, duplicate: true, orderId: dupe.id });
          return;
        }
      }

      console.error('Order creation failed:', err);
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
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code: string }).code === 'P2002'
  );
}

async function sendConfirmation(order: OrderWithJoinedItems): Promise<void> {
  const { items: _items, ...orderRest } = order;

  // For digital products, fetch each product's digitalFiles and attach them
  // directly to the email — no signed URLs, no download links.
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
          // Extract a readable filename from the URL (last path segment)
          const filename = fileUrl.split('/').pop() ?? 'download';
          attachments.push({
            path: fileUrl,
            filename,
          });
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
        // No digitalDownloads links anymore — files are attached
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