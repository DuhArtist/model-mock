import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { cartItemSchema, type CartItem } from '@duhartist/shared';
import { track } from '@/lib/analytics';

/**
 * Cart line — identical shape to CartItem from @duhartist/shared.
 * Re-exported under a local name so call sites read naturally.
 */
export type CartLine = CartItem;

interface CartState {
  items: CartLine[];

  /** Add a variant to the cart. If already present, quantity is incremented. */
  addItem: (item: CartLine) => void;

  /** Remove a line by variantId. No-op if absent. */
  removeItem: (variantId: string) => void;
  removeUnavailable: (availableVariantIds: string[]) => void;

  /**
   * Set an absolute quantity for a line.
   * - quantity <= 0 removes the line.
   * - quantity is clamped to MAX_QUANTITY.
   * No-op if variantId not in cart.
   */
  updateQuantity: (variantId: string, quantity: number) => void;

  /** Empty the cart. */
  clearCart: () => void;
}

export const MAX_QUANTITY = 99;

const PERSIST_KEY = 'duhartist-cart';
const PERSIST_VERSION = 1;

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],

      addItem: (item) => {
        track('add_to_cart', { variantId: item.variantId });
        set((state) => {
          const existing = state.items.find(
            (i) => i.variantId === item.variantId,
          );
          if (existing) {
            return {
              items: state.items.map((i) =>
                i.variantId === item.variantId
                  ? {
                      ...i,
                      quantity: Math.min(
                        i.quantity + item.quantity,
                        MAX_QUANTITY,
                      ),
                    }
                  : i,
              ),
            };
          }
          return {
            items: [
              ...state.items,
              { ...item, quantity: Math.min(item.quantity, MAX_QUANTITY) },
            ],
          };
        });
      },

      removeItem: (variantId) =>
        set((state) => ({
          items: state.items.filter((i) => i.variantId !== variantId),
        })),

      removeUnavailable: (availableVariantIds) =>
        set((state) => {
          const available = new Set(availableVariantIds);
          return {
            items: state.items.filter((item) => available.has(item.variantId)),
          };
        }),

      updateQuantity: (variantId, quantity) =>
        set((state) => {
          if (quantity <= 0) {
            return { items: state.items.filter((i) => i.variantId !== variantId) };
          }
          const clamped = Math.min(quantity, MAX_QUANTITY);
          return {
            items: state.items.map((i) =>
              i.variantId === variantId ? { ...i, quantity: clamped } : i,
            ),
          };
        }),

      clearCart: () => set({ items: [] }),
    }),
    {
      name: PERSIST_KEY,
      version: PERSIST_VERSION,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ items: state.items }),
      migrate: (persisted, version) => {
        // v1 is the first version — no migrations yet.
        // Future shape changes: branch on `version` here.
        if (version === PERSIST_VERSION) {
          return persisted as { items: CartLine[] };
        }
        return { items: [] };
      },
      merge: (persisted, current) => {
        // Defensive: validate persisted items against the shared schema so a
        // stale/corrupt localStorage entry can't poison the store. Drop any
        // line that fails validation rather than failing the whole restore.
        const raw = (persisted as { items?: unknown } | undefined)?.items;
        const safeItems: CartLine[] = Array.isArray(raw)
          ? raw.flatMap((candidate) => {
              const parsed = cartItemSchema.safeParse(candidate);
              return parsed.success ? [parsed.data] : [];
            })
          : [];
        return { ...current, items: safeItems };
      },
    },
  ),
);

// ------------------------------------------------------------
// Selectors — keep these pure so callers get referentially stable
// values without re-rendering on unrelated cart mutations.
// ------------------------------------------------------------

export const selectItemCount = (state: CartState): number =>
  state.items.reduce((sum, i) => sum + i.quantity, 0);

export const selectLineCount = (state: CartState): number =>
  state.items.length;

export const selectQuantityFor =
  (variantId: string) =>
  (state: CartState): number =>
    state.items.find((i) => i.variantId === variantId)?.quantity ?? 0;