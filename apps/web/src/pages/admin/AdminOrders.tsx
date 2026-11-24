import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  orderStatusSchema,
  type OrderStatus,
} from '@duhartist/shared';
import { useOrders } from '@/lib/queries/orders';

export default function AdminOrders() {
  const [status, setStatus] = useState<OrderStatus | undefined>();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading, error } = useOrders({ status, search: search || undefined, page, limit: 20 });

  return (
    <div className="p-6">
      <h1 className="type-h1 mb-6">Orders</h1>

      <div className="mb-4 flex flex-wrap gap-2">
        <button
          onClick={() => { setStatus(undefined); setPage(1); }}
          className={`rounded-full border px-3 py-1 type-caption ${
            status === undefined
              ? 'border-primary bg-primary text-primary-foreground'
              : 'border-border hover:bg-muted'
          }`}
        >
          All
        </button>
        {orderStatusSchema.options.map((s) => (
          <button
            key={s}
            onClick={() => { setStatus(s); setPage(1); }}
            className={`rounded-full border px-3 py-1 type-caption ${
              status === s
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border hover:bg-muted'
            }`}
          >
            {s.charAt(0) + s.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      <div className="mb-4">
        <input
          type="search"
          placeholder="Search order #, email, or customer name"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          className="w-full max-w-md rounded-md border border-border bg-background px-3 py-2 type-body"
        />
      </div>

      {isLoading && <p className="type-body text-muted-foreground">Loading…</p>}

      {error && (
        <p className="type-body text-destructive">
          Error: {error instanceof Error ? error.message : 'Unknown error'}
        </p>
      )}

      {data && data.orders.length === 0 && (
        <div className="rounded-lg border border-dashed border-border p-12 text-center">
          <p className="type-body text-muted-foreground">No orders match.</p>
        </div>
      )}

      {data && data.orders.length > 0 && (
        <div className="overflow-hidden rounded-lg border border-border">
          <table className="w-full text-left">
            <thead className="bg-muted">
              <tr>
                <th className="px-4 py-2 type-caption text-muted-foreground">Order</th>
                <th className="px-4 py-2 type-caption text-muted-foreground">Customer</th>
                <th className="px-4 py-2 type-caption text-muted-foreground">Date</th>
                <th className="px-4 py-2 type-caption text-muted-foreground">Status</th>
                <th className="px-4 py-2 type-caption text-muted-foreground text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {data.orders.map((o) => (
                <tr key={o.id} className="border-t border-border hover:bg-muted/50">
                  <td className="px-4 py-2">
                    <Link to={`/admin/orders/${o.id}`} className="type-body font-medium hover:underline">
                      {o.orderNumber}
                    </Link>
                  </td>
                  <td className="px-4 py-2">
                    <div className="type-body">{o.customerName}</div>
                    <div className="type-caption text-muted-foreground">{o.email}</div>
                  </td>
                  <td className="px-4 py-2 type-body text-muted-foreground">
                    {o.createdAt.slice(0, 10)}
                  </td>
                  <td className="px-4 py-2">
                    <StatusBadge status={o.status} />
                  </td>
                  <td className="px-4 py-2 type-body text-right font-medium">
                    ${(o.totalCents / 100).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data && data.total > data.limit && (
        <div className="mt-4 flex items-center justify-between type-body text-muted-foreground">
          <span>
            Page {data.page} of {Math.ceil(data.total / data.limit)}
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => setPage(Math.max(1, page - 1))}
              disabled={page === 1}
              className="rounded border border-border px-3 py-1 disabled:opacity-50"
            >
              Previous
            </button>
            <button
              onClick={() => setPage(page + 1)}
              disabled={page * data.limit >= data.total}
              className="rounded border border-border px-3 py-1 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: OrderStatus }) {
  const colors: Record<OrderStatus, string> = {
    PENDING: 'bg-muted text-muted-foreground',
    PAID: 'bg-blue-100 text-blue-800',
    FULFILLED: 'bg-green-100 text-green-800',
    CANCELLED: 'bg-red-100 text-red-800',
    REFUNDED: 'bg-purple-100 text-purple-800',
  };
  return (
    <span className={`rounded-full px-2 py-0.5 type-caption font-medium ${colors[status]}`}>
      {status}
    </span>
  );
}