/** Cách xem, nhớ trên trình duyệt: nhánh đang đóng, thứ tự note, độ rộng cột danh sách. */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { createStoredWidth } from '../../../shared/lib/storedWidth';

export type NoteSort = 'name' | 'updated';

interface ViewState {
  closed: Record<string, boolean>;
  sort: NoteSort;
  toggle: (id: string) => void;
  setSort: (sort: NoteSort) => void;
}

export const useNotesView = create<ViewState>()(
  persist(
    (set) => ({
      closed: {},
      sort: 'updated',
      toggle: (id) => set((s) => ({ closed: { ...s.closed, [id]: !s.closed[id] } })),
      setSort: (sort) => set({ sort }),
    }),
    {
      name: 'mypm-notes-view',
      // Giá trị đã lưu là dữ liệu không tin cậy.
      merge: (persisted, current) => {
        const { closed, sort } = (persisted ?? {}) as { closed?: unknown; sort?: unknown };
        return {
          ...current,
          closed: closed && typeof closed === 'object' ? (closed as Record<string, boolean>) : {},
          sort: sort === 'name' ? 'name' : 'updated',
        };
      },
    },
  ),
);

export const LIST_WIDTH = { min: 200, max: 480, initial: 288 };
export const useListWidth = createStoredWidth('mypm-notes-list-width', LIST_WIDTH);
