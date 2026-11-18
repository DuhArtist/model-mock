import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  nextOrderStatuses,
  type OrderStatus,
} from '@duhartist/shared';
import { useOrder, useUpdateOrder } from '@/lib/queries/orders';

export default function AdminOrderDetail() {
  const { id } = useParams<{ id: string }>();
  const { data, isLoading, error } = useOrder(id);
  const update = useUpdateOrder(id ?? '');
  const [notesDraft, setNotesDraft] = useState<string | null>(null);

  if (isLoading) {
    return <div className="p-6 text-sm text-muted-foreground">Loading…</div>;
  }
  if (error || !data) {
    return (
      <div className="p-6">
        <p className="text-sm text-destructive">Order not found.</p>
        <Link to="/admin/orders" className="mt-4 inline-block text-sm underline">
          Back to orders
        </Link>
      </div>
    );
  }

  const order = data.order;
  const allowedTransitions = nextOrderStatuses(order.status);
  const notesValue = notesDraft ?? order.notes ?? '';

  const handleStatusChange = (next: OrderStatus) => {
    update.mutate(
      { status: next },
      {
        onSuccess: () => toast.success(`Order marked ${next}`),
        onError: (err) => toast.error(err.message),
      },
    );
  };

  const handleSaveNotes = () => {
    update.mutate(
      { notes: notesValue || null },
      {
        onSuccess: () => {
          toast.success('Notes saved');
          setNotesDraft(null);
        },
        onError: (err) => toast.error(err.message),
      },
    );
  };

  return (
    <div className="p-6">
      <Link to="/admin/orders" className="text-sm text-muted-foreground hover:text-foreground">
        ← Orders
      </Link>

      <div className="mt-4 mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold">{order.orderNumber}</h1>
          <p className="text-sm text-muted-foreground">
            Placed {order.createdAt.slice(0, 10)}
          </p>
        </div>
        <div className="text-right">
          <div className="text-sm text-muted-foreground">Status</div>
          <div className="text-lg font-medium">{order.status}</div>
        </div>
      </div>

      {allowedTransitions.length > 0 && (
        <div className="mb-6 rounded-lg border bg-background p-4">
          <h2 className="mb-2 text-sm font-medium">Update status</h2>
          <div className="flex flex-wrap gap-2">
            {allowedTransitions.map((next) => (
              <button
                key={next}
                onClick={() => handleStatusChange(next)}
                disabled={update.isPending}
                className="rounded border px-3 py-1 text-sm hover:bg-muted disabled:opacity-50"
              >
                Mark {next}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="md:col-span-2 space-y-6">
          <section className="rounded-lg border bg-background">
            <h2 className="border-b px-4 py-2 text-sm font-medium">Items</h2>
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="px-4 py-2 font-medium">Product</th>
                  <th className="px-4 py-2 font-medium">Variant</th>
                  <th className="px-4 py-2 font-medium text-center">Qty</th>
                  <th className="px-4 py-2 font-medium text-right">Price</th>
                  <th className="px-4 py-2 font-medium text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item) => (
                  <tr key={item.id} className="border-t">
                    <td className="px-4 py-2">
                      <div className="flex items-center gap-2">
                        {item.product.images[0] && (
                          <img
                            src={item.product.images[0]}
                            alt={item.product.name}
                            className="h-10 w-10 rounded object-cover"
                          />
                        )}
                        <span className="font-medium">{item.product.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-2 text-muted-foreground">
                      {[item.variant.size, item.variant.color].filter(Boolean).join(' · ') || 'One size'}
                    </td>
                    <td className="px-4 py-2 text-center">{item.quantity}</td>
                    <td className="px-4 py-2 text-right">
                      ${(item.priceAtPurchase / 100).toFixed(2)}
                    </td>
                    <td className="px-4 py-2 text-right font-medium">
                      ${((item.priceAtPurchase * item.quantity) / 100).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="border-t px-4 py-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span>${(order.subtotalCents / 100).toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Shipping</span>
                <span>
                  {order.shippingCents === 0 ? 'Free' : `$${(order.shippingCents / 100).toFixed(2)}`}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Tax</span>
                <span>${(order.taxCents / 100).toFixed(2)}</span>
              </div>
              <div className="flex justify-between border-t pt-2 font-medium">
                <span>Total</span>
                <span>${(order.totalCents / 100).toFixed(2)}</span>
              </div>
            </div>
          </section>

          <section className="rounded-lg border bg-background p-4">
            <h2 className="mb-2 text-sm font-medium">Notes</h2>
            <textarea
              value={notesValue}
              onChange={(e) => setNotesDraft(e.target.value)}
              rows={3}
              placeholder="Internal notes…"
              className="w-full rounded border border-input bg-background px-3 py-2 text-sm"
            />
            <div className="mt-2 flex justify-end">
              <button
                onClick={handleSaveNotes}
                disabled={update.isPending || notesDraft === null}
                className="rounded-md border px-3 py-1 text-sm hover:bg-muted disabled:opacity-50"
              >
                Save notes
              </button>
            </div>
          </section>
        </div>

        <aside className="space-y-4">
          <section className="rounded-lg border bg-background p-4">
            <h2 className="mb-2 text-sm font-medium">Customer</h2>
            <p className="text-sm font-medium">{order.customerName}</p>
            <p className="text-sm text-muted-foreground">{order.email}</p>
          </section>

          <section className="rounded-lg border bg-background p-4">
            <h2 className="mb-2 text-sm font-medium">Ship to</h2>
            <address className="text-sm not-italic">
              {order.shippingAddress.line1}<br />
              {order.shippingAddress.line2 && (
                <>
                  {order.shippingAddress.line2}<br />
                </>
              )}
              {order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.zip}<br />
              {order.shippingAddress.country}
            </address>
          </section>

          {(order.stripeSessionId || order.stripePaymentId) && (
            <section className="rounded-lg border bg-background p-4 text-xs">
              <h2 className="mb-2 text-sm font-medium">Stripe</h2>
              {order.stripeSessionId && (
                <p className="mb-1 break-all text-muted-foreground">
                  <span className="font-mono">{order.stripeSessionId}</span>
                </p>
              )}
              {order.stripePaymentId && (
                <p className="break-all text-muted-foreground">
                  <span className="font-mono">{order.stripePaymentId}</span>
                </p>
              )}
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}