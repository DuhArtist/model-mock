interface FilterOption {
  value: string | null;   // null = "All"
  label: string;
}

interface FilterButtonsProps {
  options: FilterOption[];
  value: string | null;
  onChange: (next: string | null) => void;
  className?: string;
  'aria-label'?: string;
}

export function FilterButtons({
  options,
  value,
  onChange,
  className = '',
  'aria-label': ariaLabel = 'Filter',
}: FilterButtonsProps) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={`flex flex-wrap gap-2 ${className}`}
    >
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value ?? '__all'}
            type="button"
            onClick={() => onChange(opt.value)}
            aria-pressed={active}
            className={`type-caption rounded-full border px-3 py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
              active
                ? 'border-foreground bg-foreground text-background'
                : 'border-border text-muted-foreground hover:border-foreground/40 hover:text-foreground'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}