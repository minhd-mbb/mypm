import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { NO_FILTER, toggleStatus, type StatusFilter } from '../domain/filter';
import type { ChildOrder } from '../domain/order';
import type { Status } from '../domain/types';
import { isItemId } from '../domain/validate';
import { isViewKey, type ViewKey } from '../url';

/** Phần được nhớ trên trình duyệt. */
interface Remembered {
  /** View mở gần nhất, dùng khi vào `/projects`. */
  lastView: ViewKey;
  /** Phạm vi đang xem gần nhất, dùng khi vào `/projects` không kèm tham số. */
  lastScope: string | null;
  /** Mục được người dùng mở/đóng ở các view, khóa dạng "view:id". */
  expanded: Record<string, boolean>;
  /** Nhóm đang làm nổi ở Danh sách, theo phạm vi (chuỗi rỗng: tất cả). */
  focus: Record<string, string>;
  /** Mục được mở/đóng ở cây của thanh bên. */
  sidebarOpen: Record<string, boolean>;
  /** Thứ tự do người dùng tự xếp, chung cho mọi view. Cha không có khóa thì xếp theo ngày bắt đầu. */
  order: ChildOrder;
}

interface ProjectsUiState extends Remembered {
  setLastView: (view: ViewKey) => void;
  setLastScope: (scopeId: string | null) => void;
  setExpanded: (entries: Record<string, boolean>) => void;
  setFocus: (scope: string, id: string | null) => void;
  setSidebarOpen: (id: string, open: boolean) => void;
  /** Ghi thứ tự đầy đủ của các mục con của một cha (`''`: Space). */
  setOrder: (parentKey: string, ids: string[]) => void;
  /** Xóa thứ tự tự xếp của các cha được nêu. */
  resetOrder: (parentKeys: readonly string[]) => void;
  /** Bộ lọc dùng chung cho các view. Không lưu lại. */
  filter: StatusFilter;
  toggleStatusFilter: (status: Status) => void;
  toggleUrgentFilter: () => void;
  clearFilter: () => void;
}

/** Số khóa nhiều nhất nhận từ bộ nhớ trình duyệt cho mỗi bảng. */
const MAX_ENTRIES = 10000;
/** Số mã nhiều nhất trong danh sách thứ tự của một cha. */
const MAX_ORDER_LIST = 1000;
const OUTLINE_KEY = /^(list|gantt|mindmap):(.+)$/;

const isBoolean = (value: unknown): value is boolean => typeof value === 'boolean';
const isId = (value: unknown): value is string => typeof value === 'string' && isItemId(value);
const isIdList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.length <= MAX_ORDER_LIST && value.every(isId);

/** Dữ liệu trong trình duyệt không tin cậy: chỉ giữ cặp đúng dạng. */
function entries<T>(
  value: unknown,
  isKey: (key: string) => boolean,
  isValue: (item: unknown) => item is T,
): Record<string, T> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return {};
  return Object.fromEntries(
    Object.entries(value)
      .filter((pair): pair is [string, T] => isKey(pair[0]) && isValue(pair[1]))
      .slice(0, MAX_ENTRIES),
  );
}

function restore(persisted: unknown): Partial<Remembered> {
  if (typeof persisted !== 'object' || persisted === null) return {};
  const saved = persisted as Partial<Record<keyof Remembered, unknown>>;
  return {
    ...(isViewKey(saved.lastView) ? { lastView: saved.lastView } : {}),
    lastScope: isId(saved.lastScope) ? saved.lastScope : null,
    expanded: entries(saved.expanded, (key) => isItemId(OUTLINE_KEY.exec(key)?.[2] ?? ''), isBoolean),
    focus: entries(saved.focus, (key) => key === '' || isItemId(key), isId),
    sidebarOpen: entries(saved.sidebarOpen, isItemId, isBoolean),
    order: entries(saved.order, (key) => key === '' || isItemId(key), isIdList),
  };
}

export const useProjectsUi = create<ProjectsUiState>()(
  persist(
    (set) => ({
      lastView: 'list',
      lastScope: null,
      expanded: {},
      focus: {},
      sidebarOpen: {},
      order: {},
      setLastView: (lastView) => set({ lastView }),
      setLastScope: (lastScope) => set({ lastScope }),
      setExpanded: (changed) => set((s) => ({ expanded: { ...s.expanded, ...changed } })),
      setFocus: (scope, id) =>
        set((s) => {
          const focus = { ...s.focus };
          if (id) focus[scope] = id;
          else delete focus[scope];
          return { focus };
        }),
      setSidebarOpen: (id, open) => set((s) => ({ sidebarOpen: { ...s.sidebarOpen, [id]: open } })),
      setOrder: (parentKey, ids) => set((s) => ({ order: { ...s.order, [parentKey]: ids } })),
      resetOrder: (parentKeys) =>
        set((s) => {
          const drop = new Set(parentKeys);
          return { order: Object.fromEntries(Object.entries(s.order).filter(([key]) => !drop.has(key))) };
        }),
      filter: NO_FILTER,
      toggleStatusFilter: (status) => set((s) => ({ filter: toggleStatus(s.filter, status) })),
      toggleUrgentFilter: () => set((s) => ({ filter: { ...s.filter, urgent: !s.filter.urgent } })),
      clearFilter: () => set({ filter: NO_FILTER }),
    }),
    {
      name: 'mypm-projects-ui',
      partialize: ({ lastView, lastScope, expanded, focus, sidebarOpen, order }): Remembered => ({
        lastView,
        lastScope,
        expanded,
        focus,
        sidebarOpen,
        order,
      }),
      merge: (persisted, current) => ({ ...current, ...restore(persisted) }),
    },
  ),
);
