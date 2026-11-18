// apps/api/src/lib/alerts.ts
// Admin alerting for webhook/order failures. Console-only stub until Block 3.12
// wires it to Resend (per CONVENTIONS: Resend is the email provider).

export type OrderFailureKind = 'SOLD_OUT' | 'UNKNOWN';

export interface OrderFailureAlert {
  kind: OrderFailureKind;
  sessionId: string;
  email: string;
  orderNumber: string;
  detail: string;
}

export async function alertOrderFailure(alert: OrderFailureAlert): Promise<void> {
  const subject = `[DuhArtist] Order failure (${alert.kind}) — ${alert.orderNumber}`;
  const body = [
    `Kind:        ${alert.kind}`,
    `Order:       ${alert.orderNumber}`,
    `Session:     ${alert.sessionId}`,
    `Customer:    ${alert.email}`,
    `Detail:      ${alert.detail}`,
  ].join('\n');

  console.error(`\n${subject}\n${body}\n`);

  // Block 3.12: replace with Resend send to ADMIN_EMAIL.
  // Failures here must NOT throw — the webhook already logged and is about to 200/500.
}