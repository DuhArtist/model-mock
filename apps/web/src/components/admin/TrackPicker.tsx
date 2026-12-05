import { useMemo, useState } from 'react';
import { useMusicReleases, useMusicRelease } from '@/lib/queries/music';
import { cn } from '@/lib/utils';

export interface TrackPickerProps {
  value: string | null;         // Track.id or null
  onChange: (trackId: string | null) => void;
  disabled?: boolean;
}

/**
 * Audio Companion picker.
 * - Lists all music releases (grouped by release)
 * - On selection, fetches the release's tracks (single request per release)
 * - Renders the tracks and lets you pick a specific track
 *
 * Value is a Track.id — matches the schema's audioCompanionId.
 */
export function TrackPicker({ value, onChange, disabled }: TrackPickerProps) {
  const { data, isLoading } = useMusicReleases({ page: 1, limit: 100 });
  const [releaseId, setReleaseId] = useState<string>('');

  // Lazy-load the selected release's tracks
  const { data: releaseDetail, isLoading: loadingTracks } = useMusicRelease(releaseId);

  const releases = useMemo(
    () =>
      (data?.items ?? []).sort(
        (a, b) => new Date(b.releaseDate).getTime() - new Date(a.releaseDate).getTime(),
      ),
    [data],
  );

  const selectClass =
    'flex h-10 w-full rounded-md border border-border bg-background px-3 py-2 type-body focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50';

  return (
    <div className="space-y-2">
      <div>
        <label className="type-caption-sm mb-1 block text-muted-foreground">Release</label>
        <select
          value={releaseId}
          onChange={(e) => {
            setReleaseId(e.target.value);
            onChange(null); // reset track selection when release changes
          }}
          disabled={disabled || isLoading}
          className={cn(selectClass)}
        >
          <option value="">— Pick a release —</option>
          {releases.map((r) => (
            <option key={r.id} value={r.id}>
              {r.title} ({r.type})
            </option>
          ))}
        </select>
      </div>

      {releaseId && (
        <div>
          <label className="type-caption-sm mb-1 block text-muted-foreground">Track</label>
          {loadingTracks ? (
            <p className="type-caption text-muted-foreground">Loading tracks…</p>
          ) : releaseDetail && releaseDetail.tracks.length > 0 ? (
            <select
              value={value ?? ''}
              onChange={(e) => onChange(e.target.value || null)}
              disabled={disabled}
              className={cn(selectClass)}
            >
              <option value="">— None —</option>
              {releaseDetail.tracks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.trackNumber}. {t.title}
                </option>
              ))}
            </select>
          ) : (
            <p className="type-caption text-muted-foreground">
              This release has no tracks yet.
            </p>
          )}
        </div>
      )}

      {!releaseId && value && (
        <p className="type-caption-sm text-muted-foreground">
          Currently linked to track: {value.slice(0, 8)}…
        </p>
      )}
    </div>
  );
}