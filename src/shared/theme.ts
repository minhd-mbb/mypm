import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface ThemeState {
  dark: boolean;
  setDark: (dark: boolean) => void;
}

export const useTheme = create<ThemeState>()(
  persist(
    (set) => ({
      dark: window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false,
      setDark: (dark) => set({ dark }),
    }),
    {
      name: 'mypm-ui',
      merge: (persisted, current) => {
        const dark = (persisted as { dark?: unknown } | undefined)?.dark;
        return typeof dark === 'boolean' ? { ...current, dark } : current;
      },
    },
  ),
);
