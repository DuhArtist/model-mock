import { useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Music, Play, Pause, Disc3, Cloud } from 'lucide-react';
import { useMusicReleaseBySlug } from '@/lib/queries/music';
import { cloudinaryHero, cloudinaryGrid } from '@/lib/cloudinary';
import { Container } from '@/components/layout/Container';
import { RichTextView } from '@/components/ui/RichTextView';
import { FadeInImage } from '@/components/ui/FadeInImage';
import { ExternalButtonLink } from '@/components/primitives/ButtonLink';

const STREAMING_LINKS = [
  { key: 'spotifyUrl', label: 'Spotify', icon: Music },
  { key: 'appleMusicUrl', label: 'Apple Music', icon: Music },
  { key: 'bandcampUrl', label: 'Bandcamp', icon: Disc3 },
  { key: 'youtubeUrl', label: 'YouTube', icon: Play },
  { key: 'soundcloudUrl', label: 'SoundCloud', icon: Cloud },
] as const;

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export default function MusicDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { data: release, isLoading, error } = useMusicReleaseBySlug(slug);

  const [playingId, setPlayingId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const toggle = (trackId: string, audioUrl: string | null) => {
    if (!audioUrl) return;
    if (playingId === trackId) {
      audioRef.current?.pause();
      setPlayingId(null);
      return;
    }
    if (audioRef.current) {
      audioRef.current.src = audioUrl;
      audioRef.current.play().catch(() => {
        // autoplay may be blocked — user is clicking, so it shouldn't be, but guard anyway
      });
    }
    setPlayingId(trackId);
  };

  if (isLoading) {
    return (
      <Container size="default" className="py-section">
        <p className="type-body text-muted-foreground">Loading…</p>
      </Container>
    );
  }

  if (error || !release) {
    return (
      <Container size="default" className="py-section">
        <h1 className="type-h1 mb-4">Release not found</h1>
        <Link to="/music" className="type-body underline">
          ← Back to all music
        </Link>
      </Container>
    );
  }

  return (
    <Container size="default" className="py-section">
      <audio ref={audioRef} onEnded={() => setPlayingId(null)} />

      <Link
        to="/music"
        className="type-body mb-6 inline-block text-muted-foreground transition-colors hover:text-foreground"
      >
        ← Back to music
      </Link>

      <div className="grid grid-cols-1 gap-10 md:grid-cols-2 md:items-start">
        <div className="aspect-square overflow-hidden bg-muted shadow-card">
          <FadeInImage
            src={cloudinaryHero(release.coverImage)}
            alt={release.title}
            loading="eager"
            {...{ fetchpriority: 'high' }}
            className="h-full w-full object-contain"
          />
        </div>

        <div>
          <h1 className="type-display mb-2">{release.title}</h1>
          <p className="type-caption mb-6 text-muted-foreground">
            {release.type} ·{' '}
            {new Date(release.releaseDate).toLocaleDateString('en-US', {
              timeZone: 'UTC',
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </p>

          {release.description && (
            <RichTextView
              html={release.description}
              className="type-body text-muted-foreground"
            />
          )}

          {STREAMING_LINKS.some((s) => release[s.key]) && (
            <div className="mt-8">
              <p className="type-caption mb-3 text-muted-foreground">Listen</p>
              <div className="flex flex-wrap gap-2">
                {STREAMING_LINKS.map((s) => {
                  const url = release[s.key];
                  if (!url) return null;
                  const Icon = s.icon;
                  return (
                    <ExternalButtonLink
                      key={s.key}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      variant="outline"
                      size="sm"
                    >
                      <Icon className="size-4" aria-hidden="true" />
                      {s.label}
                    </ExternalButtonLink>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Visual Companions — directly under the description (above tracks) */}
      {release.visualCompanions && release.visualCompanions.length > 0 && (
        <div className="mt-16">
          <h2 className="type-h2 mb-6">Visual Companions</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
            {release.visualCompanions.map((a) => (
              <Link key={a.id} to={`/art/${a.slug}`} className="block">
                <div className="overflow-hidden bg-muted">
                  <FadeInImage
                    src={cloudinaryGrid(a.imageUrl)}
                    alt={a.title}
                    loading="lazy"
                    className="h-auto w-full"
                  />
                </div>
                <p className="type-h4 mt-2">{a.title}</p>
              </Link>
            ))}
          </div>
        </div>
      )}

      {release.tracks.length > 0 && (
        <div className="mt-16">
          <h2 className="type-h2 mb-6">Tracks</h2>
          <ol className="divide-y divide-border border-y border-border">
            {release.tracks.map((t) => {
              const hasAudio = !!t.audioUrl;
              const isPlaying = playingId === t.id;
              return (
                <li
                  key={t.id}
                  className={`flex items-center gap-4 px-2 py-3 transition-colors ${
                    isPlaying ? 'bg-muted' : ''
                  }`}
                >
                  <button
                    type="button"
                    disabled={!hasAudio}
                    onClick={() => toggle(t.id, t.audioUrl)}
                    className={`flex size-9 flex-shrink-0 items-center justify-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                      hasAudio
                        ? 'border-foreground text-foreground hover:bg-foreground hover:text-background'
                        : 'cursor-not-allowed border-border text-muted-foreground opacity-40'
                    }`}
                    aria-label={isPlaying ? `Pause ${t.title}` : `Play ${t.title}`}
                    aria-pressed={isPlaying}
                  >
                    {isPlaying ? (
                      <Pause className="size-4" aria-hidden="true" />
                    ) : (
                      <Play className="size-4" aria-hidden="true" />
                    )}
                  </button>
                  <span className="type-caption w-6 text-muted-foreground">
                    {t.trackNumber}
                  </span>
                  <span
                    className={`flex-1 ${isPlaying ? 'type-body font-medium' : 'type-body'}`}
                  >
                    {t.title}
                  </span>
                  <span className="type-caption text-muted-foreground">
                    {formatDuration(t.durationSec)}
                  </span>
                </li>
              );
            })}
          </ol>
          {release.tracks.every((t) => !t.audioUrl) && (
            <p className="type-caption mt-3 text-muted-foreground">
              Audio previews coming soon.
            </p>
          )}
        </div>
      )}
    </Container>
  );
}