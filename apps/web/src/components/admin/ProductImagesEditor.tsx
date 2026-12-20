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
  horizontalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, X } from 'lucide-react';
import { UploadButton } from './UploadButton';

interface SortableImageProps {
  url: string;
  index: number;
  onRemove: (url: string) => void;
}

function SortableImage({ url, index, onRemove }: SortableImageProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: url });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : undefined,
  };

  return (
    <div style={style} ref={setNodeRef} className="group relative">
      <img
        src={url}
        alt={`Image ${index + 1}`}
        className="h-24 w-full rounded border border-border object-cover"
      />
      <button
        type="button"
        ref={setNodeRef}
        {...attributes}
        {...listeners}
        aria-label="Drag to reorder"
        className="absolute left-1 top-1 cursor-grab touch-none rounded bg-black/70 p-0.5 text-white active:cursor-grabbing"
      >
        <GripVertical className="size-3.5" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => onRemove(url)}
        aria-label="Remove image"
        className="absolute right-1 top-1 rounded bg-black/70 p-0.5 text-white"
      >
        <X className="size-3.5" aria-hidden="true" />
      </button>
      {index === 0 && (
        <span className="absolute bottom-1 left-1 rounded bg-black/70 px-1.5 py-0.5 type-caption-sm text-white">
          Main
        </span>
      )}
    </div>
  );
}

export interface ProductImagesEditorProps {
  images: string[];
  onChange: (next: string[]) => void;
  onUpload: (url: string) => Promise<void> | void;
  disabled?: boolean;
  label?: string;
}

export function ProductImagesEditor({
  images,
  onChange,
  onUpload,
  disabled,
  label = 'Upload images',
}: ProductImagesEditorProps) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = images.indexOf(String(active.id));
    const newIndex = images.indexOf(String(over.id));
    if (oldIndex < 0 || newIndex < 0) return;
    onChange(arrayMove(images, oldIndex, newIndex));
  }

  return (
    <div className="space-y-3">
      <UploadButton
        kind="image"
        value={null}
        multiple
        onChange={(url) => {
          if (url) void onUpload(url);
        }}
        label={label}
        disabled={disabled}
      />
      {images.length > 0 && (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext items={images} strategy={horizontalListSortingStrategy}>
            <div className="grid grid-cols-4 gap-2">
              {images.map((url, i) => (
                <SortableImage
                  key={url}
                  url={url}
                  index={i}
                  onRemove={(u) => onChange(images.filter((x) => x !== u))}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}
      <p className="type-caption-sm text-muted-foreground">
        {images.length === 0
          ? 'No images yet. Upload one or more — drag to reorder after.'
          : 'Drag the grip icon to reorder. First image is the main image.'}
      </p>
    </div>
  );
}