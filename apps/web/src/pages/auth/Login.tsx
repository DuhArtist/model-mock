import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useRequestMagicLink, useFanLogin } from '@/lib/queries/fan-auth';
import { Container } from '@/components/layout/Container';

const inputClass =
  'flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 md:text-sm';

export default function FanLogin() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<'magic' | 'password'>('magic');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const requestMagic = useRequestMagicLink();
  const login = useFanLogin();

  const onMagic = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await requestMagic.mutateAsync(email);
      toast.success('Check your email for the sign-in link.');
    } catch {
      toast.error('Could not send the link. Try again.');
    }
  };

  const onPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await login.mutateAsync({ email, password });
      toast.success('Welcome back.');
      navigate('/');
    } catch {
      toast.error('Invalid email or password.');
    }
  };

  return (
    <Container size="narrow" className="py-section">
      <h1 className="type-h1 mb-2">Sign in</h1>
      <p className="type-body-lg mb-8 text-muted-foreground">
        Sign in to your fan account.
      </p>

      <div className="mb-6 flex gap-2">
        <button
          type="button"
          onClick={() => setTab('magic')}
          className={`type-caption rounded border px-3 py-1 transition-colors ${
            tab === 'magic'
              ? 'border-foreground bg-foreground text-background'
              : 'border-border text-foreground hover:border-foreground/40'
          }`}
        >
          Magic link
        </button>
        <button
          type="button"
          onClick={() => setTab('password')}
          className={`type-caption rounded border px-3 py-1 transition-colors ${
            tab === 'password'
              ? 'border-foreground bg-foreground text-background'
              : 'border-border text-foreground hover:border-foreground/40'
          }`}
        >
          Password
        </button>
      </div>

      {tab === 'magic' ? (
        <form onSubmit={onMagic} className="space-y-4">
          <input
            type="email"
            placeholder="you@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className={inputClass}
          />
          <button
            type="submit"
            disabled={requestMagic.isPending}
            className="w-full rounded bg-foreground py-3 text-sm font-medium text-background disabled:opacity-50"
          >
            {requestMagic.isPending ? 'Sending…' : 'Send sign-in link'}
          </button>
        </form>
      ) : (
        <form onSubmit={onPassword} className="space-y-4">
          <input
            type="email"
            placeholder="you@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className={inputClass}
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className={inputClass}
          />
          <button
            type="submit"
            disabled={login.isPending}
            className="w-full rounded bg-foreground py-3 text-sm font-medium text-background disabled:opacity-50"
          >
            {login.isPending ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
      )}

      <p className="type-body mt-8 text-muted-foreground">
        New here?{' '}
        <Link to="/auth/register" className="underline hover:text-foreground">
          Create an account
        </Link>
        .
      </p>
    </Container>
  );
}