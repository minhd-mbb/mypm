/** Độ rộng và trạng thái ẩn của thanh bên người dùng đã chọn, nhớ trên trình duyệt. */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { createStoredWidth } from '../lib/storedWidth';

/** Đủ thấy từ đầu tiên của tên ở cấp sâu nhất trong cây. */
export const SIDEBAR_MIN = 160;
export const SIDEBAR_MAX = 256;
/** Bước đổi bằng phím mũi tên. */
export const SIDEBAR_STEP = 16;

export const useSidebarWidth = createStoredWidth('mypm-sidebar-width', {
  min: SIDEBAR_MIN,
  max: SIDEBAR_MAX,
  initial: SIDEBAR_MAX,
});

/** Khoảng độ rộng của một thanh bên và nơi nhớ độ rộng đã kéo. */
export interface SidebarSize {
  useWidth: typeof useSidebarWidth;
  min: number;
  max: number;
  initial: number;
  step: number;
}

export const SIDEBAR_SIZE: SidebarSize = {
  useWidth: useSidebarWidth,
  min: SIDEBAR_MIN,
  max: SIDEBAR_MAX,
  initial: SIDEBAR_MAX,
  step: SIDEBAR_STEP,
};

export const useSidebarCollapsed = create<{ collapsed: boolean; setCollapsed: (collapsed: boolean) => void }>()(
  persist((set) => ({ collapsed: false, setCollapsed: (collapsed) => set({ collapsed }) }), {
    name: 'mypm-sidebar-collapsed',
    // Giá trị đã lưu là dữ liệu không tin cậy.
    merge: (persisted, current) => ({
      ...current,
      collapsed: (persisted as { collapsed?: unknown } | undefined)?.collapsed === true,
    }),
  }),
);
