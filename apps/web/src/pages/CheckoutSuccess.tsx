import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useCartStore } from '@/stores/cart.store';
import { track } from '@/lib/analytics';

export default function CheckoutSuccess() {
  const [params] = useSearchParams();
  const sessionId = params.get('session_id');
  const clearCart = useCartStore((s) => s.clearCart);
  const [cleared, setCleared] = useState(false);

  // Decision 3B: clear cart only when session_id is present.
  useEffect(() => {
    if (sessionId && !cleared) {
      clearCart();
      setCleared(true);
    }
  }, [sessionId, cleared, clearCart]);

  useEffect(() => {
  track('checkout_success');
}, []);

  if (!sessionId) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="text-2xl font-semibold">Order status unavailable</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          We couldn't find your order session. Check your email for confirmation.
        </p>
        <Link to="/shop" className="mt-6 inline-block text-sm underline">
          Continue shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 text-center">
      <h1 className="text-2xl font-semibold">Thank you!</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Your payment was successful. A confirmation email with your order details is on its way.
      </p>
      <p className="mt-4 text-xs text-muted-foreground">
        Reference: <span className="font-mono">{sessionId.slice(-12)}</span>
      </p>
      <div className="mt-8 flex justify-center gap-3">
        <Link
          to="/shop"
          className="rounded bg-foreground px-4 py-2 text-sm font-medium text-background"
        >
          Keep shopping
        </Link>
        <Link
          to="/"
          className="rounded border border-border px-4 py-2 text-sm"
        >
          Back home
        </Link>
      </div>
    </div>
  );
}