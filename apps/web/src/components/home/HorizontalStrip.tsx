import type { ReactNode } from 'react';

interface HorizontalStripProps {
  children: ReactNode;
}

export function HorizontalStrip({ children }: HorizontalStripProps) {
  return (
    <div
      className="
        overflow-x-auto pb-2
        [scrollbar-width:thin]
        [scrollbar-color:rgb(107_101_96/0.3)_transparent]
        [scroll-snap-type:x_mandatory]
      "
    >
      <div className="flex gap-4 [&>*]:shrink-0 [&>*]:[scroll-snap-align:start]">
        {children}
      </div>
    </div>
  );
}