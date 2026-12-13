import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { NO_FILTER, toggleStatus, toggleUrgent, type StatusFilter } from '../domain/filter';
import type { Status } from '../domain/types';
import { isWidths } from '../domain/sheetColumns';
import { SORT_KEYS, type Sort } from '../domain/sort';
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
  /** Node đang khóa phạm vi; `null` là không khóa. */
  lock: string | null;
  /** Cột đang sort ở Danh sách; `null` là theo Rank. */
  listSort: Sort | null;
  /** Danh sách xem như thư mục: chỉ cấp ngay dưới node đang chọn. */
  folder: boolean;
  /** Cột đang sort ở view Excel. */
  sheetSort: Sort | null;
  /** Độ rộng cột view Excel đã kéo (phần trăm); `null` là mặc định. */
  sheetWidths: number[] | null;
}

interface ProjectsUiState extends Remembered {
  setLastView: (view: ViewKey) => void;
  setLastScope: (scopeId: string | null) => void;
  setExpanded: (entries: Record<string, boolean>) => void;
  setFocus: (scope: string, id: string | null) => void;
  setSidebarOpen: (id: string, open: boolean) => void;
  setLock: (id: string | null) => void;
  setListSort: (sort: Sort | null) => void;
  setSheetSort: (sort: Sort | null) => void;
  setFolder: (folder: boolean) => void;
  setSheetWidths: (widths: number[] | null) => void;
  /** Bộ lọc dùng chung cho các view. Không lưu lại. */
  filter: StatusFilter;
  toggleStatusFilter: (status: Status) => void;
  toggleUrgentFilter: () => void;
  clearFilter: () => void;
}

/** Số khóa nhiều nhất nhận từ bộ nhớ trình duyệt cho mỗi bảng. */
const MAX_ENTRIES = 10000;
const OUTLINE_KEY = /^(list|gantt|mindmap|today):(.+)$/;

const isSort = (value: unknown): value is Sort => {
  const sort = value as Partial<Sort> | null;
  return !!sort && SORT_KEYS.includes(sort.key!) && (sort.dir === 'asc' || sort.dir === 'desc');
};
const restoreSort = (value: unknown): Sort | null => (isSort(value) ? { key: value.key, dir: value.dir } : null);
const isBoolean = (value: unknown): value is boolean => typeof value === 'boolean';
const isId = (value: unknown): value is string => typeof value === 'string' && isItemId(value);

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
    lock: isId(saved.lock) ? saved.lock : null,
    listSort: restoreSort(saved.listSort),
    sheetSort: restoreSort(saved.sheetSort),
    folder: saved.folder === true,
    sheetWidths: isWidths(saved.sheetWidths) ? [...saved.sheetWidths] : null,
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
      lock: null,
      listSort: null,
      sheetSort: null,
      folder: false,
      sheetWidths: null,
      setListSort: (listSort) => set({ listSort }),
      setSheetSort: (sheetSort) => set({ sheetSort }),
      setFolder: (folder) => set({ folder }),
      setSheetWidths: (sheetWidths) => set({ sheetWidths }),
      setLock: (lock) => set({ lock }),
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
      filter: NO_FILTER,
      toggleStatusFilter: (status) => set((s) => ({ filter: toggleStatus(s.filter, status) })),
      toggleUrgentFilter: () => set((s) => ({ filter: toggleUrgent(s.filter) })),
      clearFilter: () => set({ filter: NO_FILTER }),
    }),
    {
      name: 'mypm-projects-ui',
      partialize: ({
        lastView,
        lastScope,
        expanded,
        focus,
        sidebarOpen,
        lock,
        listSort,
        sheetSort,
        folder,
        sheetWidths,
      }): Remembered => ({
        lastView,
        lastScope,
        expanded,
        focus,
        sidebarOpen,
        lock,
        listSort,
        sheetSort,
        folder,
        sheetWidths,
      }),
      merge: (persisted, current) => ({ ...current, ...restore(persisted) }),
    },
  ),
);
