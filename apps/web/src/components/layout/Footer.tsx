import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Container } from './Container';

export function Footer() {
  const [email, setEmail] = useState('');

  const onSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    toast.success('Thanks — newsletter signup lands in Phase 5.');
    setEmail('');
  };

  return (
    <footer className="border-t border-border bg-background lg:pl-(--sidebar-width)">
      <Container size="default">
        <div className="flex flex-col gap-6 py-8 lg:flex-row lg:items-center lg:justify-between">
          <form onSubmit={onSubscribe} className="flex w-full max-w-md gap-2">
            <label htmlFor="footer-newsletter" className="sr-only">
              Email address
            </label>
            <input
              id="footer-newsletter"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="type-body flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            />
            <button
              type="submit"
              className="type-body inline-flex h-9 items-center justify-center whitespace-nowrap rounded-md bg-primary px-4 font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90"
            >
              Subscribe
            </button>
          </form>

          <div className="flex flex-col gap-2 lg:items-end">
            <p className="type-caption text-muted-foreground">
              © {new Date().getFullYear()} DuhArtist Creative Entity LLC.
            </p>
          </div>
        </div>
      </Container>
    </footer>
  );
}