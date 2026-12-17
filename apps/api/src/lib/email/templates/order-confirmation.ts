import type { SendableOrder } from '../order-confirmation.js';

function formatMoney(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

export function renderOrderConfirmationHtml(details: SendableOrder): string {
  const { order, items, shippingAddress, attachments } = details;

  const hasAttachments = (attachments?.length ?? 0) > 0;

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
  ]
    .filter(Boolean)
    .join('<br>');

  const attachmentsNotice = hasAttachments
    ? `
  <div style="margin-top: 24px; padding: 12px; border: 1px solid #e5e5e5; border-radius: 4px; font-size: 13px; color: #555;">
    <strong style="color: #111;">Your digital files are attached to this email.</strong><br>
    ${attachments!.map((a) => a.filename).join(' · ')}
  </div>`
    : '';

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

  ${attachmentsNotice}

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