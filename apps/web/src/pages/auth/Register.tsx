import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useFanRegister } from '@/lib/queries/fan-auth';
import { Container } from '@/components/layout/Container';

const inputClass =
  'flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 md:text-sm';

export default function FanRegister() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const register = useFanRegister();

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await register.mutateAsync({ email, password, name: name || undefined });
      toast.success('Account created.');
      navigate('/');
    } catch (err) {
      const msg =
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error ??
        'Could not create account.';
      toast.error(msg);
    }
  };

  return (
    <Container size="narrow" className="py-section">
      <h1 className="type-h1 mb-2">Create account</h1>
      <p className="type-body-lg mb-8 text-muted-foreground">
        Create a fan account to subscribe and message.
      </p>
      <form onSubmit={onSubmit} className="space-y-4">
        <input
          type="text"
          placeholder="Name (optional)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={inputClass}
        />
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
          placeholder="Password (min 8 chars)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={8}
          className={inputClass}
        />
        <button
          type="submit"
          disabled={register.isPending}
          className="w-full rounded bg-foreground py-3 text-sm font-medium text-background disabled:opacity-50"
        >
          {register.isPending ? 'Creating…' : 'Create account'}
        </button>
      </form>
      <p className="type-body mt-8 text-muted-foreground">
        Already have an account?{' '}
        <Link to="/auth/login" className="underline hover:text-foreground">
          Sign in
        </Link>
        .
      </p>
    </Container>
  );
}