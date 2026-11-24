import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { z } from 'zod';
import { useCartStore, selectItemCount } from '@/stores/cart.store';
import { useProducts } from '@/lib/queries/products';
import { useCreateCheckoutSession, useCheckoutConfig } from '@/lib/queries/checkout';

// Form shape: email + name + 5 address fields + optional notes.
// Reuses the CheckoutRequest's shippingAddress contract.
const formSchema = z.object({
  email: z.string().email('Invalid email'),
  customerName: z.string().min(1, 'Name is required'),
  line1: z.string().min(1, 'Address is required'),
  line2: z.string().optional(),
  city: z.string().min(1, 'City is required'),
  state: z.string().length(2, 'Use 2-letter state code (e.g. NY)').toUpperCase(),
  zip: z.string().min(5, 'ZIP is required').max(10),
  notes: z.string().optional(),
});
type FormValues = z.infer<typeof formSchema>;

export default function Checkout() {
  const navigate = useNavigate();
  const items = useCartStore((s) => s.items);
  const itemCount = useCartStore(selectItemCount);
  const { data: productsData, isLoading: productsLoading } = useProducts({ limit: 100 });
  const { mutate: createSession, isPending } = useCreateCheckoutSession();
  const { data: checkoutConfig } = useCheckoutConfig();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { state: '' },
  });

  // Compute cart lines by joining store IDs against products.
  const lines = (productsData?.products ?? []).flatMap((product) => {
    const item = items.find((i) => i.productId === product.id);
    if (!item) return [];
    const variant = product.variants.find((v) => v.id === item.variantId);
    if (!variant) return [];
    return [{
      variantId: item.variantId,
      quantity: item.quantity,
      product,
      variant,
      unitPriceCents: variant.price ?? product.basePrice,
    }];
  });

  const subtotalCents = lines.reduce(
    (sum, l) => sum + l.unitPriceCents * l.quantity,
    0,
  );
  const shippingCents = checkoutConfig
  ? subtotalCents >= checkoutConfig.freeShippingThresholdCents
    ? 0
    : checkoutConfig.flatShippingCents
  : 0;

  const totalCents = subtotalCents + shippingCents;

  // Redirect to shop if cart is empty (and products have loaded).
  useEffect(() => {
    if (!productsLoading && itemCount === 0) {
      // Don't auto-redirect per decision 2A; render the empty message below.
    }
  }, [productsLoading, itemCount]);

  const onSubmit = (values: FormValues) => {
    if (items.length === 0) {
      toast.error('Your cart is empty.');
      return;
    }
    // Guard: if any cart line failed to resolve against the product list, the
    // checkout route would 400 with "Variant X not found". Catch it here so the
    // user gets a clear message instead of a generic error toast.
    if (lines.length !== items.length) {
      toast.error('Some items in your cart are no longer available. Open your cart to remove them.');
      return;
    }
    createSession(
      {
        items,
        email: values.email,
        customerName: values.customerName,
        shippingAddress: {
          line1: values.line1,
          line2: values.line2?.trim() || null,
          city: values.city,
          state: values.state,
          zip: values.zip,
          country: 'US',
        },
        notes: values.notes?.trim() || null,
      },
      {
        onSuccess: (data) => {
          window.location.href = data.url;
        },
        onError: (err) => {
          toast.error(err.message || 'Could not start checkout. Please try again.');
        },
      },
    );
  };

  if (itemCount === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="text-2xl font-semibold">Your cart is empty</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Add something you love before checking out.
        </p>
        <Link
          to="/shop"
          className="mt-6 inline-block rounded bg-foreground px-4 py-2 text-sm font-medium text-background"
        >
          Browse the shop
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <h1 className="text-2xl font-semibold">Checkout</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        You'll be redirected to Stripe to complete payment.
      </p>

      <div className="mt-8 grid grid-cols-1 gap-10 md:grid-cols-5">
        <form onSubmit={handleSubmit(onSubmit)} className="md:col-span-3 space-y-4">
          <div>
            <label className="text-sm font-medium">Email</label>
            <input
              {...register('email')}
              type="email"
              autoComplete="email"
              className="mt-1 w-full rounded border border-border bg-background px-3 py-2 text-sm"
            />
            {errors.email && (
              <p className="mt-1 text-xs text-destructive">{errors.email.message}</p>
            )}
          </div>

          <div>
            <label className="text-sm font-medium">Full name</label>
            <input
              {...register('customerName')}
              autoComplete="name"
              className="mt-1 w-full rounded border border-border bg-background px-3 py-2 text-sm"
            />
            {errors.customerName && (
              <p className="mt-1 text-xs text-destructive">{errors.customerName.message}</p>
            )}
          </div>

          <fieldset className="space-y-3">
            <legend className="text-sm font-medium">Shipping address</legend>
            <input
              {...register('line1')}
              placeholder="Address line 1"
              autoComplete="address-line1"
              className="w-full rounded border border-border bg-background px-3 py-2 text-sm"
            />
            {errors.line1 && (
              <p className="text-xs text-destructive">{errors.line1.message}</p>
            )}
            <input
              {...register('line2')}
              placeholder="Address line 2 (optional)"
              autoComplete="address-line2"
              className="w-full rounded border border-border bg-background px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                {...register('city')}
                placeholder="City"
                autoComplete="address-level2"
                className="col-span-1 rounded border border-border bg-background px-3 py-2 text-sm"
              />
              <input
                {...register('state')}
                placeholder="State"
                maxLength={2}
                autoComplete="address-level1"
                className="rounded border border-border bg-background px-3 py-2 text-sm uppercase"
              />
              <input
                {...register('zip')}
                placeholder="ZIP"
                autoComplete="postal-code"
                className="rounded border border-border bg-background px-3 py-2 text-sm"
              />
            </div>
            {(errors.city || errors.state || errors.zip) && (
              <p className="text-xs text-destructive">
                {errors.city?.message ?? errors.state?.message ?? errors.zip?.message}
              </p>
            )}
          </fieldset>

          <div>
            <label className="text-sm font-medium">Order notes (optional)</label>
            <textarea
              {...register('notes')}
              rows={3}
              className="mt-1 w-full rounded border border-border bg-background px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={isPending || !checkoutConfig}
            className="w-full rounded bg-foreground py-3 text-sm font-medium text-background disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isPending ? 'Redirecting…' : checkoutConfig ? `Pay $${(totalCents / 100).toFixed(2)}` : 'Loading…'}
          </button>

          <p className="text-center text-xs text-muted-foreground">
            Payments processed securely by Stripe.
          </p>
        </form>

        <aside className="md:col-span-2">
          <div className="rounded border border-border p-4">
            <h2 className="text-sm font-medium">Order summary</h2>
            <ul className="mt-3 space-y-3">
              {lines.map((line) => (
                <li key={line.variantId} className="flex gap-2">
                  <div className="h-12 w-12 flex-shrink-0 overflow-hidden rounded bg-muted">
                    {line.product.images[0] && (
                      <img
                        src={line.product.images[0]}
                        alt={line.product.name}
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>
                  <div className="flex flex-1 justify-between text-sm">
                    <div>
                      <p>{line.product.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {[line.variant.size, line.variant.color].filter(Boolean).join(' · ') || 'One size'} × {line.quantity}
                      </p>
                    </div>
                    <span>${((line.unitPriceCents * line.quantity) / 100).toFixed(2)}</span>
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-4 space-y-1 border-t border-border pt-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span>${(subtotalCents / 100).toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  Shipping{shippingCents === 0 && ' (free)'}
                </span>
                <span>${(shippingCents / 100).toFixed(2)}</span>
              </div>
              <div className="flex justify-between border-t border-border pt-2 font-medium">
                <span>Total</span>
                <span>${(totalCents / 100).toFixed(2)}</span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}