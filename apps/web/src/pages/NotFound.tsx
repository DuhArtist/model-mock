import { Link } from 'react-router-dom';

const primaryBtn =
  'inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90';

export default function NotFound() {
  return (
    <div className="max-w-2xl mx-auto px-6 py-32 text-center">
      <h1 className="text-3xl font-semibold tracking-tight mb-4">Not found</h1>
      <p className="text-muted-foreground mb-8">
        That page doesn't exist.
      </p>
      <Link to="/" className={primaryBtn}>
        Back home
      </Link>
    </div>
  );
}