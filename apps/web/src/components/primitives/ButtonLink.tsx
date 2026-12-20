import { forwardRef } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { cn } from '@/lib/utils';

const baseClass =
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50';

const sizeClass = {
  default: 'h-9 px-4 py-2',
  sm: 'h-8 px-3 py-1.5',
  lg: 'h-10 px-6 py-2.5',
  icon: 'size-9',
} as const;

const variantClass = {
  default:
    'bg-[#5e7aba] text-(--color-brand-accent-foreground) shadow-sm',
  outline:
    'border border-(--color-[#5e7aba])/30 bg-[#5e7aba]/5 text-(--color-black) shadow-sm',
  ghost: '',
  destructive: 'bg-destructive text-destructive-foreground shadow-sm',
} as const;


type Variant = keyof typeof variantClass;
type Size = keyof typeof sizeClass;

type InternalProps = Omit<LinkProps, 'className'> & {
  variant?: Variant;
  size?: Size;
  className?: string;
};

export const ButtonLink = forwardRef<HTMLAnchorElement, InternalProps>(
  ({ variant = 'default', size = 'default', className, ...props }, ref) => (
    <Link
      ref={ref}
      className={cn(baseClass, variantClass[variant], sizeClass[size], className)}
      {...props}
    />
  ),
);
ButtonLink.displayName = 'ButtonLink';

type ExternalProps = React.AnchorHTMLAttributes<HTMLAnchorElement> & {
  variant?: Variant;
  size?: Size;
};

export const ExternalButtonLink = forwardRef<HTMLAnchorElement, ExternalProps>(
  ({ variant = 'default', size = 'default', className, ...props }, ref) => (
    <a
      ref={ref}
      className={cn(baseClass, variantClass[variant], sizeClass[size], className)}
      {...props}
    />
  ),
);
ExternalButtonLink.displayName = 'ExternalButtonLink';