import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMusicReleases } from '@/lib/queries/music';
import { Container } from '@/components/layout/Container';
import { ButtonLink } from '@/components/primitives/ButtonLink';
import { FilterButtons } from '@/components/home/FilterButtons';
import { HorizontalStrip } from '@/components/home/HorizontalStrip';
import { RevealImage } from '@/components/motion/RevealImage';
import { imagePriority } from '@/lib/imagePriority';

type MusicType = 'SINGLE' | 'EP' | 'ALBUM' | 'MIXTAPE';
const RELEASE_TYPES: MusicType[] = ['SINGLE', 'EP', 'ALBUM', 'MIXTAPE'];

const TYPE_LABELS: Record<MusicType, string> = {
  SINGLE: 'Singles',
  EP: 'EPs',
  ALBUM: 'Albums',
  MIXTAPE: 'Mixtapes',
};

const FILTER_OPTIONS = [
  { value: null, label: 'All' },
  ...RELEASE_TYPES.map((t) => ({ value: t, label: TYPE_LABELS[t] })),
];

export default function Music() {
  const [type, setType] = useState<MusicType | null>(null);
  const { data, isLoading, error } = useMusicReleases({ page: 1, limit: 100 });

  const all = useMemo(
    () =>
      (data?.items ?? []).filter((r) =>
        RELEASE_TYPES.includes(r.type as MusicType),
      ),
    [data],
  );

  const latestRelease = all[0] ?? null;

  const grouped = useMemo(() => {
    if (type) {
      return {
        [type]: all.filter((r) => r.type === type),
      } as Partial<Record<MusicType, typeof all>>;
    }
    return RELEASE_TYPES.reduce<Partial<Record<MusicType, typeof all>>>(
      (acc, t) => {
        const items = all.filter((r) => r.type === t);
        if (items.length > 0) acc[t] = items;
        return acc;
      },
      {},
    );
  }, [all, type]);

  const visibleTypes = (Object.keys(grouped) as MusicType[]).filter(
    (t) => (grouped[t]?.length ?? 0) > 0,
  );

  return (
    <Container size="default" className="pt-(--spacing-section-top-mobile) sm:pt-(--spacing-section-top-desktop) pb-section">
      <h1 className="type-h2">Music</h1>
      <p className="type-caption mb-4 text-muted-foreground">
        {type ? TYPE_LABELS[type] : 'The Latest in DuhArtist Sound'}
      </p>

      {latestRelease && (
        <>
          <div className="mb-12 grid grid-cols-1 gap-8 md:grid-cols-5 md:items-center">
            <div className="md:col-span-2">
              <Link
                to={`/music/${latestRelease.slug}`}
                className="block aspect-square overflow-hidden bg-muted shadow-card"
              >
                <RevealImage
                  src={latestRelease.coverImage}
                  alt={latestRelease.title}
                  loading="eager"
                  fetchpriority="high"
                  className="h-full w-full rounded-sm object-cover"
                />
              </Link>
            </div>
            <div className="md:col-span-3">
              <p className="type-caption mb-1 text-muted-foreground">
                Spotlight release ·{' '}
                {new Date(latestRelease.releaseDate).getFullYear()}
              </p>
              <h2 className="type-h2 mb-2">{latestRelease.title}</h2>
              {latestRelease.description && (
                <p className="type-body mb-4 max-w-lg text-muted-foreground">
                  {latestRelease.description}
                </p>
              )}
              <div className="flex flex-wrap gap-3">
                <ButtonLink to={`/music/${latestRelease.slug}`}>Listen</ButtonLink>
              </div>
            </div>
          </div>
          <div className="mx-auto my-12 h-px w-24 bg-border" aria-hidden="true" />
        </>
      )}

      <div className="mb-9 flex justify-center">
        <FilterButtons
          options={FILTER_OPTIONS}
          value={type}
          onChange={(v) => setType(v as MusicType | null)}
          aria-label="Filter music by type"
        />
      </div>

      {isLoading && <p className="type-body text-muted-foreground">Loading…</p>}
      {error && (
        <p className="type-body text-destructive">
          Error loading releases. Please try again.
        </p>
      )}

      {!isLoading && !error && visibleTypes.length === 0 && (
        <p className="type-body text-muted-foreground">
          No releases{type ? ` in ${TYPE_LABELS[type]}` : ''} yet.
        </p>
      )}

      {visibleTypes.map((t) => (
        <section key={t} className="mb-12 last:mb-0">
          <div className="mb-4 flex items-end justify-between gap-4">
            <h2 className="type-h3">{TYPE_LABELS[t]}</h2>
            <span className="type-caption text-muted-foreground">
              {grouped[t]?.length ?? 0}{' '}
              {grouped[t]?.length === 1 ? 'release' : 'releases'}
            </span>
          </div>
          <HorizontalStrip>
            {grouped[t]?.map((r, i) => (
              <Link
                key={r.id}
                to={`/music/${r.slug}`}
                className="group block w-[220px]"
              >
                <div className="aspect-square overflow-hidden rounded-sm bg-muted">
                  <RevealImage
                    src={r.coverImage}
                    alt={r.title}
                    {...imagePriority(i)}
                    fadeOnly
                    className="h-full w-full object-cover"
                  />
                </div>
                <h3 className="type-h4 mt-1">{r.title}</h3>
                <p className="type-caption mt-1 text-muted-foreground">
                  {new Date(r.releaseDate).getFullYear()}
                </p>
              </Link>
            ))}
          </HorizontalStrip>
        </section>
      ))}
    </Container>
  );
}