import { useMemo, useState } from 'react';
import { useArtworks } from '@/lib/queries/artworks';
import { cn } from '@/lib/utils';
import { Search } from 'lucide-react';

export interface ArtworkPickerProps {
  value: string[];
  onChange: (ids: string[]) => void;
  disabled?: boolean;
}

/**
 * Multi-select artwork picker with search filter.
 * Shows all artworks regardless of availability (some visual companions
 * may be unpublished teasers).
 */
export function ArtworkPicker({ value, onChange, disabled }: ArtworkPickerProps) {
  const { data, isLoading } = useArtworks({ page: 1, limit: 100 });
  const [search, setSearch] = useState('');

  const artworks = useMemo(() => {
    const all = data?.items ?? [];
    if (!search.trim()) return all;
    const s = search.toLowerCase();
    return all.filter((a) => a.title.toLowerCase().includes(s));
  }, [data, search]);

  function toggle(id: string) {
    if (value.includes(id)) {
      onChange(value.filter((v) => v !== id));
    } else {
      onChange([...value, id]);
    }
  }

  return (
    <div className="space-y-2">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search artworks…"
          disabled={disabled}
          className="flex h-9 w-full rounded-md border border-border bg-background pl-9 pr-3 type-caption focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
        />
      </div>

      <div className="max-h-56 overflow-y-auto rounded-md border border-border">
        {isLoading && (
          <p className="type-caption p-3 text-muted-foreground">Loading…</p>
        )}
        {!isLoading && artworks.length === 0 && (
          <p className="type-caption p-3 text-muted-foreground">No artworks found.</p>
        )}
        {artworks.map((a) => (
          <label
            key={a.id}
            className={cn(
              'flex cursor-pointer items-center gap-3 border-b border-border px-3 py-2 last:border-b-0',
              'transition-colors hover:bg-muted/50',
              disabled && 'cursor-not-allowed opacity-60',
            )}
          >
            <input
              type="checkbox"
              checked={value.includes(a.id)}
              onChange={() => toggle(a.id)}
              disabled={disabled}
              className="size-4"
            />
            <img
              src={a.imageUrl}
              alt={a.title}
              className="size-8 rounded object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="type-caption truncate font-medium">{a.title}</p>
              {a.medium && (
                <p className="type-caption-sm text-muted-foreground truncate">
                  {a.medium}
                </p>
              )}
            </div>
          </label>
        ))}
      </div>

      {value.length > 0 && (
        <p className="type-caption-sm text-muted-foreground">
          {value.length} artwork{value.length === 1 ? '' : 's'} selected
        </p>
      )}
    </div>
  );
}