import { create } from 'zustand';
import type { Change, SaveResult } from '../domain/changes';
import { restoreStatuses, setSubtreeStatus, setUrgent } from '../domain/status';
import { moveItem, setLeafDates, shiftSubtree } from '../domain/tree';
import type { Item, Items, ParentStatus, Status } from '../domain/types';
import { fetchItems, sendChanges } from '../sync/api';
import { applyToItems } from '../sync/apply';
import { diffItems } from '../sync/diff';
import { createQueue } from '../sync/queue';
import { guardPage } from './lifecycle';

/** Thao tác đổi trạng thái cả nhánh gần nhất còn hoàn tác được. */
export interface StatusUndo {
  id: number;
  status: ParentStatus;
  changed: number;
  previous: Record<string, Status>;
}

type TextPatch = Partial<Pick<Item, 'name' | 'description'>>;

/**
 * Lớp dữ liệu duy nhất mà giao diện được dùng để đọc và ghi. Màn hình đổi ngay; thay đổi được đưa
 * vào hàng đợi để lưu vào database qua API.
 */
interface DataState {
  items: Items;
  loadState: 'loading' | 'ready' | 'error';
  /** Mọi thao tác ghi khác đều xóa, để hoàn tác không đè thay đổi mới hơn. */
  undo: StatusUndo | null;
  /** Tải dữ liệu từ API; đã có dữ liệu thì làm mới, lỗi vẫn giữ dữ liệu đang có. */
  load: () => Promise<void>;
  update: (id: string, patch: Partial<Pick<Item, 'name' | 'description' | 'status'>>) => void;
  /** Lưu tên, mô tả ngay. Kết quả `true` khi database đã nhận. */
  updateText: (id: string, patch: TextPatch) => Promise<boolean>;
  setDates: (id: string, start: string, end: string) => void;
  shift: (id: string, days: number) => void;
  move: (id: string, newParentId: string) => void;
  setSubtreeStatus: (id: string, status: ParentStatus) => void;
  setUrgent: (id: string, urgent: boolean) => void;
  undoStatus: () => void;
  dismissUndo: () => void;
}

let undoSequence = 0;
/** Dữ liệu database đã xác nhận gần nhất, dùng khi lưu lỗi mà không tải lại được. */
let confirmed: Items = {};

/** Ghi số API vừa cấp cho các mục đã chuyển cha. */
function withNumbers(items: Items, moved: SaveResult['moved']): Items {
  const next = { ...items };
  for (const { id, no } of moved) {
    const item = next[id];
    if (!item || no === null) continue;
    next[id] = { ...item, no };
    const parent = item.parentId ? next[item.parentId] : undefined;
    if (parent) next[parent.id] = { ...parent, lastChildNo: Math.max(parent.lastChildNo ?? 0, no) };
  }
  return next;
}

export const queue = createQueue({
  send: sendChanges,
  onSaved: (result: SaveResult, changes: Change[]) => {
    confirmed = withNumbers(applyToItems(confirmed, changes), result.moved);
    useData.setState((s) => ({ items: withNumbers(s.items, result.moved) }));
  },
  onFailed: (error) => {
    console.warn('Không lưu được thay đổi.', error);
    useData.setState({ items: confirmed, undo: null });
    void useData.getState().load();
  },
});

export const useData = create<DataState>()((set, get) => {
  /** Đổi dữ liệu trên màn hình rồi đưa phần khác biệt vào hàng đợi. */
  const commit = (change: (items: Items) => Items, undo: StatusUndo | null = null): Promise<boolean> => {
    const before = get().items;
    // Lần ghi đầu sau khi tải: dữ liệu trước thao tác là bản đã xác nhận.
    if (queue.status().state === 'saved') confirmed = before;
    const after = change(before);
    set({ items: after, undo });
    return queue.push(diffItems(before, after));
  };

  return {
    items: {},
    loadState: 'loading',
    undo: null,
    load: async () => {
      if (get().loadState === 'error') set({ loadState: 'loading' });
      try {
        const fetched = await fetchItems();
        confirmed = fetched;
        // Thay đổi làm trong lúc đang tải chưa có trong database: áp lại lên bản vừa tải.
        set({ items: applyToItems(fetched, queue.changes()), loadState: 'ready' });
      } catch (error) {
        console.warn('Không tải được dữ liệu.', error);
        if (get().loadState !== 'ready') set({ loadState: 'error' });
      }
    },
    update: (id, patch) => {
      void commit((items) => {
        const { status, ...rest } = patch;
        // Trạng thái mục cha tính từ cấp con, không đặt trực tiếp.
        const isParent = Object.values(items).some((c) => c.parentId === id);
        return { ...items, [id]: { ...items[id], ...rest, ...(status && !isParent ? { status } : {}) } };
      });
    },
    updateText: (id, patch) => commit((items) => ({ ...items, [id]: { ...items[id], ...patch } })),
    setDates: (id, start, end) => void commit((items) => setLeafDates(items, id, start, end)),
    shift: (id, days) => void commit((items) => shiftSubtree(items, id, days)),
    move: (id, newParentId) => void commit((items) => moveItem(items, id, newParentId)),
    setSubtreeStatus: (id, status) => {
      const { items, previous, changed } = setSubtreeStatus(get().items, id, status);
      if (changed === 0) return;
      void commit(() => items, { id: ++undoSequence, status, changed, previous });
    },
    setUrgent: (id, urgent) => void commit((items) => setUrgent(items, id, urgent)),
    undoStatus: () => {
      const { undo } = get();
      if (undo) void commit((items) => restoreStatuses(items, undo.previous));
    },
    dismissUndo: () => set({ undo: null }),
  };
});

guardPage(queue, () => {
  if (useData.getState().loadState === 'ready') void useData.getState().load();
});
