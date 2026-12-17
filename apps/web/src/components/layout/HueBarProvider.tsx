import {
  createContext,
  useContext,
  useMemo,
  useRef,
  type ReactNode,
} from 'react';
import { useHueBars } from '@/lib/queries/hue-bars';
import { DEFAULT_HUE_BAR } from '@/lib/hueBars';

interface HueBarContextValue {
  getBar: (seed: string) => string;
}

const HueBarContext = createContext<HueBarContextValue | null>(null);

const HUE_BAR_DIR = '/images/hue-bars/';

function shuffle<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const a = out[i] as T;
    const b = out[j] as T;
    out[i] = b;
    out[j] = a;
  }
  return out;
}

export function HueBarProvider({ children }: { children: ReactNode }) {
  const { data } = useHueBars();

  // Stores BARE filenames (e.g. "morning-dew.png"), not full URLs.
  // This matters: `used` is compared against the pool, which is also bare
  // filenames. Storing full URLs here meant the comparison never matched,
  // so every seed kept picking pool[0].
  const assignments = useRef<Map<string, string>>(new Map());
  const shuffledPool = useRef<{ key: string; bars: string[] } | null>(null);

  const value = useMemo<HueBarContextValue>(() => {
    return {
      getBar(seed: string): string {
        const existing = assignments.current.get(seed);
        if (existing) return HUE_BAR_DIR + existing;

        const bars = data?.bars ?? [];
        if (bars.length === 0) {
          return DEFAULT_HUE_BAR;
        }

        const poolKey = `${bars.length}:${bars[0]}`;
        if (!shuffledPool.current || shuffledPool.current.key !== poolKey) {
          shuffledPool.current = { key: poolKey, bars: shuffle(bars) };
        }

        const pool = shuffledPool.current.bars;
        const used = new Set(assignments.current.values());

        const pick =
          pool.find((b) => !used.has(b)) ??
          pool[assignments.current.size % Math.max(pool.length, 1)];

        if (!pick) return DEFAULT_HUE_BAR;

        assignments.current.set(seed, pick);
        return HUE_BAR_DIR + pick;
      },
    };
  }, [data]);

  return (
    <HueBarContext.Provider value={value}>
      {children}
    </HueBarContext.Provider>
  );
}

export function useHueBar(seed: string): string {
  const ctx = useContext(HueBarContext);
  if (!ctx) return DEFAULT_HUE_BAR;
  return ctx.getBar(seed);
}