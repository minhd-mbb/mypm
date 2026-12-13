/** Mức zoom và toàn màn hình người dùng chọn, nhớ trên trình duyệt. */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const ZOOM_LEVELS = [0.8, 0.9, 1, 1.1, 1.25, 1.5] as const;

interface DisplayState {
  zoom: number;
  /** Đang muốn xem toàn màn hình. */
  fullscreen: boolean;
  setZoom: (zoom: number) => void;
  setFullscreen: (fullscreen: boolean) => void;
}

export const useDisplay = create<DisplayState>()(
  persist(
    (set) => ({
      zoom: 1,
      fullscreen: false,
      setZoom: (zoom) => set({ zoom }),
      setFullscreen: (fullscreen) => set({ fullscreen }),
    }),
    {
      name: 'mypm-display',
      // Giá trị đã lưu là dữ liệu không tin cậy.
      merge: (persisted, current) => {
        const saved = persisted as { zoom?: unknown; fullscreen?: unknown } | null | undefined;
        return {
          ...current,
          zoom: ZOOM_LEVELS.find((level) => level === saved?.zoom) ?? 1,
          fullscreen: saved?.fullscreen === true,
        };
      },
    },
  ),
);

/** Toạ độ con trỏ tính theo pixel đã phóng; đổi quãng đường về pixel của trang trước khi dùng làm độ rộng, số ngày. */
export const toCssPx = (px: number): number => px / useDisplay.getState().zoom;
