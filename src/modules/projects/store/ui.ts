import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { isViewKey, type ViewKey } from '../url';

interface ProjectsUiState {
  /** View mở gần nhất, dùng khi vào `/projects`. */
  lastView: ViewKey;
  /** Mục được người dùng mở/đóng, khóa dạng "view:id". Không lưu lại. */
  expanded: Record<string, boolean>;
  setLastView: (view: ViewKey) => void;
  setExpanded: (entries: Record<string, boolean>) => void;
}

export const useProjectsUi = create<ProjectsUiState>()(
  persist(
    (set) => ({
      lastView: 'list',
      expanded: {},
      setLastView: (lastView) => set({ lastView }),
      setExpanded: (entries) => set((s) => ({ expanded: { ...s.expanded, ...entries } })),
    }),
    {
      name: 'mypm-projects-ui',
      partialize: (s) => ({ lastView: s.lastView }),
      merge: (persisted, current) => {
        const lastView = (persisted as { lastView?: unknown } | undefined)?.lastView;
        return isViewKey(lastView) ? { ...current, lastView } : current;
      },
    },
  ),
);
