/** Độ rộng thanh bên người dùng đã chọn, nhớ trên trình duyệt. */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/** Đủ thấy từ đầu tiên của tên ở cấp sâu nhất trong cây. */
export const SIDEBAR_MIN = 160;
export const SIDEBAR_MAX = 256;
/** Bước đổi bằng phím mũi tên. */
export const SIDEBAR_STEP = 16;

const clamp = (width: number) => Math.min(SIDEBAR_MAX, Math.max(SIDEBAR_MIN, Math.round(width)));

interface SidebarWidthState {
  width: number;
  setWidth: (width: number) => void;
}

export const useSidebarWidth = create<SidebarWidthState>()(
  persist(
    (set) => ({
      width: SIDEBAR_MAX,
      setWidth: (width) => set({ width: clamp(width) }),
    }),
    {
      name: 'mypm-sidebar-width',
      // Giá trị đã lưu là dữ liệu không tin cậy: sai kiểu thì dùng mặc định, ngoài khoảng thì kéo vào.
      merge: (persisted, current) => {
        const width = (persisted as { width?: unknown } | undefined)?.width;
        return { ...current, width: typeof width === 'number' && Number.isFinite(width) ? clamp(width) : SIDEBAR_MAX };
      },
    },
  ),
);
