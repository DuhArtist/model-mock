import type { Order, OrderItem } from '@duhartist/shared';
import { resend, FROM_EMAIL, REPLY_TO_EMAIL } from './resend.js';

interface OrderWithDetails {
  order: Order;
  items: Array<{
    quantity: number;
    priceAtPurchase: number;
    productName: string;
    variantLabel: string;
  }>;
  shippingAddress: {
    line1: string;
    line2?: string | null;
    city: string;
    state: string;
    zip: string;
    country: string;
  };
}

function formatMoney(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

function renderHtml(details: OrderWithDetails): string {
  const { order, items, shippingAddress } = details;
  const rows = items
    .map(
      (item) => `
      <tr>
        <td style="padding: 8px 0; border-bottom: 1px solid #e5e5e5;">
          ${item.productName}
          <span style="color: #888; font-size: 13px;">(${item.variantLabel})</span>
        </td>
        <td style="padding: 8px 0; border-bottom: 1px solid #e5e5e5; text-align: center;">
          ${item.quantity}
        </td>
        <td style="padding: 8px 0; border-bottom: 1px solid #e5e5e5; text-align: right;">
          ${formatMoney(item.priceAtPurchase * item.quantity)}
        </td>
      </tr>`,
    )
    .join('');

  const addressLines = [
    shippingAddress.line1,
    shippingAddress.line2,
    `${shippingAddress.city}, ${shippingAddress.state} ${shippingAddress.zip}`,
    shippingAddress.country,
  ].filter(Boolean).join('<br>');

  return `<!DOCTYPE html>
<html>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif; color: #111; max-width: 600px; margin: 0 auto; padding: 24px;">
  <h1 style="font-size: 22px; font-weight: 600; margin: 0 0 8px;">Thanks for your order, ${order.customerName}.</h1>
  <p style="color: #555; margin: 0 0 24px;">
    Order <strong>${order.orderNumber}</strong> is confirmed. We'll email you again when it ships.
  </p>

  <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
    <thead>
      <tr style="text-align: left; border-bottom: 2px solid #111;">
        <th style="padding: 8px 0;">Item</th>
        <th style="padding: 8px 0; text-align: center;">Qty</th>
        <th style="padding: 8px 0; text-align: right;">Price</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>

  <table style="width: 100%; margin-top: 16px; font-size: 14px;">
    <tr>
      <td style="color: #555;">Subtotal</td>
      <td style="text-align: right;">${formatMoney(order.subtotalCents)}</td>
    </tr>
    <tr>
      <td style="color: #555;">Shipping</td>
      <td style="text-align: right;">${order.shippingCents === 0 ? 'Free' : formatMoney(order.shippingCents)}</td>
    </tr>
    <tr style="font-weight: 600; border-top: 1px solid #e5e5e5;">
      <td style="padding-top: 8px;">Total</td>
      <td style="text-align: right; padding-top: 8px;">${formatMoney(order.totalCents)}</td>
    </tr>
  </table>

  <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #e5e5e5; font-size: 13px; color: #555;">
    <strong style="color: #111;">Shipping to</strong><br>
    ${order.customerName}<br>
    ${addressLines}
  </div>

  <p style="margin-top: 32px; font-size: 12px; color: #888;">
    Questions? Reply to this email.
  </p>
</body>
</html>`;
}

export async function sendOrderConfirmation(details: OrderWithDetails): Promise<void> {
  const { order, items } = details;

  const subject = `Order ${order.orderNumber} confirmed`;
  const html = renderHtml(details);

  const { error } = await resend.emails.send({
    from: FROM_EMAIL,
    to: order.email,
    replyTo: REPLY_TO_EMAIL,
    subject,
    html,
  });

  if (error) {
    // Log but never throw — the order already committed in the webhook transaction.
    console.error(`Order confirmation email failed for ${order.orderNumber}:`, error);
    return;
  }

  console.log(`Order confirmation sent to ${order.email} (${order.orderNumber})`);
}