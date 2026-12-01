/** Độ rộng người dùng kéo được, nhớ trên trình duyệt. */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface WidthState {
  width: number;
  setWidth: (width: number) => void;
}

export function createStoredWidth(name: string, { min, max, initial }: { min: number; max: number; initial: number }) {
  const clamp = (width: number) => Math.min(max, Math.max(min, Math.round(width)));
  return create<WidthState>()(
    persist(
      (set) => ({
        width: initial,
        setWidth: (width) => set({ width: clamp(width) }),
      }),
      {
        name,
        // Giá trị đã lưu là dữ liệu không tin cậy: sai kiểu thì dùng mặc định, ngoài khoảng thì kéo vào.
        merge: (persisted, current) => {
          const width = (persisted as { width?: unknown } | undefined)?.width;
          return { ...current, width: typeof width === 'number' && Number.isFinite(width) ? clamp(width) : initial };
        },
      },
    ),
  );
}
