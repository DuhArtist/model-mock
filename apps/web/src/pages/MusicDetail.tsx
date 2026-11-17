import { Link, useParams } from 'react-router-dom';
import { useMusicReleaseBySlug } from '@/lib/queries/music';

const STREAMING_LINKS = [
  { key: 'spotifyUrl', label: 'Spotify' },
  { key: 'appleMusicUrl', label: 'Apple Music' },
  { key: 'bandcampUrl', label: 'Bandcamp' },
  { key: 'youtubeUrl', label: 'YouTube' },
  { key: 'soundcloudUrl', label: 'SoundCloud' },
] as const;

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export default function MusicDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { data: release, isLoading, error } = useMusicReleaseBySlug(slug);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <p className="text-muted-foreground">Loading…</p>
      </div>
    );
  }

  if (error || !release) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <h1 className="mb-4 text-2xl font-semibold">Release not found</h1>
        <Link to="/music" className="text-sm underline">
          ← Back to all music
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <Link to="/music" className="mb-6 inline-block text-sm underline">
        ← Back to all music
      </Link>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        <div className="overflow-hidden rounded-lg bg-muted">
          <img
            src={release.coverImage}
            alt={release.title}
            className="h-full w-full object-contain"
          />
        </div>

        <div>
          <h1 className="text-3xl font-semibold">{release.title}</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {release.type} ·{' '}
            {new Date(release.releaseDate).toLocaleDateString('en-US', {
              timeZone: 'UTC',
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </p>

          {release.description && (
            <p className="mt-6 whitespace-pre-line text-sm">
              {release.description}
            </p>
          )}

          {/* Streaming links */}
          {STREAMING_LINKS.some((s) => release[s.key]) && (
            <div className="mt-6">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Listen
              </p>
              <div className="flex flex-wrap gap-2">
                {STREAMING_LINKS.map((s) => {
                  const url = release[s.key];
                  if (!url) return null;
                  return (
                    <a
                      key={s.key}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-md border px-3 py-1 text-sm hover:bg-muted"
                    >
                      {s.label}
                    </a>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Tracks */}
      {release.tracks.length > 0 && (
        <div className="mt-12">
          <h2 className="mb-4 text-xl font-semibold">Tracks</h2>
          <ol className="divide-y rounded-lg border">
            {release.tracks.map((t) => (
              <li key={t.id} className="flex items-center justify-between px-4 py-3">
                <div className="flex items-center gap-3">
                  <span className="w-6 text-sm text-muted-foreground">
                    {t.trackNumber}
                  </span>
                  <span className="font-medium">{t.title}</span>
                </div>
                <span className="text-sm text-muted-foreground">
                  {formatDuration(t.durationSec)}
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* Visual companions — artworks whose `soundsLike` is this release */}
      {release.artworks.length > 0 && (
        <div className="mt-12">
          <h2 className="mb-2 text-xl font-semibold">Visual Companions</h2>
          <p className="mb-4 text-sm text-muted-foreground">
            Artworks paired with this release.
          </p>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
            {release.artworks.map((a) => (
              <Link
                key={a.id}
                to={`/art/${a.slug}`}
                className="group block overflow-hidden rounded-lg border transition-shadow hover:shadow-lg"
              >
                <div className="aspect-square overflow-hidden bg-muted">
                  <img
                    src={a.imageUrl}
                    alt={a.title}
                    className="h-full w-full object-cover transition-transform group-hover:scale-105"
                  />
                </div>
                <p className="p-2 text-sm font-medium">{a.title}</p>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}