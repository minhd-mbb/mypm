/** Cách xem, nhớ trên trình duyệt: folder đang mở, thứ tự note, độ rộng thanh bên. */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { createStoredWidth } from '../../../shared/lib/storedWidth';

export type NoteSort = 'name' | 'updated';

interface ViewState {
  /** Folder đang mở. Mặc định đóng: note của folder chỉ tải khi mở. */
  opened: Record<string, boolean>;
  sort: NoteSort;
  toggle: (id: string) => void;
  /** Mở các folder này (đường dẫn tới chỗ đang xem). */
  reveal: (ids: string[]) => void;
  setSort: (sort: NoteSort) => void;
}

export const useNotesView = create<ViewState>()(
  persist(
    (set) => ({
      opened: {},
      sort: 'updated',
      toggle: (id) => set((s) => ({ opened: { ...s.opened, [id]: !s.opened[id] } })),
      reveal: (ids) =>
        set((s) => (ids.every((id) => s.opened[id]) ? s : { opened: { ...s.opened, ...Object.fromEntries(ids.map((id) => [id, true])) } })),
      setSort: (sort) => set({ sort }),
    }),
    {
      name: 'mypm-notes-view',
      // Giá trị đã lưu là dữ liệu không tin cậy.
      merge: (persisted, current) => {
        const { opened, sort } = (persisted ?? {}) as { opened?: unknown; sort?: unknown };
        return {
          ...current,
          opened: opened && typeof opened === 'object' ? (opened as Record<string, boolean>) : {},
          sort: sort === 'name' ? 'name' : 'updated',
        };
      },
    },
  ),
);

export const LIST_WIDTH = { min: 200, max: 480, initial: 288 };
export const useListWidth = createStoredWidth('mypm-notes-list-width', LIST_WIDTH);
