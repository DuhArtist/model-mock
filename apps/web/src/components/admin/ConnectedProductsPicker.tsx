import { useMemo, useState } from 'react';
import { useProducts } from '@/lib/queries/products';
import { cn } from '@/lib/utils';
import { Search } from 'lucide-react';

export interface ConnectedProductsPickerProps {
  value: string[];              // product ids
  onChange: (ids: string[]) => void;
  disabled?: boolean;
}

/**
 * Multi-select product picker with search filter.
 * Shows active products only (deactivated products don't make sense to connect).
 */
export function ConnectedProductsPicker({
  value,
  onChange,
  disabled,
}: ConnectedProductsPickerProps) {
  const { data, isLoading } = useProducts({ active: true, limit: 100 });
  const [search, setSearch] = useState('');

  const products = useMemo(() => {
    const all = data?.products ?? [];
    if (!search.trim()) return all;
    const s = search.toLowerCase();
    return all.filter((p) => p.name.toLowerCase().includes(s));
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
          placeholder="Search products…"
          disabled={disabled}
          className="flex h-9 w-full rounded-md border border-border bg-background pl-9 pr-3 type-caption focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
        />
      </div>

      <div className="max-h-56 overflow-y-auto rounded-md border border-border">
        {isLoading && (
          <p className="type-caption p-3 text-muted-foreground">Loading…</p>
        )}
        {!isLoading && products.length === 0 && (
          <p className="type-caption p-3 text-muted-foreground">No products found.</p>
        )}
        {products.map((p) => (
          <label
            key={p.id}
            className={cn(
              'flex cursor-pointer items-center gap-3 border-b border-border px-3 py-2 last:border-b-0',
              'transition-colors hover:bg-muted/50',
              disabled && 'cursor-not-allowed opacity-60',
            )}
          >
            <input
              type="checkbox"
              checked={value.includes(p.id)}
              onChange={() => toggle(p.id)}
              disabled={disabled}
              className="size-4"
            />
            {p.images[0] && (
              <img
                src={p.images[0]}
                alt={p.name}
                className="size-8 rounded object-cover"
              />
            )}
            <div className="min-w-0 flex-1">
              <p className="type-caption truncate font-medium">{p.name}</p>
              <p className="type-caption-sm text-muted-foreground">
                ${(p.basePrice / 100).toFixed(2)} · {p.category}
              </p>
            </div>
          </label>
        ))}
      </div>

      {value.length > 0 && (
        <p className="type-caption-sm text-muted-foreground">
          {value.length} product{value.length === 1 ? '' : 's'} selected
        </p>
      )}
    </div>
  );
}