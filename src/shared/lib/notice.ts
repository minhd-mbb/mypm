/** Thông báo kết quả ngắn ở thanh trạng thái. Mỗi lúc một thông báo, tự ẩn. */
import { create } from 'zustand';

/** Nhấp nháy 2 lần (1 giây) rồi giữ thêm khoảng 2 giây. */
export const NOTICE_MS = 3000;

interface NoticeState {
  /** `id` đổi mỗi lần hiện để hiệu ứng chạy lại. */
  notice: { id: number; text: string } | null;
  show: (text: string) => void;
}

let sequence = 0;
let timer: ReturnType<typeof setTimeout> | undefined;

export const useNotice = create<NoticeState>()((set) => ({
  notice: null,
  show: (text) => {
    clearTimeout(timer);
    set({ notice: { id: ++sequence, text } });
    timer = setTimeout(() => set({ notice: null }), NOTICE_MS);
  },
}));
