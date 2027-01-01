import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useFanAuthStore } from '@/stores/fan-auth.store';
import {
  useSubscriptionTiers,
  useMySubscription,
  useCreateSubscriptionCheckout,
  useClaimFreeSubscription,
} from '@/lib/queries/subscriptions';
import { Container } from '@/components/layout/Container';

export default function Subscribe() {
  const navigate = useNavigate();
  const token = useFanAuthStore((s) => s.token);
  const { data: tiers, isLoading } = useSubscriptionTiers();
  const { data: mySub } = useMySubscription();
  const checkout = useCreateSubscriptionCheckout();
  const claimFree = useClaimFreeSubscription();

  if (!token) {
    return (
      <Container size="narrow" className="py-section">
        <h1 className="type-h1 mb-2">Subscribe</h1>
        <p className="type-body text-muted-foreground">
          <Link to="/auth/login" className="underline hover:text-foreground">
            Sign in
          </Link>{' '}
          to subscribe.
        </p>
      </Container>
    );
  }

  return (
    <Container size="default" className="py-section">
      <h1 className="type-h1 mb-2">Subscribe</h1>
      <p className="type-body-lg mb-8 text-muted-foreground">
        Unlock paywalled content and direct messaging.
      </p>

      {mySub && mySub.status === 'ACTIVE' && (
        <div className="mb-8 rounded border border-border p-4">
          <p className="type-body">
            You're subscribed ({mySub.tier?.name ?? `${mySub.months} month`}) —
            renews {new Date(mySub.currentPeriodEnd).toLocaleDateString()}.
          </p>
          <Link to="/account" className="type-caption-accent">
            Manage in account →
          </Link>
        </div>
      )}

      {isLoading && <p className="type-body text-muted-foreground">Loading…</p>}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        {(tiers ?? []).map((t) => {
          const perMonth = t.priceCents / t.months;
          const isFree = t.priceCents === 0;
          return (
            <div key={t.id} className="rounded border border-border p-6">
              <h2 className="type-h3">{t.name}</h2>
              {isFree ? (
                <p className="type-h2 mt-2">Free</p>
              ) : (
                <>
                  <p className="type-h2 mt-2">
                    ${(t.priceCents / 100).toFixed(2)}
                  </p>
                  <p className="type-caption mt-1 text-muted-foreground">
                    ${(perMonth / 100).toFixed(2)}/month
                  </p>
                </>
              )}

              {isFree ? (
                <button
                  type="button"
                  disabled={claimFree.isPending}
                  onClick={() => {
                    claimFree.mutate(undefined, {
                      onSuccess: () => {
                        toast.success('Free access activated.');
                        navigate('/account');
                      },
                      onError: () => toast.error('Could not activate free tier.'),
                    });
                  }}
                  className="mt-6 w-full rounded bg-foreground py-3 text-sm font-medium text-background disabled:opacity-50"
                >
                  {claimFree.isPending ? 'Activating…' : 'Claim free access'}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={checkout.isPending}
                  onClick={() => {
                    checkout.mutate(t.id, {
                      onError: () => toast.error('Could not start checkout.'),
                    });
                  }}
                  className="mt-6 w-full rounded bg-foreground py-3 text-sm font-medium text-background disabled:opacity-50"
                >
                  {checkout.isPending ? 'Redirecting…' : 'Subscribe'}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </Container>
  );
}