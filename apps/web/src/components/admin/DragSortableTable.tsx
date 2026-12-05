import { useMemo, type ReactNode } from 'react';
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
import { GripVertical } from 'lucide-react';
import { cn } from '@/lib/utils';

interface RowProps {
  id: string;
  disabled?: boolean;
  children: (handle: ReactNode) => ReactNode;
}

function SortableRow({ id, disabled, children }: RowProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id, disabled });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : undefined,
    cursor: isDragging ? 'grabbing' : undefined,
  };

  const handle = (
    <button
      type="button"
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      disabled={disabled}
      aria-label="Drag to reorder"
      className={cn(
        'flex size-7 items-center justify-center rounded',
        'text-muted-foreground transition-colors',
        'hover:bg-muted hover:text-foreground',
        'cursor-grab active:cursor-grabbing',
        'disabled:cursor-not-allowed disabled:opacity-40',
        'touch-none', // prevent scroll interference on touch devices
      )}
    >
      <GripVertical className="size-4" aria-hidden="true" />
    </button>
  );

  return (
    <div style={style} ref={setNodeRef}>
      {children(handle)}
    </div>
  );
}

export interface DragSortableTableProps<T extends { id: string }> {
  items: T[];
  onReorder: (reorderedIds: string[]) => void | Promise<void>;
  /**
   * Renders a single row. The `handle` ReactNode must be placed in your
   * row markup — usually as the first cell — to enable dragging.
   * Only the handle initiates drag; the rest of the row remains interactive.
   */
  renderRow: (item: T, index: number, handle: ReactNode) => ReactNode;
  disabled?: boolean;
}

/**
 * Generic drag-and-drop sortable list. Consumers keep their own row markup
 * (table row, card, whatever); only the drag handle is provided.
 *
 * @dnd-kit's vertical strategy gives smooth animations on reorder.
 * Keyboard accessible: Tab to handle, Space to lift, ArrowUp/Down to move,
 * Space to drop.
 */
export function DragSortableTable<T extends { id: string }>({
  items,
  onReorder,
  renderRow,
  disabled = false,
}: DragSortableTableProps<T>) {
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const ids = useMemo(() => items.map((i) => i.id), [items]);

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = ids.indexOf(String(active.id));
    const newIndex = ids.indexOf(String(over.id));
    if (oldIndex < 0 || newIndex < 0) return;

    const nextIds = arrayMove(ids, oldIndex, newIndex);
    void onReorder(nextIds);
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <div className="space-y-0">
          {items.map((item, i) => (
            <SortableRow key={item.id} id={item.id} disabled={disabled}>
              {(handle) => renderRow(item, i, handle)}
            </SortableRow>
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}