import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

interface FanAuthState {
  token: string | null;
  fan: { id: string; email: string; name: string | null; emailVerified: boolean; createdAt: string } | null;
  setFanAuth: (token: string, fan: FanAuthState['fan']) => void;
  clearFanAuth: () => void;
}

export const useFanAuthStore = create<FanAuthState>()(
  persist(
    (set) => ({
      token: null,
      fan: null,
      setFanAuth: (token, fan) => set({ token, fan }),
      clearFanAuth: () => set({ token: null, fan: null }),
    }),
    {
      name: 'duhartist-fan-auth',
      storage: createJSONStorage(() => localStorage),
    },
  ),
);