import { useMemo, useState } from 'react';
import { useProducts } from '@/lib/queries/products';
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

export interface RelatedProductsPickerProps {
  value: string[];
  excludeId?: string;
  onChange: (ids: string[]) => void;
  disabled?: boolean;
}

function SelectedRow({
  product,
  onRemove,
  disabled,
}: {
  product: { id: string; name: string; images: string[]; basePrice: number; category: string };
  onRemove: () => void;
  disabled?: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: product.id, disabled });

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
      {product.images[0] && (
        <img
          src={product.images[0]}
          alt={product.name}
          className="size-8 rounded object-cover"
        />
      )}
      <div className="min-w-0 flex-1">
        <p className="type-caption truncate font-medium">{product.name}</p>
        <p className="type-caption-sm text-muted-foreground">
          ${(product.basePrice / 100).toFixed(2)} · {product.category}
        </p>
      </div>
      <button
        type="button"
        onClick={onRemove}
        disabled={disabled}
        aria-label={`Remove ${product.name}`}
        className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-destructive disabled:opacity-40"
      >
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}

export function RelatedProductsPicker({
  value,
  excludeId,
  onChange,
  disabled,
}: RelatedProductsPickerProps) {
  const { data, isLoading } = useProducts({ active: true, limit: 100 });
  const [search, setSearch] = useState('');

  const allProducts = useMemo(
    () => (data?.products ?? []).filter((p) => p.id !== excludeId),
    [data, excludeId],
  );

  const productById = useMemo(
    () => new Map(allProducts.map((p) => [p.id, p])),
    [allProducts],
  );

  // Selected products in the current order — drop ids that aren't in the
  // fetched list (e.g. inactive products that were previously selected).
  const selectedProducts = useMemo(
    () =>
      value
        .map((id) => productById.get(id))
        .filter((p): p is NonNullable<typeof p> => !!p),
    [value, productById],
  );

  const products = useMemo(() => {
    const unselected = allProducts.filter((p) => !value.includes(p.id));
    if (!search.trim()) return unselected;
    const s = search.toLowerCase();
    return unselected.filter((p) => p.name.toLowerCase().includes(s));
  }, [allProducts, value, search]);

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
      {/* Selected — draggable ordered list */}
      {selectedProducts.length > 0 && (
        <div>
          <p className="type-caption-sm mb-1 text-muted-foreground">
            Selected — drag to reorder the display order
          </p>
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext items={value} strategy={verticalListSortingStrategy}>
              <div className="rounded-md border border-border">
                {selectedProducts.map((p) => (
                  <SelectedRow
                    key={p.id}
                    product={p}
                    onRemove={() => remove(p.id)}
                    disabled={disabled}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        </div>
      )}

      {/* Picker — unselected products only */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search products to add…"
          disabled={disabled}
          className="flex h-9 w-full rounded-md border border-border bg-background pl-9 pr-3 type-caption focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
        />
      </div>
      <div className="max-h-48 overflow-y-auto rounded-md border border-border">
        {isLoading && <p className="type-caption p-3 text-muted-foreground">Loading…</p>}
        {!isLoading && products.length === 0 && (
          <p className="type-caption p-3 text-muted-foreground">
            {search ? 'No matching products.' : 'All products selected.'}
          </p>
        )}
        {products.map((p) => (
          <button
            type="button"
            key={p.id}
            onClick={() => add(p.id)}
            disabled={disabled}
            className={cn(
              'flex w-full items-center gap-3 border-b border-border px-3 py-2 text-left last:border-b-0',
              'transition-colors hover:bg-muted/50 disabled:cursor-not-allowed disabled:opacity-60',
            )}
          >
            {p.images[0] && (
              <img src={p.images[0]} alt={p.name} className="size-8 rounded object-cover" />
            )}
            <div className="min-w-0 flex-1">
              <p className="type-caption truncate font-medium">{p.name}</p>
              <p className="type-caption-sm text-muted-foreground">
                ${(p.basePrice / 100).toFixed(2)} · {p.category}
              </p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}