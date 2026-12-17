import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  nextOrderStatuses,
  type OrderStatus,
} from '@duhartist/shared';
import { useOrder, useUpdateOrder, useDeleteOrder } from '@/lib/queries/orders';

export default function AdminOrderDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data, isLoading, error } = useOrder(id);
  const update = useUpdateOrder(id ?? '');
  const del = useDeleteOrder();
  const [notesDraft, setNotesDraft] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  if (isLoading) {
    return <div className="p-6 type-body text-muted-foreground">Loading…</div>;
  }
  if (error || !data) {
    return (
      <div className="p-6">
        <p className="type-body text-destructive">Order not found.</p>
        <Link to="/admin/orders" className="mt-4 inline-block type-body underline">
          Back to orders
        </Link>
      </div>
    );
  }

  const order = data.order;
  const allowedTransitions = [...nextOrderStatuses(order.status)];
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

  const handleDelete = async () => {
    try {
      await del.mutateAsync(order.id);
      toast.success(`Order ${order.orderNumber} deleted`);
      navigate('/admin/orders');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed');
      setConfirmingDelete(false);
    }
  };

  return (
    <div className="p-6">
      <Link to="/admin/orders" className="type-body text-muted-foreground hover:text-foreground">
        ← Orders
      </Link>

      <div className="mt-4 mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="type-h1">{order.orderNumber}</h1>
          <p className="type-body text-muted-foreground">
            Placed {order.createdAt.slice(0, 10)}
          </p>
        </div>
        <div className="flex items-start gap-4">
          <div className="text-right">
            <div className="type-caption text-muted-foreground">Status</div>
            <div className="type-body font-medium">{order.status}</div>
          </div>
          <button
            type="button"
            onClick={() => setConfirmingDelete(true)}
            className="rounded border border-destructive/40 px-3 py-1 type-caption text-destructive hover:bg-destructive/10"
          >
            Delete
          </button>
        </div>
      </div>

      {allowedTransitions.length > 0 && (
        <div className="mb-6 rounded-lg border border-border bg-background p-4">
          <h2 className="type-caption mb-2 text-muted-foreground">Update status</h2>
          <div className="flex flex-wrap gap-2">
            {allowedTransitions.map((next) => (
              <button
                key={next}
                onClick={() => handleStatusChange(next)}
                disabled={update.isPending}
                className="rounded border border-border px-3 py-1 type-body hover:bg-muted disabled:opacity-50"
              >
                Mark {next}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="md:col-span-2 space-y-6">
          <section className="rounded-lg border border-border bg-background">
            <h2 className="border-b border-border px-4 py-2 type-caption text-muted-foreground">Items</h2>
            <table className="w-full text-left">
              <thead className="bg-muted/50">
                <tr>
                  <th className="px-4 py-2 type-caption text-muted-foreground">Product</th>
                  <th className="px-4 py-2 type-caption text-muted-foreground">Variant</th>
                  <th className="px-4 py-2 type-caption text-muted-foreground text-center">Qty</th>
                  <th className="px-4 py-2 type-caption text-muted-foreground text-right">Price</th>
                  <th className="px-4 py-2 type-caption text-muted-foreground text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item) => {
                  // After Phase Polish, product/variant can be null when they've
                  // been hard-deleted. Fall back to the snapshot on the order item.
                  const displayName = item.product?.name ?? item.productSnapshot.name;
                  const displayImage =
                    item.product?.images[0] ?? item.productSnapshot.image ?? null;
                  const variantLabel = item.variant
                    ? [item.variant.size, item.variant.color]
                        .filter(Boolean)
                        .join(' · ') || 'One size'
                    : item.productSnapshot.variantLabel ?? 'One size';

                  return (
                    <tr key={item.id} className="border-t border-border">
                      <td className="px-4 py-2">
                        <div className="flex items-center gap-2">
                          {displayImage && (
                            <img
                              src={displayImage}
                              alt={displayName}
                              className="h-10 w-10 rounded object-cover"
                            />
                          )}
                          <span className="type-body font-medium">{displayName}</span>
                        </div>
                      </td>
                      <td className="px-4 py-2 type-body text-muted-foreground">
                        {variantLabel}
                      </td>
                      <td className="px-4 py-2 type-body text-center">{item.quantity}</td>
                      <td className="px-4 py-2 type-body text-right">
                        ${(item.priceAtPurchase / 100).toFixed(2)}
                      </td>
                      <td className="px-4 py-2 type-body text-right font-medium">
                        ${((item.priceAtPurchase * item.quantity) / 100).toFixed(2)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <div className="border-t border-border px-4 py-3 type-body">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span>${(order.subtotalCents / 100).toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Shipping</span>
                <span>
                  {order.shippingCents === 0
                    ? 'Free'
                    : `$${(order.shippingCents / 100).toFixed(2)}`}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Tax</span>
                <span>${(order.taxCents / 100).toFixed(2)}</span>
              </div>
              <div className="flex justify-between border-t border-border pt-2 font-medium">
                <span>Total</span>
                <span>${(order.totalCents / 100).toFixed(2)}</span>
              </div>
            </div>
          </section>

          <section className="rounded-lg border border-border bg-background p-4">
            <h2 className="type-caption mb-2 text-muted-foreground">Notes</h2>
            <textarea
              value={notesValue}
              onChange={(e) => setNotesDraft(e.target.value)}
              rows={3}
              placeholder="Internal notes…"
              className="w-full rounded border border-border bg-background px-3 py-2 type-body"
            />
            <div className="mt-2 flex justify-end">
              <button
                onClick={handleSaveNotes}
                disabled={update.isPending || notesDraft === null}
                className="rounded-md border border-border px-3 py-1 type-body hover:bg-muted disabled:opacity-50"
              >
                Save notes
              </button>
            </div>
          </section>
        </div>

        <aside className="space-y-4">
          <section className="rounded-lg border border-border bg-background p-4">
            <h2 className="type-caption mb-2 text-muted-foreground">Customer</h2>
            <p className="type-body font-medium">{order.customerName}</p>
            <p className="type-body text-muted-foreground">{order.email}</p>
          </section>

          <section className="rounded-lg border border-border bg-background p-4">
            <h2 className="type-caption mb-2 text-muted-foreground">Ship to</h2>
            <address className="type-body not-italic">
              {order.shippingAddress.line1}
              <br />
              {order.shippingAddress.line2 && (
                <>
                  {order.shippingAddress.line2}
                  <br />
                </>
              )}
              {order.shippingAddress.city}, {order.shippingAddress.state}{' '}
              {order.shippingAddress.zip}
              <br />
              {order.shippingAddress.country}
            </address>
          </section>

          {(order.stripeSessionId || order.stripePaymentId) && (
            <section className="rounded-lg border border-border bg-background p-4">
              <h2 className="type-caption mb-2 text-muted-foreground">Stripe</h2>
              {order.stripeSessionId && (
                <p className="mb-1 break-all type-caption text-muted-foreground">
                  <span className="font-mono">{order.stripeSessionId}</span>
                </p>
              )}
              {order.stripePaymentId && (
                <p className="break-all type-caption text-muted-foreground">
                  <span className="font-mono">{order.stripePaymentId}</span>
                </p>
              )}
            </section>
          )}
        </aside>
      </div>

      {/* Confirm delete modal */}
      {confirmingDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setConfirmingDelete(false)}
        >
          <div
            className="w-full max-w-md rounded-lg border border-border bg-background p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="type-h3 mb-2">Delete order?</h2>
            <p className="type-body mb-6 text-muted-foreground">
              Order <span className="font-medium">{order.orderNumber}</span> (
              {order.customerName}) will be permanently deleted, along with its
              items. This cannot be undone.
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setConfirmingDelete(false)}
                disabled={del.isPending}
                className="rounded-md border border-border px-4 py-2 type-body hover:bg-muted disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={del.isPending}
                className="rounded-md bg-destructive px-4 py-2 type-body font-medium text-destructive-foreground hover:bg-destructive/90 disabled:opacity-50"
              >
                {del.isPending ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}