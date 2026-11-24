const inputClass =
  'flex h-9 w-full rounded-md border border-border bg-background px-3 py-1 type-body focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50';

export type VariantDraft = {
  key: string;
  id: string | null;
  sku: string;
  size: string | null;
  color: string | null;
  priceDollars: string; // "" = inherit basePrice; else decimal string
  inventory: number;
  active: boolean;
  _dirty: boolean;
};

type Props = {
  variant: VariantDraft;
  index: number;
  onChange: (updated: VariantDraft) => void;
  onRemove: () => void;
};

export function VariantSubForm({ variant, index, onChange, onRemove }: Props) {
  function update<K extends keyof VariantDraft>(field: K, value: VariantDraft[K]) {
    onChange({ ...variant, [field]: value, _dirty: true });
  }

  return (
    <div className="rounded-md border border-border bg-muted/30 p-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="type-caption text-muted-foreground">
          Variant {index + 1}
        </span>
        <button
          type="button"
          onClick={onRemove}
          className="type-caption text-destructive hover:underline"
        >
          Remove
        </button>
      </div>

      <div className="grid grid-cols-12 gap-2">
        <div className="col-span-3">
          <label className="type-caption mb-1 block">SKU *</label>
          <input
            value={variant.sku}
            onChange={(e) => update('sku', e.target.value)}
            className={inputClass}
          />
        </div>

        <div className="col-span-2">
          <label className="type-caption mb-1 block">Size</label>
          <input
            value={variant.size ?? ''}
            onChange={(e) => update('size', e.target.value || null)}
            placeholder="M"
            className={inputClass}
          />
        </div>

        <div className="col-span-2">
          <label className="type-caption mb-1 block">Color</label>
          <input
            value={variant.color ?? ''}
            onChange={(e) => update('color', e.target.value || null)}
            placeholder="Black"
            className={inputClass}
          />
        </div>

        <div className="col-span-2">
          <label className="type-caption mb-1 block">Price (USD)</label>
          <input
            type="number"
            step="0.01"
            min={0}
            value={variant.priceDollars}
            onChange={(e) => update('priceDollars', e.target.value)}
            placeholder="(inherit)"
            className={inputClass}
          />
        </div>

        <div className="col-span-2">
          <label className="type-caption mb-1 block">Inventory</label>
          <input
            type="number"
            min={0}
            value={variant.inventory}
            onChange={(e) => update('inventory', Number(e.target.value))}
            className={inputClass}
          />
        </div>

        <div className="col-span-1 flex items-end">
          <label className="flex items-center gap-1 type-caption">
            <input
              type="checkbox"
              checked={variant.active}
              onChange={(e) => update('active', e.target.checked)}
            />
            Active
          </label>
        </div>
      </div>
    </div>
  );
}