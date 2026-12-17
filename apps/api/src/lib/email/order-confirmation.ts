import { resend, FROM_EMAIL, REPLY_TO_EMAIL } from './resend.js';
import { renderOrderConfirmationHtml } from './templates/order-confirmation.js';

export type SendableOrderItem = {
  quantity: number;
  priceAtPurchase: number;
  productName: string;
  variantLabel: string;
  /** @deprecated — files are now attached directly. */
  digitalDownloads?: string[];
};

export type SendableOrder = {
  order: {
    orderNumber: string;
    email: string;
    customerName: string;
    subtotalCents: number;
    shippingCents: number;
    taxCents: number;
    totalCents: number;
    shippingAddress: {
      line1: string;
      line2?: string | null;
      city: string;
      state: string;
      zip: string;
      country: string;
    };
    createdAt: string;
    updatedAt: string;
    [key: string]: unknown;
  };
  items: SendableOrderItem[];
  shippingAddress: {
    line1: string;
    line2?: string | null;
    city: string;
    state: string;
    zip: string;
    country: string;
  };
  attachments?: Array<{ path: string; filename: string }>;
};

export async function sendOrderConfirmation(details: SendableOrder): Promise<void> {
  const { order, attachments } = details;

  const subject = `Order ${order.orderNumber} confirmed`;
  const html = renderOrderConfirmationHtml(details);

  const { error } = await resend.emails.send({
    from: FROM_EMAIL,
    to: order.email,
    replyTo: REPLY_TO_EMAIL,
    subject,
    html,
    ...(attachments && attachments.length > 0 ? { attachments } : {}),
  });

  if (error) {
    console.error(`Order confirmation email failed for ${order.orderNumber}:`, error);
    return;
  }

  console.log(
    `Order confirmation sent to ${order.email} (${order.orderNumber})` +
      (attachments && attachments.length > 0
        ? ` — ${attachments.length} attachment(s)`
        : ''),
  );
}