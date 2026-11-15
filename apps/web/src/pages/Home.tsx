import { Link } from 'react-router-dom';

const primaryBtn =
  'inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90';

const outlineBtn =
  'inline-flex h-9 items-center justify-center rounded-md border border-input bg-background px-4 text-sm font-medium shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground';

export default function Home() {
  return (
    <div className="max-w-6xl mx-auto px-6 py-24">
      <div className="max-w-2xl">
        <p className="text-sm uppercase tracking-wider text-muted-foreground mb-4">
          Art · Music
        </p>
        <h1 className="text-4xl md:text-5xl font-semibold tracking-tight mb-6">
          DuhArtist
        </h1>
        <p className="text-lg text-muted-foreground mb-8 leading-relaxed">
          Art and sound from the same hand. Pairs of visual work and music,
          each one sounding like the other.
        </p>
        <div className="flex gap-3">
          <Link to="/art" className={primaryBtn}>
            View art
          </Link>
          <Link to="/music" className={outlineBtn}>
            Hear music
          </Link>
        </div>
      </div>
    </div>
  );
}