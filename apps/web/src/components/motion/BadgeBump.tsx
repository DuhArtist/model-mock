import { useEffect, useRef, useState } from 'react';
import { useCartStore, selectItemCount } from '@/stores/cart.store';

export function CartBadge({ className = '' }: { className?: string }) {
  const count = useCartStore(selectItemCount);
  const prevCount = useRef(count);
  const [bump, setBump] = useState(false);

  useEffect(() => {
    if (count !== prevCount.current) {
      setBump(true);
      const t = setTimeout(() => setBump(false), 320);
      prevCount.current = count;
      return () => clearTimeout(t);
    }
  }, [count]);

  if (count <= 0) return null;

  return (
    <span
      className={`${className} ${bump ? 'badge-bump' : ''}`}
      aria-hidden="true"
    >
      {count > 99 ? '99+' : count}
    </span>
  );
}