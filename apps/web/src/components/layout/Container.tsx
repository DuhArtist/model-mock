import { forwardRef } from 'react';

interface ContainerProps extends React.HTMLAttributes<HTMLDivElement> {
  size?: 'narrow' | 'default' | 'wide';
  noGutter?: boolean;
}

export const Container = forwardRef<HTMLDivElement, ContainerProps>(
  ({ size = 'default', noGutter = false, className = '', ...props }, ref) => {
    const maxWidth =
      size === 'narrow'
        ? 'max-w-3xl'
        : size === 'wide'
          ? 'max-w-none'
          : 'max-w-(--container-max)';
    const gutter = noGutter ? '' : 'px-(--spacing-gutter)';

    return (
      <div
        ref={ref}
        className={`mx-auto w-full ${maxWidth} ${gutter} ${className}`}
        {...props}
      />
    );
  },
);
Container.displayName = 'Container';