import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMusicReleases } from '@/lib/queries/music';
import { Container } from '@/components/layout/Container';
import { HueBar } from '@/components/layout/HueBar';
import { useHueBar } from '@/components/layout/HueBarProvider';
import { ButtonLink } from '@/components/primitives/ButtonLink';
import { FilterButtons } from './FilterButtons';
import { HorizontalStrip } from './HorizontalStrip';
import { imagePriority } from '@/lib/imagePriority';

type MusicType = 'SINGLE' | 'EP' | 'ALBUM' | 'MIXTAPE';

const FILTER_OPTIONS = [
  { value: null, label: 'All' },
  { value: 'SINGLE', label: 'Singles' },
  { value: 'EP', label: 'EPs' },
  { value: 'ALBUM', label: 'Albums' },
  { value: 'MIXTAPE', label: 'Mixtapes' },
];

const RELEASE_TYPES: MusicType[] = ['SINGLE', 'EP', 'ALBUM', 'MIXTAPE'];

export function HomeMusicStrip() {
  const hueBar = useHueBar('music');
  const [type, setType] = useState<MusicType | null>(null);
  const { data } = useMusicReleases({ page: 1, limit: 50 });

  const allReleases = data?.items ?? [];
  const latestRelease = allReleases[0] ?? null;

  const filtered = useMemo(() => {
    const typed = allReleases.filter((r) =>
      RELEASE_TYPES.includes(r.type as MusicType),
    );
    return type ? typed.filter((r) => r.type === type) : typed;
  }, [allReleases, type]);

  return (
    <section className="border-b border-border pt-10 pb-section">
      <Container size="default">
        <div className="mb-2 flex items-end justify-between gap-4">
          <div>
            <h2 className="type-h3">Music</h2>
          </div>
          <Link
            to="/music"
            className="type-caption-accent transition-colors hover:text-foreground"
          >
            All Music →
          </Link>
        </div>

        <HueBar src={hueBar} size="md" className="mb-8 mt-2" />

        {latestRelease && (
          <>
            <div className="grid grid-cols-1 gap-8 md:grid-cols-5 md:items-center">
              <div className="md:col-span-2">
                <Link
                  to={`/music/${latestRelease.slug}`}
                  className="block aspect-square overflow-hidden rounded-lg bg-muted shadow-card"
                >
                  <img
                    src={latestRelease.coverImage}
                    alt={latestRelease.title}
                    loading="eager"
                    className="h-full w-full object-cover"
                  />
                </Link>
              </div>
              <div className="md:col-span-3">
                <p className="type-caption mb-3 text-muted-foreground">
                  Spotlight release ·{' '}
                  {new Date(latestRelease.releaseDate).getFullYear()}
                </p>
                <h3 className="type-h2 mb-4">{latestRelease.title}</h3>
                {latestRelease.description && (
                  <p className="type-body mb-6 max-w-lg text-muted-foreground">
                    {latestRelease.description}
                  </p>
                )}
                <div className="flex flex-wrap gap-3">
                  <ButtonLink to={`/music/${latestRelease.slug}`}>Listen</ButtonLink>
                  <ButtonLink to="/music" variant="outline">
                    All releases
                  </ButtonLink>
                </div>
              </div>
            </div>

            <div className="mx-auto my-12 h-px w-54 bg-border" aria-hidden="true" />
          </>
        )}

        <div className="mb-6 flex justify-center">
          <FilterButtons
            options={FILTER_OPTIONS}
            value={type}
            onChange={(v) => setType(v as MusicType | null)}
            aria-label="Filter music by type"
          />
        </div>

        {filtered.length === 0 ? (
          <p className="type-body text-muted-foreground">
            No releases in this category yet.
          </p>
        ) : (
          <HorizontalStrip>
            {filtered.map((r, i) => (
              <Link
                key={r.id}
                to={`/music/${r.slug}`}
                className="group block w-[220px]"
              >
                <div className="aspect-square overflow-hidden rounded-lg bg-muted">
                  <img
                    src={r.coverImage}
                    alt={r.title}
                    {...imagePriority(i)}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <h4 className="type-h3 mt-3">{r.title}</h4>
                <p className="type-caption mt-1 text-muted-foreground">
                  {r.type} · {new Date(r.releaseDate).getFullYear()}
                </p>
              </Link>
            ))}
          </HorizontalStrip>
        )}
      </Container>
    </section>
  );
}