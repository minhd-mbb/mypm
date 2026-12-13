import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/** Theo thứ tự xoay vòng của nút đổi theme. `dark` quyết định biến thể `dark:` và màu của thư viện ngoài. */
export const THEMES = [
  { id: 'light', label: 'Sáng', dark: false },
  { id: 'dark', label: 'Tối', dark: true },
  { id: 'tokyo', label: 'Pastel Brown', dark: true },
  { id: 'grey', label: 'Grey Paper', dark: false },
] as const;

export type Theme = (typeof THEMES)[number];
export type ThemeId = Theme['id'];

const find = (id: unknown) => THEMES.find((t) => t.id === id);

export const themeOf = (id: ThemeId): Theme => find(id)!;
export const nextTheme = (id: ThemeId): ThemeId => THEMES[(THEMES.indexOf(themeOf(id)) + 1) % THEMES.length].id;

interface ThemeState {
  theme: ThemeId;
  setTheme: (theme: ThemeId) => void;
}

export const useTheme = create<ThemeState>()(
  persist(
    (set) => ({
      theme: window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
      setTheme: (theme) => set({ theme }),
    }),
    {
      name: 'mypm-ui',
      // Bản cũ lưu `{ dark: boolean }`.
      merge: (persisted, current) => {
        const saved = persisted as { theme?: unknown; dark?: unknown } | null | undefined;
        const theme = find(saved?.theme)?.id;
        if (theme) return { ...current, theme };
        return typeof saved?.dark === 'boolean' ? { ...current, theme: saved.dark ? 'dark' : 'light' } : current;
      },
    },
  ),
);

export const useIsDark = () => useTheme((s) => themeOf(s.theme).dark);
