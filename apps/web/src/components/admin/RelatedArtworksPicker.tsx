import { useMemo, useState } from 'react';
import { useArtworks } from '@/lib/queries/artworks';
import { cn } from '@/lib/utils';
import { Search, X, GripVertical } from 'lucide-react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

export interface RelatedArtworksPickerProps {
  value: string[];
  excludeId?: string;
  onChange: (ids: string[]) => void;
  disabled?: boolean;
}

function SelectedRow({
  artwork,
  onRemove,
  disabled,
}: {
  artwork: { id: string; title: string; imageUrl: string; medium: string | null };
  onRemove: () => void;
  disabled?: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: artwork.id, disabled });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : undefined,
  };

  return (
    <div
      style={style}
      ref={setNodeRef}
      className="flex items-center gap-3 border-b border-border px-3 py-2 last:border-b-0"
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        disabled={disabled}
        aria-label="Drag to reorder"
        className={cn(
          'flex size-6 items-center justify-center rounded text-muted-foreground transition-colors',
          'hover:bg-muted hover:text-foreground cursor-grab active:cursor-grabbing',
          'disabled:cursor-not-allowed disabled:opacity-40 touch-none',
        )}
      >
        <GripVertical className="size-4" aria-hidden="true" />
      </button>
      <img src={artwork.imageUrl} alt={artwork.title} className="size-8 rounded object-cover" />
      <div className="min-w-0 flex-1">
        <p className="type-caption truncate font-medium">{artwork.title}</p>
        {artwork.medium && (
          <p className="type-caption-sm text-muted-foreground truncate">{artwork.medium}</p>
        )}
      </div>
      <button
        type="button"
        onClick={onRemove}
        disabled={disabled}
        aria-label={`Remove ${artwork.title}`}
        className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-destructive disabled:opacity-40"
      >
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}

export function RelatedArtworksPicker({
  value,
  excludeId,
  onChange,
  disabled,
}: RelatedArtworksPickerProps) {
  const { data, isLoading } = useArtworks({ page: 1, limit: 100 });
  const [search, setSearch] = useState('');

  const allArtworks = useMemo(
    () => (data?.items ?? []).filter((a) => a.id !== excludeId),
    [data, excludeId],
  );

  const artworkById = useMemo(
    () => new Map(allArtworks.map((a) => [a.id, a])),
    [allArtworks],
  );

  const selectedArtworks = useMemo(
    () =>
      value
        .map((id) => artworkById.get(id))
        .filter((a): a is NonNullable<typeof a> => !!a),
    [value, artworkById],
  );

  const artworks = useMemo(() => {
    const unselected = allArtworks.filter((a) => !value.includes(a.id));
    if (!search.trim()) return unselected;
    const s = search.toLowerCase();
    return unselected.filter((a) => a.title.toLowerCase().includes(s));
  }, [allArtworks, value, search]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = value.indexOf(String(active.id));
    const newIndex = value.indexOf(String(over.id));
    if (oldIndex < 0 || newIndex < 0) return;
    onChange(arrayMove(value, oldIndex, newIndex));
  }

  function add(id: string) {
    onChange([...value, id]);
  }
  function remove(id: string) {
    onChange(value.filter((v) => v !== id));
  }

  return (
    <div className="space-y-3">
      {selectedArtworks.length > 0 && (
        <div>
          <p className="type-caption-sm mb-1 text-muted-foreground">
            Selected — drag to reorder (bi-directional: these artworks will also list this one)
          </p>
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext items={value} strategy={verticalListSortingStrategy}>
              <div className="rounded-md border border-border">
                {selectedArtworks.map((a) => (
                  <SelectedRow
                    key={a.id}
                    artwork={{
                      id: a.id,
                      title: a.title,
                      imageUrl: a.imageUrl,
                      medium: a.medium,
                    }}
                    onRemove={() => remove(a.id)}
                    disabled={disabled}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        </div>
      )}

      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search artworks to add…"
          disabled={disabled}
          className="flex h-9 w-full rounded-md border border-border bg-background pl-9 pr-3 type-caption focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
        />
      </div>
      <div className="max-h-48 overflow-y-auto rounded-md border border-border">
        {isLoading && <p className="type-caption p-3 text-muted-foreground">Loading…</p>}
        {!isLoading && artworks.length === 0 && (
          <p className="type-caption p-3 text-muted-foreground">
            {search ? 'No matching artworks.' : 'All artworks selected.'}
          </p>
        )}
        {artworks.map((a) => (
          <button
            type="button"
            key={a.id}
            onClick={() => add(a.id)}
            disabled={disabled}
            className={cn(
              'flex w-full items-center gap-3 border-b border-border px-3 py-2 text-left last:border-b-0',
              'transition-colors hover:bg-muted/50 disabled:cursor-not-allowed disabled:opacity-60',
            )}
          >
            <img src={a.imageUrl} alt={a.title} className="size-8 rounded object-cover" />
            <div className="min-w-0 flex-1">
              <p className="type-caption truncate font-medium">{a.title}</p>
              {a.medium && (
                <p className="type-caption-sm text-muted-foreground truncate">{a.medium}</p>
              )}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}