import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { createSeed } from '../domain/seed';
import { moveItem, setLeafDates, shiftSubtree } from '../domain/tree';
import type { Item, Items } from '../domain/types';

/**
 * Lớp dữ liệu duy nhất mà giao diện được dùng để đọc và ghi.
 * Giai đoạn 2 sẽ thay phần lưu localStorage bằng lời gọi API.
 */
interface DataState {
  items: Items;
  update: (id: string, patch: Partial<Pick<Item, 'name' | 'description' | 'status'>>) => void;
  setDates: (id: string, start: string, end: string) => void;
  shift: (id: string, days: number) => void;
  move: (id: string, newParentId: string) => void;
  reset: () => void;
}

export const useData = create<DataState>()(
  persist(
    (set) => ({
      items: createSeed(),
      update: (id, patch) => set((s) => ({ items: { ...s.items, [id]: { ...s.items[id], ...patch } } })),
      setDates: (id, start, end) => set((s) => ({ items: setLeafDates(s.items, id, start, end) })),
      shift: (id, days) => set((s) => ({ items: shiftSubtree(s.items, id, days) })),
      move: (id, newParentId) => set((s) => ({ items: moveItem(s.items, id, newParentId) })),
      reset: () => set({ items: createSeed() }),
    }),
    { name: 'mypm-data', version: 1 },
  ),
);
