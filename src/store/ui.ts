import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type ViewKey = 'list' | 'calendar' | 'gantt' | 'mindmap';

interface UiState {
  view: ViewKey;
  /** Phạm vi đang xem; null = tất cả. */
  scopeId: string | null;
  detailId: string | null;
  dark: boolean;
  /** Mục được người dùng mở/đóng, khóa dạng "view:id". */
  expanded: Record<string, boolean>;
  setView: (view: ViewKey) => void;
  setScope: (id: string | null) => void;
  openDetail: (id: string | null) => void;
  toggleDark: () => void;
  setExpanded: (entries: Record<string, boolean>) => void;
}

export const useUi = create<UiState>()(
  persist(
    (set) => ({
      view: 'list',
      scopeId: null,
      detailId: null,
      dark: window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false,
      expanded: {},
      setView: (view) => set({ view }),
      setScope: (scopeId) => set({ scopeId }),
      openDetail: (detailId) => set({ detailId }),
      toggleDark: () => set((s) => ({ dark: !s.dark })),
      setExpanded: (entries) => set((s) => ({ expanded: { ...s.expanded, ...entries } })),
    }),
    {
      name: 'mypm-ui',
      partialize: (s) => ({ view: s.view, scopeId: s.scopeId, dark: s.dark }),
    },
  ),
);
