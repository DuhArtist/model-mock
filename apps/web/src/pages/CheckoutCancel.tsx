import { Link } from 'react-router-dom';

export default function CheckoutCancel() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 text-center">
      <h1 className="text-2xl font-semibold">Checkout cancelled</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        No charge was made. Your cart is still saved — you can pick up where you left off.
      </p>
      <div className="mt-8 flex justify-center gap-3">
        <Link
          to="/checkout"
          className="rounded bg-foreground px-4 py-2 text-sm font-medium text-background"
        >
          Try again
        </Link>
        <Link
          to="/shop"
          className="rounded border border-border px-4 py-2 text-sm"
        >
          Keep shopping
        </Link>
      </div>
    </div>
  );
}