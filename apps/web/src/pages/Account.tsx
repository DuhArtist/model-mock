import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Container } from '@/components/layout/Container';
import { useFanMe } from '@/lib/queries/fan-auth';
import { fanApi } from '@/lib/fan-api';
import { useFanAuthStore } from '@/stores/fan-auth.store';
import { useMySubscription, useCancelSubscription } from '@/lib/queries/subscriptions';

const inputClass =
  'flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 md:text-sm';

export default function Account() {
  const navigate = useNavigate();
  const token = useFanAuthStore((s) => s.token);
  const fan = useFanAuthStore((s) => s.fan);
  const { data: mySub } = useMySubscription();
  const cancel = useCancelSubscription();
  const clearFanAuth = useFanAuthStore((s) => s.clearFanAuth);
  const { data: me } = useFanMe();
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  

  if (!token) {
    return (
      <Container size="narrow" className="py-section">
        <h1 className="type-h1 mb-2">Account</h1>
        <p className="type-body text-muted-foreground">
          You're not signed in.{' '}
          <Link to="/auth/login" className="underline hover:text-foreground">
            Sign in
          </Link>
          .
        </p>
      </Container>
    );
  }

  const onSetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await fanApi.post('/fan-auth/set-password', { password });
      toast.success('Password saved.');
      setPassword('');
    } catch {
      toast.error('Could not save password.');
    } finally {
      setSaving(false);
    }
  };

  const onLogout = () => {
    clearFanAuth();
    navigate('/');
  };

  return (
    <Container size="narrow" className="py-section">
      <h1 className="type-h1 mb-2">Account</h1>
      <p className="type-body-lg mb-8 text-muted-foreground">
        {me?.email ?? fan?.email}
      </p>

      <section className="mb-10">
        <h2 className="type-h3 mb-3">Password</h2>
        <p className="type-body mb-4 text-muted-foreground">
          Set a password so you can sign in even if you lose access to your email.
        </p>
        <form onSubmit={onSetPassword} className="space-y-3">
          <input
            type="password"
            placeholder="New password (min 8 chars)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
            className={inputClass}
          />
          <button
            type="submit"
            disabled={saving}
            className="rounded bg-foreground px-4 py-2 text-sm font-medium text-background disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Save password'}
          </button>
        </form>
      </section>

      <section className="mb-10">
  <h2 className="type-h3 mb-3">Subscription</h2>
  {mySub && mySub.status === 'ACTIVE' ? (
    <div className="space-y-3">
      <p className="type-body">
        {mySub.tier?.name ?? `${mySub.months} month`} — $
        {(mySub.priceCents / 100).toFixed(2)}
      </p>
      <p className="type-caption text-muted-foreground">
        Renews {new Date(mySub.currentPeriodEnd).toLocaleDateString()}
      </p>
      <button
        type="button"
        disabled={cancel.isPending}
        onClick={() => {
          cancel.mutate(undefined, {
            onSuccess: () => toast.success('Subscription will cancel at period end.'),
            onError: () => toast.error('Could not cancel.'),
          });
        }}
        className="rounded border border-border px-4 py-2 text-sm"
      >
        {cancel.isPending ? 'Cancelling…' : 'Cancel subscription'}
      </button>
    </div>
  ) : (
    <p className="type-body text-muted-foreground">
      No active subscription.{' '}
      <Link to="/subscribe" className="underline hover:text-foreground">
        Subscribe
      </Link>
      .
    </p>
  )}
</section>

      <button
        type="button"
        onClick={onLogout}
        className="rounded border border-border px-4 py-2 text-sm"
      >
        Sign out
      </button>
    </Container>
  );
}